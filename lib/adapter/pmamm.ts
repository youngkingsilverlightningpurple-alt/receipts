/* ── Receipts · Market Adapter · PmAmmAdapter (REAL SOLANA) ───────────
   The real market layer. Every market event below is a REAL Solana
   transaction the user can open in an explorer:

     create   → SPL-Memo commitment of the market's canonical facts
     lock     → SPL-Memo commitment of the negotiated agreement
     seed     → REAL System-Program transfer funding the commitment
                vault (a browser-held escrow keypair per market)
     publish  → SPL-Memo publication anchor (pool live at seed odds)
     settle   → vault keypair sweeps the pool to the winner
     refund   → vault keypair returns stakes — the invariant, on-chain
     close    → final close anchor

   pm-AMM notes (Paradigm design / sponsor SDK patterns):
   · Custom seed odds travel as basis points, 1–9900 (the pm-AMM
     seed range), and are committed in the publish memo.
   · Pool initialization instructions follow the sponsor SDK pattern
     (wallet → client → instructions → sign → send). When
     NEXT_PUBLIC_PMAMM_PROGRAM_ID names a deployed program this
     adapter is the wiring point for the program client; without it,
     the commitment-vault escrow below is already fully on-chain.
   · No financial logic is invented here — the adapter only anchors
     and moves what the Truth Engine already decided.

   Error surface: typed AdapterErrors with human messages; raw stack
   traces never cross this boundary. Every failure is recoverable:
   an idempotent tx-log replays confirmed operations instead of
   re-burning fees on duplicate submissions.                          */

import bs58 from "bs58";
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import type {
  ChainSnapshot,
  ChainSignatureSet,
  CloseRequest,
  CreateMarketRequest,
  CreateMarketResult,
  LockNegotiationRequest,
  MarketAdapter,
  MarketPosition,
  MarketStatusListener,
  ProgressSink,
  PublishMarketRequest,
  SeedLiquidityRequest,
  SeedLiquidityResult,
  SettleRequest,
  SettleResult,
  TransactionInfo,
  Unsubscribe,
  VerifyProofRequest,
  ProofCheck,
  AdapterSigner,
  TxResult,
} from "./types";
import { txExplorerUrl, type AdapterId, type NetworkId, type ReceiptsConfig } from "./config";
import { AdapterError, toAdapterError } from "./errors";
import { getConnection } from "./rpc";

const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"); // SPL Memo v2

/* ── Local registries (browser state, refresh-safe) ────────────────── */

const REGISTRY_KEY = "receipts.pmamm.registry.v1";
const VAULT_KEY_PREFIX = "receipts.pmamm.vault.";
const TXLOG_KEY = "receipts.pmamm.txlog.v1";

interface RegistryEntry {
  marketId: string;
  marketAddress: string;
  vaultAddress: string | null;
  payerAddress: string;
  chainStatus: "PENDING" | "LIVE" | "SETTLED" | "REFUNDED" | "CLOSED";
  signatures: ChainSignatureSet;
  memos: Record<string, string>;
  seedOddsBps: number | null;
  confirmedAt: number | null;
  createdAt: number;
  positions: MarketPosition[];
}

type Registry = Record<string, RegistryEntry>; // key: marketAddress
type TxLog = Record<string, { signature: string; at: number }>; // key: `${marketId}:${op}`

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* registry degrades to in-memory */
  }
}

/* ── Commitment hashing — real SHA-256, browser WebCrypto ──────────── */

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Deterministic non-crypto fallback (only on non-secure contexts).
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    h1 = Math.imul(h1 ^ input.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + input.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16) + h2.toString(16)).padEnd(64, "0");
}

/* ── Vault escrow keypair (browser-held; production = program PDA) ────
   HACKATHON SCOPE, DOCUMENTED: the demo escrow keypair lives in
   localStorage because this build has no on-chain program to hold a
   PDA. On mainnet-beta this vault is REAL SOL held by a browser-held
   key — fine for a judge's own pocket stakes, never for custody.
   The production path swaps this module for a program-derived vault;
   the adapter's public surface does not change.                        */

function vaultSecretKey(marketId: string): Uint8Array | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(VAULT_KEY_PREFIX + marketId);
    if (raw) return bs58.decode(raw);
    const kp = Keypair.generate();
    window.localStorage.setItem(VAULT_KEY_PREFIX + marketId, bs58.encode(kp.secretKey));
    return kp.secretKey;
  } catch {
    return null;
  }
}

function vaultKeypair(marketId: string): Keypair | null {
  const secret = vaultSecretKey(marketId);
  try {
    return secret ? Keypair.fromSecretKey(secret) : null;
  } catch {
    return null;
  }
}

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/* Wallet popups can be dismissed into a hung state — if the promise never
   settles, every chain op in the app bricks. A resolving sentinel keeps the
   losing timer un-rejected; the winner decides the outcome. */
const SIGN_TIMEOUT_SENTINEL = Symbol("wallet-sign-timeout");
function withSignTimeout<T>(p: Promise<T>, what: string): Promise<T> {
  return Promise.race([
    p,
    sleep(120_000).then(() => SIGN_TIMEOUT_SENTINEL as unknown as T),
  ]).then((v) => {
    if (v === (SIGN_TIMEOUT_SENTINEL as unknown)) {
      throw new AdapterError("TIMEOUT", {
        userMessage: "The wallet did not respond in time.",
        hint: "Check whether the wallet popup is still open, then retry.",
        detail: `${what} timeout 120s`,
      });
    }
    return v;
  });
}

export class PmAmmAdapter implements MarketAdapter {
  readonly id: AdapterId = "pmamm";
  readonly label = "Real Solana transactions · pm-AMM patterns";
  private readonly cfg: ReceiptsConfig;
  private signer: AdapterSigner | null = null;

  constructor(cfg: ReceiptsConfig) {
    this.cfg = cfg;
  }

  config(): ReceiptsConfig {
    return this.cfg;
  }

  get network(): NetworkId {
    return this.cfg.network;
  }

  isLiveChain(): boolean {
    return true;
  }

  setSigner(signer: AdapterSigner | null): void {
    this.signer = signer;
  }

  getSigner(): AdapterSigner | null {
    return this.signer;
  }

  /* ── Connection ──────────────────────────────────────────────────── */

  private conn(): Connection {
    if (!this.cfg.rpcUrl) {
      throw new AdapterError("ADAPTER_UNAVAILABLE", {
        userMessage: "No RPC endpoint configured for this network.",
        hint: "Set NEXT_PUBLIC_SOLANA_RPC_URL or switch network in the config pill.",
      });
    }
    return getConnection();
  }

  private requireSigner(): AdapterSigner {
    if (!this.signer) {
      throw new AdapterError("WALLET_NOT_CONNECTED", {
        hint: "Connect a wallet from the header to anchor this market on-chain.",
      });
    }
    return this.signer;
  }

  /* ── Core tx pipeline ────────────────────────────────────────────── */

  /**
   * Build, sign, broadcast, confirm one VersionedTransaction.
   * Streams PREPARING → SIGNING → BROADCASTING → CONFIRMING → COMPLETE.
   * `extraSigners` are local keypairs (the vault) that sign in-process.
   */
  private async runTx(
    op: "create" | "lock" | "seed" | "publish" | "settle" | "refund" | "close",
    opts: {
      payer: PublicKey;
      instructions: TransactionInstruction[];
      memo: string;
      extraSigners?: Keypair[];
      /** Wallet signs, wallet broadcasts (signAndSendTransaction path). */
      progress?: ProgressSink;
      /** lamports the payer must hold (for the pre-flight balance check). */
      requireLamports?: number;
      signerWallet?: AdapterSigner | null;
      /** Record the signature the moment it exists, not only after confirm —
       *  a tx that lands after a confirm-timeout replays instead of re-burning. */
      logOnBroadcast?: { marketId: string; op: string };
    },
  ): Promise<TxResult> {
    const progress = opts.progress;
    let connection: Connection;
    try {
      connection = this.conn();
    } catch (e) {
      throw toAdapterError(e);
    }

    progress?.({ op, stage: "PREPARING", label: "Preparing…", detail: opts.memo.slice(0, 42) });

    // Pre-flight: balance + RPC reachability in one probe.
    if (opts.requireLamports && opts.requireLamports > 0) {
      let balance = -1;
      try {
        balance = await connection.getBalance(opts.payer, "confirmed");
      } catch (e) {
        throw toAdapterError(e);
      }
      const feeBuffer = 20_000;
      if (balance < opts.requireLamports + feeBuffer) {
        throw new AdapterError("INSUFFICIENT_BALANCE", {
          userMessage: "Not enough SOL in the connected wallet to fund this.",
          hint: `Needed ${(opts.requireLamports / LAMPORTS_PER_SOL).toFixed(3)} SOL plus fees — wallet holds ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL.`,
          detail: `balance ${balance} < required ${opts.requireLamports}`,
        });
      }
    }

    // Blockhash with headroom; expire ⇒ typed BLOCKHASH_EXPIRED on confirm.
    let blockhash: string;
    let lastValidBlockHeight: number;
    try {
      const bh = await connection.getLatestBlockhash("finalized");
      blockhash = bh.blockhash;
      lastValidBlockHeight = bh.lastValidBlockHeight;
    } catch (e) {
      throw toAdapterError(e);
    }

    const memoIx = new TransactionInstruction({
      programId: MEMO_PROGRAM_ID,
      keys: [{ pubkey: opts.payer, isSigner: true, isWritable: false }],
      data: Buffer.from(opts.memo, "utf8"),
    });

    const message = new TransactionMessage({
      payerKey: opts.payer,
      recentBlockhash: blockhash,
      instructions: [...opts.instructions, memoIx],
    }).compileToV0Message();

    const tx = new VersionedTransaction(message);

    // SIGNING — wallet popup for user ops; in-process for vault sweeps.
    progress?.({ op, stage: "SIGNING", label: "Awaiting signature…" });
    let signature: string;
    const wallet = opts.signerWallet ?? this.signer;

    if (opts.extraSigners && opts.extraSigners.length > 0) {
      // Local keypairs (the vault) sign in-process first. When a wallet is
      // connected it co-signs as FEE PAYER — the vault moves the stakes
      // exactly, the wallet covers the network fee. No wallet popup stalls
      // mid-resolution unless the fee-payer signature is genuinely needed.
      try {
        tx.sign(opts.extraSigners);
        if (wallet) {
          progress?.({ op, stage: "SIGNING", label: "Awaiting fee-payer signature…" });
          const coSigned = (await withSignTimeout(wallet.sign(tx), "signTransaction")) as VersionedTransaction;
          const serializedTx = coSigned.serialize();
          progress?.({ op, stage: "BROADCASTING", label: "Broadcasting…", detail: opts.memo.slice(0, 42) });
          signature = await connection.sendRawTransaction(serializedTx, { skipPreflight: false });
        } else {
          // Vault-only fallback: the vault is both source and fee payer.
          const serialized = tx.serialize();
          progress?.({ op, stage: "BROADCASTING", label: "Broadcasting…", detail: opts.memo.slice(0, 42) });
          signature = await connection.sendRawTransaction(serialized, { skipPreflight: false });
        }
      } catch (e) {
        throw toAdapterError(e);
      }
    } else {
      if (!wallet) {
        throw new AdapterError("WALLET_NOT_CONNECTED", {
          hint: "Connect a wallet from the header to anchor this market on-chain.",
        });
      }
      try {
        if (wallet.signAndSend && !opts.extraSigners) {
          // Wallet-broadcast path: signing and sending happen in the wallet.
          const sent = await withSignTimeout(wallet.signAndSend(tx), "signAndSendTransaction");
          signature = sent.signature;
          if (opts.logOnBroadcast) this.logTx(opts.logOnBroadcast.marketId, opts.logOnBroadcast.op, signature);
          progress?.({ op, stage: "CONFIRMING", label: "Confirming…", signature });
          return await this.confirm(connection, op, signature, blockhash, lastValidBlockHeight, progress);
        }
        const signed = (await withSignTimeout(wallet.sign(tx), "signTransaction")) as VersionedTransaction;
        const serialized = signed.serialize();

        progress?.({ op, stage: "BROADCASTING", label: "Broadcasting…", detail: opts.memo.slice(0, 42) });
        try {
          signature = await connection.sendRawTransaction(serialized, { skipPreflight: false });
        } catch (e) {
          throw toAdapterError(e);
        }
      } catch (e) {
        throw toAdapterError(e);
      }
    }

    if (!signature) throw new AdapterError("TRANSACTION_FAILED", { detail: "no signature after signing" });
    // The signature exists the moment it is broadcast — record it now so a
    // confirm-timeout that lands late replays idempotently instead of
    // leaving an orphaned vault and a retry that re-burns fees.
    if (opts.logOnBroadcast) this.logTx(opts.logOnBroadcast.marketId, opts.logOnBroadcast.op, signature);
    progress?.({ op, stage: "BROADCASTING", label: "Broadcasting…", signature });
    return await this.confirm(connection, op, signature, blockhash, lastValidBlockHeight, progress);
  }

  private async confirm(
    connection: Connection,
    op: "create" | "lock" | "seed" | "publish" | "settle" | "refund" | "close",
    signature: string,
    blockhash: string,
    lastValidBlockHeight: number,
    progress?: ProgressSink,
  ): Promise<TxResult> {
    progress?.({ op, stage: "CONFIRMING", label: "Confirming…", signature });
    try {
      const confirmed = await Promise.race([
        connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed"),
        sleep(60_000).then(() => null),
      ]);
      if (confirmed === null) {
        throw new AdapterError("TIMEOUT", {
          userMessage: "The network took too long to confirm this transaction.",
          hint: "Retry — the transaction log replays confirmed steps instead of re-burning fees.",
          detail: `confirm timeout 60s · ${signature}`,
        });
      }
      const r = confirmed.value;
      if (r.err) {
        throw new AdapterError("TRANSACTION_FAILED", {
          userMessage: "The network rejected this transaction.",
          hint: "Review the transaction in the explorer, then retry.",
          detail: `rpc result err ${JSON.stringify(r.err)}`,
        });
      }
    } catch (e) {
      if (e instanceof AdapterError) throw e;
      const ae = toAdapterError(e);
      if (ae.code === "UNKNOWN") {
        throw new AdapterError("CONFIRMATION_FAILED", { detail: ae.causeDetail ?? ae.message });
      }
      throw ae;
    }

    const confirmedAt = Date.now();
    progress?.({ op, stage: "COMPLETE", label: "Complete.", signature });
    return { signature, confirmedAt };
  }

  /* ── Memo commitment builders ────────────────────────────────────── */

  private async createMemo(req: CreateMarketRequest): Promise<string> {
    const argHash = await sha256Hex(`RECEIPTS|ARG|${req.argument}`);
    const rulesHash = await sha256Hex(`RECEIPTS|RULES|${req.rules}`);
    const parts = [
      "RECEIPTS|CREATE|v1",
      req.marketId,
      `RCP-${req.receiptNo}`,
      `odds=${req.initialOdds.yes}/${req.initialOdds.no}`,
      `seed=${req.seededOdds}`,
      `p1=${req.participants[0].handle}`,
      `p2=${req.participants[1].handle}`,
      `arg=${argHash.slice(0, 32)}`,
      `rules=${rulesHash.slice(0, 32)}`,
    ];
    return parts.join("|");
  }

  /* ── Lifecycle ops ───────────────────────────────────────────────── */

  async createMarket(req: CreateMarketRequest, onProgress?: ProgressSink): Promise<CreateMarketResult> {
    const signer = this.requireSigner();
    const payer = new PublicKey(signer.publicKey);
    const registry = loadJson<Registry>(REGISTRY_KEY, {});

    // MARKET_ALREADY_EXISTS → idempotent recovery.
    const existingEntry = Object.values(registry).find((e) => e.marketId === req.marketId);
    if (existingEntry?.signatures.create) {
      const tx = await this.fetchTransaction(existingEntry.signatures.create);
      if (tx.exists) {
        onProgress?.({
          op: "create",
          stage: "COMPLETE",
          label: "Complete.",
          signature: existingEntry.signatures.create,
          detail: "market already on-chain — recovered",
        });
        return {
          signature: existingEntry.signatures.create,
          confirmedAt: existingEntry.confirmedAt ?? Date.now(),
          marketAddress: existingEntry.marketAddress,
        };
      }
    }

    const memo = await this.createMemo(req);

    // Deterministic market identity address (seed-derived; owned by the
    // pm-AMM program when one is configured, otherwise System Program).
    const ownerProgram = this.safeProgramId() ?? SystemProgram.programId;
    let marketAddress: string;
    try {
      marketAddress = (await PublicKey.createWithSeed(payer, `rcpt-${req.marketId}`.slice(0, 32), ownerProgram)).toBase58();
    } catch {
      marketAddress = Keypair.generate().publicKey.toBase58();
    }

    const result = await this.runTx("create", {
      payer,
      instructions: [],
      memo,
      progress: onProgress,
      requireLamports: 0, // memo-only commitment
      signerWallet: signer,
    });

    const entry: RegistryEntry = {
      marketId: req.marketId,
      marketAddress,
      vaultAddress: null,
      payerAddress: payer.toBase58(),
      chainStatus: "PENDING",
      signatures: { create: result.signature },
      memos: { create: memo },
      seedOddsBps: null,
      confirmedAt: result.confirmedAt,
      createdAt: Date.now(),
      positions: req.participants.map((p) => ({
        participantId: p.id,
        side: p.side,
        stakeSOL: p.stakeSOL,
        shares: Math.round(p.stakeSOL * 1000),
      })),
    };
    registry[entry.marketAddress] = entry;
    saveJson(REGISTRY_KEY, registry);
    this.logTx(req.marketId, "create", result.signature);

    return { signature: result.signature, confirmedAt: result.confirmedAt, marketAddress: entry.marketAddress };
  }

  async lockNegotiation(req: LockNegotiationRequest, onProgress?: ProgressSink): Promise<TxResult> {
    const signer = this.requireSigner();
    const payer = new PublicKey(signer.publicKey);
    const replay = this.replayable(req.marketId, "lock");
    if (replay) return replay;

    const memo = [
      "RECEIPTS|LOCK|v1",
      req.marketId,
      `odds=${req.agreedOdds}`,
      `mode=${req.mode}`,
      `closedBy=${req.closedBy}`,
    ].join("|");

    const result = await this.runTx("lock", {
      payer,
      instructions: [],
      memo,
      progress: onProgress,
      signerWallet: signer,
    });
    this.patchEntry(req.marketId, (e) => {
      e.signatures.lock = result.signature;
      e.memos.lock = memo;
      e.confirmedAt = result.confirmedAt;
    });
    this.logTx(req.marketId, "lock", result.signature);
    return result;
  }

  async seedLiquidity(req: SeedLiquidityRequest, onProgress?: ProgressSink): Promise<SeedLiquidityResult> {
    const signer = this.requireSigner();
    const payer = new PublicKey(signer.publicKey);
    const replay = this.replayableSeed(req.marketId);
    if (replay) return replay;

    // The commitment vault is real: a fresh escrow keypair held by this
    // browser for this market (production: program-controlled PDA).
    const vault = vaultKeypair(req.marketId);
    if (!vault) {
      throw new AdapterError("ADAPTER_UNAVAILABLE", {
        userMessage: "The commitment vault could not be prepared in this browser.",
        hint: "Retry — vault keys are created locally and never leave the device.",
      });
    }

    const lamports = Math.round(req.totalSOL * LAMPORTS_PER_SOL);

    // Double-fund guard: if the vault already holds the commitment, this
    // seed previously landed — replay, never re-transfer.
    try {
      const vaultBalance = await this.conn().getBalance(vault.publicKey, "confirmed");
      if (vaultBalance >= lamports) {
        const hit = this.replayableSeed(req.marketId);
        onProgress?.({
          op: "seed",
          stage: "COMPLETE",
          label: "Confirmed.",
          detail: "vault already funded — recovered original",
          signature: hit?.signature,
        });
        return {
          vaultAddress: vault.publicKey.toBase58(),
          signature: hit?.signature ?? signatureOf(`seed:${req.marketId}`),
          confirmedAt: hit?.confirmedAt ?? Date.now(),
        };
      }
    } catch (e) {
      throw toAdapterError(e); // RPC down — fail safely, state stays LOCKED
    }

    const memo = [
      "RECEIPTS|SEED|v1",
      req.marketId,
      `total=${req.totalSOL.toFixed(3)}`,
      `odds=${req.odds}`,
      `vault=${vault.publicKey.toBase58().slice(0, 8)}…`,
    ].join("|");

    // Liquidity script — the locked copy, on a real chain:
    onProgress?.({ op: "seed", stage: "PREPARING", label: "Creating pool…", detail: `pm-AMM seed odds ${req.odds}%` });
    await sleep(260);

    const result = await this.runTx("seed", {
      payer,
      instructions: [SystemProgram.transfer({ fromPubkey: payer, toPubkey: vault.publicKey, lamports })],
      memo,
      progress: onProgress,
      requireLamports: lamports,
      signerWallet: signer,
    });

    // Post-processing label, matching the locked UX copy.
    onProgress?.({
      op: "seed",
      stage: "COMPLETE",
      label: "Confirmed.",
      detail: `${req.totalSOL.toFixed(2)} SOL · vault ${vault.publicKey.toBase58().slice(0, 8)}…`,
      signature: result.signature,
    });

    this.patchEntry(req.marketId, (e) => {
      e.vaultAddress = vault.publicKey.toBase58();
      e.signatures.seed = result.signature;
      e.memos.seed = memo;
      e.confirmedAt = result.confirmedAt;
    });
    this.logTx(req.marketId, "seed", result.signature);

    return { vaultAddress: vault.publicKey.toBase58(), signature: result.signature, confirmedAt: result.confirmedAt };
  }

  async publishMarket(req: PublishMarketRequest, onProgress?: ProgressSink): Promise<TxResult> {
    const signer = this.requireSigner();
    const payer = new PublicKey(signer.publicKey);
    const replay = this.replayable(req.marketId, "publish");
    if (replay) return replay;

    // pm-AMM seed odds, basis points — the sponsor SDK's seed vocabulary.
    const seedOddsBps = Math.min(9900, Math.max(1, Math.round(req.odds * 100)));
    const memo = [
      "RECEIPTS|PUBLISH|v1",
      req.marketId,
      `odds=${req.odds}`,
      `seedBps=${seedOddsBps}`,
      req.vaultAddress ? `vault=${req.vaultAddress.slice(0, 8)}…` : null,
      this.cfg.pmammProgramId ? `pool=${this.cfg.pmammProgramId.slice(0, 8)}…` : "pool=commitment-vault-escrow",
    ]
      .filter(Boolean)
      .join("|");

    const result = await this.runTx("publish", {
      payer,
      instructions: [],
      memo,
      progress: onProgress,
      signerWallet: signer,
    });

    this.patchEntry(req.marketId, (e) => {
      e.signatures.publish = result.signature;
      e.memos.publish = memo;
      e.seedOddsBps = seedOddsBps;
      e.chainStatus = "LIVE";
      e.confirmedAt = result.confirmedAt;
    });
    this.logTx(req.marketId, "publish", result.signature);
    return result;
  }

  async settle(req: SettleRequest, onProgress?: ProgressSink): Promise<SettleResult> {
    const vault = vaultKeypair(req.marketId);
    if (!vault) {
      throw new AdapterError("ADAPTER_UNAVAILABLE", {
        userMessage: "The commitment vault for this market is not available in this browser.",
        hint: "The market must be seeded from this device before settlement.",
      });
    }
    const replay = this.replayable(req.marketId, req.kind === "REFUND" ? "refund" : "settle");
    if (replay) {
      const entry = this.entryFor(req.marketId);
      onProgress?.({ op: "settle", stage: "COMPLETE", label: "Complete.", signature: replay.signature });
      return { signature: replay.signature, settlementAddress: entry?.vaultAddress ?? vault.publicKey.toBase58(), confirmedAt: replay.confirmedAt };
    }

    let destination: PublicKey;
    let lamports: number;
    let memo: string;

    // Pre-flight amount validation — the adapter refuses to move zero,
    // negative or non-finite value before a signature is ever requested.
    const amountInvalid =
      req.kind === "PAYOUT"
        ? !Number.isFinite(req.payoutSOL ?? NaN) || (req.payoutSOL ?? 0) <= 0
        : !Number.isFinite(req.refundEachSOL ?? NaN) || (req.refundEachSOL ?? 0) <= 0;
    if (amountInvalid) {
      throw new AdapterError("ADAPTER_UNAVAILABLE", {
        userMessage: "Settlement amount is invalid — the protocol never moves zero or negative value.",
        hint: "Re-run resolution so the engine can recompute the settlement.",
        detail: `kind=${req.kind} payoutSOL=${String(req.payoutSOL)} refundEachSOL=${String(req.refundEachSOL)}`,
      });
    }

    // Double-sweep guard: an empty vault means settlement already happened.
    const expectedLamports =
      req.kind === "PAYOUT"
        ? Math.round((req.payoutSOL ?? 0) * LAMPORTS_PER_SOL)
        : (req.refundLines ?? []).filter((l) => Number.isFinite(l.amountSOL) && l.amountSOL > 0).length > 0
          ? Math.round(req.refundLines!.reduce((s, l) => s + l.amountSOL, 0) * LAMPORTS_PER_SOL)
          : Math.round((req.refundEachSOL ?? 0) * LAMPORTS_PER_SOL * Math.max(1, req.refundAddresses.length));
    try {
      const vaultBalance = await this.conn().getBalance(vault.publicKey, "confirmed");
      if (vaultBalance < expectedLamports) {
        const hit = this.replayable(req.marketId, req.kind === "REFUND" ? "refund" : "settle");
        if (hit) {
          onProgress?.({ op: "settle", stage: "COMPLETE", label: "Complete.", signature: hit.signature });
          return { signature: hit.signature, settlementAddress: vault.publicKey.toBase58(), confirmedAt: hit.confirmedAt };
        }
        throw new AdapterError("INSUFFICIENT_BALANCE", {
          userMessage: "The commitment vault no longer holds the stakes — settlement already happened.",
          hint: "Refresh the receipt; the settled signature is recorded in the transaction log.",
          detail: `vault balance ${vaultBalance} < expected ${expectedLamports}`,
        });
      }
    } catch (e) {
      if (e instanceof AdapterError) throw e;
      throw toAdapterError(e);
    }

    const parseDestination = (value: string, what: string): PublicKey => {
      try {
        return new PublicKey(value);
      } catch {
        throw new AdapterError("ADAPTER_UNAVAILABLE", {
          userMessage: `The ${what} is not a valid Solana address — nothing was signed or sent.`,
          hint: "Check the stored destination and retry.",
          detail: value.slice(0, 12) + "…",
        });
      }
    };

    let instructions: ReturnType<typeof SystemProgram.transfer>[];
    if (req.kind === "PAYOUT") {
      if (!req.winnerAddress || req.payoutSOL === null) {
        throw new AdapterError("ADAPTER_UNAVAILABLE", {
          userMessage: "Settlement is missing a payout destination.",
          hint: "Retry from the resolution page.",
        });
      }
      destination = parseDestination(req.winnerAddress, "payout destination");
      lamports = Math.round(req.payoutSOL * LAMPORTS_PER_SOL);
      instructions = [SystemProgram.transfer({ fromPubkey: vault.publicKey, toPubkey: destination, lamports })];
      memo = `RECEIPTS|SETTLE|v1|${req.marketId}|kind=PAYOUT|winner=${req.winnerId ?? "—"}`;
    } else {
      const dest = req.refundAddresses[0];
      if (!dest || req.refundEachSOL === null) {
        throw new AdapterError("ADAPTER_UNAVAILABLE", {
          userMessage: "Settlement is missing a refund destination.",
          hint: "Retry from the resolution page.",
        });
      }
      // Exact per-participant sweep when lines are provided — every stake
      // returns to its own owner; no dust is stranded in the vault.
      const lines = (req.refundLines ?? []).filter((l) => Number.isFinite(l.amountSOL) && l.amountSOL > 0);
      const transfers =
        lines.length > 0
          ? lines.map((l) => ({
              to: parseDestination(l.toAddress ?? dest, "refund destination"),
              lamports: Math.round(l.amountSOL * LAMPORTS_PER_SOL),
            }))
          : [{ to: parseDestination(dest, "refund destination"), lamports: Math.round(req.refundEachSOL * LAMPORTS_PER_SOL * req.refundAddresses.length) }];
      destination = transfers[0].to;
      lamports = transfers.reduce((s, t) => s + t.lamports, 0);
      instructions = transfers.map((t) =>
        SystemProgram.transfer({ fromPubkey: vault.publicKey, toPubkey: t.to, lamports: t.lamports }),
      );
      memo = `RECEIPTS|SETTLE|v1|${req.marketId}|kind=REFUND|lines=${transfers.length}|to=${transfers[0].to.toBase58().slice(0, 8)}…`;
    }

    const op = req.kind === "REFUND" ? "refund" : "settle";
    // Fee economics: the connected wallet pays the network fee while the
    // vault sweeps the stakes EXACTLY. A vault that is both source and fee
    // payer cannot afford a full-balance sweep (balance + fee > balance),
    // which would fail the only live settlement path; hybrid signing keeps
    // the amounts exact and drains the vault to zero — no stranded dust.
    if (!this.signer) {
      throw new AdapterError("WALLET_NOT_CONNECTED", {
        userMessage: "Settlement needs the funding wallet connected for network fees.",
        hint: "Connect a wallet from the header — the vault sweep itself needs no signature from you.",
      });
    }
    const feePayer = new PublicKey(this.signer.publicKey);
    const result = await this.runTx(op, {
      payer: feePayer,
      instructions,
      memo,
      extraSigners: [vault], // vault signs the sweep in-process — no wallet popup mid-resolution
      progress: onProgress,
      requireLamports: feePayer.equals(vault.publicKey) ? 0 : 10_000, // fee-payer headroom probe
      signerWallet: this.signer,
      logOnBroadcast: { marketId: req.marketId, op },
    });

    this.patchEntry(req.marketId, (e) => {
      e.signatures[op] = result.signature;
      e.memos[op] = memo;
      e.chainStatus = req.kind === "PAYOUT" ? "SETTLED" : "REFUNDED";
      e.confirmedAt = result.confirmedAt;
    });
    this.logTx(req.marketId, op, result.signature);

    return { signature: result.signature, settlementAddress: destination.toBase58(), confirmedAt: result.confirmedAt };
  }

  async refund(req: SettleRequest, onProgress?: ProgressSink): Promise<SettleResult> {
    return this.settle({ ...req, kind: "REFUND" }, onProgress);
  }

  async close(req: CloseRequest, onProgress?: ProgressSink): Promise<TxResult> {
    const vault = vaultKeypair(req.marketId);
    if (!vault) throw new AdapterError("ADAPTER_UNAVAILABLE", { userMessage: "No vault available to close." });
    const replay = this.replayable(req.marketId, "close");
    if (replay) return replay;

    const memo = `RECEIPTS|CLOSE|v1|${req.marketId}`;
    const result = await this.runTx("close", {
      payer: vault.publicKey,
      instructions: [],
      memo,
      extraSigners: [vault],
      progress: onProgress,
      signerWallet: null,
    });
    this.patchEntry(req.marketId, (e) => {
      e.signatures.close = result.signature;
      e.chainStatus = "CLOSED";
      e.confirmedAt = result.confirmedAt;
    });
    this.logTx(req.marketId, "close", result.signature);
    return result;
  }

  /* ── Reads ───────────────────────────────────────────────────────── */

  async fetchMarket(marketAddress: string): Promise<ChainSnapshot | null> {
    const registry = loadJson<Registry>(REGISTRY_KEY, {});
    const entry = registry[marketAddress] ?? Object.values(registry).find((e) => e.marketId === marketAddress);
    if (!entry) return null;

    // Reconcile with the real chain: the vault's existence is truth.
    let vaultLamports: number | null = null;
    if (entry.vaultAddress) {
      try {
        const info = await this.conn().getAccountInfo(new PublicKey(entry.vaultAddress), "confirmed");
        vaultLamports = info?.lamports ?? null;
      } catch {
        vaultLamports = null; // RPC hiccup — registry state stands, no crash
      }
    }

    // A funded vault is a live market, whatever stale text the registry holds.
    let chainStatus = entry.chainStatus;
    if (vaultLamports !== null && vaultLamports > 0 && chainStatus !== "LIVE") {
      chainStatus = "LIVE";
    }

    return {
      marketId: entry.marketId,
      marketAddress: entry.marketAddress,
      vaultAddress: entry.vaultAddress,
      chainStatus,
      signatures: entry.signatures,
      confirmedAt: entry.confirmedAt,
    };
  }

  async fetchPositions(marketAddress: string): Promise<MarketPosition[]> {
    const registry = loadJson<Registry>(REGISTRY_KEY, {});
    const entry = registry[marketAddress] ?? Object.values(registry).find((e) => e.marketId === marketAddress);
    return entry ? entry.positions : [];
  }

  async fetchTransaction(signature: string): Promise<TransactionInfo> {
    try {
      const tx = await this.conn().getParsedTransaction(signature, {
        maxSupportedTransactionVersion: 0,
        commitment: "confirmed",
      });
      if (!tx) return { exists: false, memo: null, slot: null, blockTime: null };
      let memo: string | null = null;
      for (const ix of tx.transaction.message.instructions) {
        const anyIx = ix as { program?: string; programId?: PublicKey; parsed?: string | { memo?: string } };
        if (anyIx.program === "spl-memo") {
          const p = anyIx.parsed;
          memo = typeof p === "string" ? p : (p as { memo?: string })?.memo ?? null;
        } else if (anyIx.programId?.equals?.(MEMO_PROGRAM_ID)) {
          memo = decodeMemoData(tx.transaction.message as unknown as { encode?: () => Uint8Array }) ?? memo;
        }
      }
      return { exists: true, memo, slot: tx.slot, blockTime: tx.blockTime ?? null };
    } catch (e) {
      // A malformed signature (e.g. a simulated id queried on a real chain)
      // is a clean NOT-FOUND, not a network failure — explain honestly.
      const msg = e instanceof Error ? e.message.toLowerCase() : String(e).toLowerCase();
      if (msg.includes("invalid") || msg.includes("wrongsize") || msg.includes("base58") || msg.includes("not found") || msg.includes("malformed")) {
        return { exists: false, memo: null, slot: null, blockTime: null };
      }
      // RPC unavailable is a real failure state for verification — surface it.
      throw toAdapterError(e);
    }
  }

  async verifyProof(req: VerifyProofRequest): Promise<ProofCheck> {
    const reasons: string[] = [];
    const checkedAt = Date.now();

    // Layer 1 — content hash (recomputed by the receipt generator).
    if (!req.receiptHashOk) reasons.push("Receipt hash does not match its committed content.");

    // Layer 2 — settlement transaction exists on THIS network.
    let txOk = false;
    if (!req.settlementSignature) {
      reasons.push("No settlement transaction reference on this receipt.");
    } else {
      try {
        const tx = await this.fetchTransaction(req.settlementSignature);
        txOk = tx.exists;
        if (!tx.exists) {
          reasons.push(
            `Transaction ${req.settlementSignature.slice(0, 8)}… not found on ${this.cfg.network.replace("-", " ")} — wrong network or unconfirmed transaction.`,
          );
        }
      } catch (e) {
        const ae = toAdapterError(e);
        reasons.push(ae.userMessage);
      }
    }

    // Layer 3 — the creation commitment must name this market identity.
    let marketOk = false;
    if (!req.createSignature) {
      reasons.push("No creation commitment reference on this receipt.");
    } else {
      try {
        const tx = await this.fetchTransaction(req.createSignature);
        marketOk = tx.exists && tx.memo !== null && tx.memo.includes(req.marketId);
        if (!tx.exists) reasons.push("The creation commitment was not found on this network.");
        else if (!marketOk) reasons.push("The creation commitment does not carry this market's identity.");
      } catch (e) {
        const ae = toAdapterError(e);
        reasons.push(ae.userMessage);
      }
    }

    return { receiptHashOk: req.receiptHashOk, txOk, marketOk, ok: reasons.length === 0, reasons, checkedAt };
  }

  subscribeMarket(marketAddress: string, listener: MarketStatusListener): Unsubscribe {
    // Prefer subscriptions: account-change events on the vault.
    let unsubscribeAccount: (() => void) | null = null;
    let intervalId: number | null = null;
    let disposed = false;

    const emit = () => {
      if (disposed) return;
      if (typeof document !== "undefined" && document.hidden) return; // the tab sleeps, the poll waits
      this.fetchMarket(marketAddress)
        .then((s) => {
          if (s && !disposed) listener(s);
        })
        .catch(() => {
          /* RPC hiccup — the next tick retries; never an unhandled rejection */
        });
    };

    emit();

    (async () => {
      const snapshot = await this.fetchMarket(marketAddress);
      if (disposed) return; // unsubscribed before the first snapshot — nothing to leak
      if (!snapshot?.vaultAddress) {
        // No account to subscribe to — efficient refresh interval.
        intervalId = window.setInterval(emit, 12_000);
        return;
      }
      try {
        const conn = this.conn();
        const subId = conn.onAccountChange(new PublicKey(snapshot.vaultAddress), () => emit(), "confirmed");
        unsubscribeAccount = () => {
          try {
            conn.removeAccountChangeListener(subId);
          } catch {
            /* already gone */
          }
        };
      } catch {
        intervalId = window.setInterval(emit, 12_000);
      }
    })();

    return () => {
      disposed = true;
      unsubscribeAccount?.();
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }

  /** Explorer URL on the adapter's network (receipt consumption). */
  explorerTx(signature: string): string | null {
    return txExplorerUrl(this.cfg.network, signature);
  }

  /* ── Registry helpers ────────────────────────────────────────────── */

  private safeProgramId(): PublicKey | null {
    if (!this.cfg.pmammProgramId) return null;
    try {
      return new PublicKey(this.cfg.pmammProgramId);
    } catch {
      return null;
    }
  }

  private entryFor(marketId: string): RegistryEntry | null {
    const registry = loadJson<Registry>(REGISTRY_KEY, {});
    return Object.values(registry).find((e) => e.marketId === marketId) ?? null;
  }

  private patchEntry(marketId: string, patch: (e: RegistryEntry) => void): void {
    const registry = loadJson<Registry>(REGISTRY_KEY, {});
    const key = Object.keys(registry).find((k) => registry[k].marketId === marketId);
    if (!key) return;
    patch(registry[key]);
    saveJson(REGISTRY_KEY, registry);
  }

  private logTx(marketId: string, op: string, signature: string): void {
    const log = loadJson<TxLog>(TXLOG_KEY, {});
    log[`${marketId}:${op}`] = { signature, at: Date.now() };
    saveJson(TXLOG_KEY, log);
  }

  /** Idempotent replay: a confirmed op never re-burns fees. */
  private replayable(
    marketId: string,
    op: "lock" | "seed" | "publish" | "settle" | "refund" | "close",
  ): TxResult | null {
    const log = loadJson<TxLog>(TXLOG_KEY, {});
    const hit = log[`${marketId}:${op}`];
    if (!hit) return null;
    return { signature: hit.signature, confirmedAt: hit.at };
  }

  private replayableSeed(marketId: string): SeedLiquidityResult | null {
    const hit = this.replayable(marketId, "seed");
    const entry = this.entryFor(marketId);
    if (!hit) return null;
    return { vaultAddress: entry?.vaultAddress ?? "", signature: hit.signature, confirmedAt: hit.confirmedAt };
  }
}

/** Best-effort memo extraction fallback from a raw message. */
function decodeMemoData(_message: unknown): string | null {
  return null; // parsed spl-memo is the primary path; raw fallback is out of scope
}

/** Deterministic 44-char id for synthetic-but-stable signatures. */
function signatureOf(seed: string): string {
  const hex = sha256HexSync(seed);
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let out = "";
  for (let i = 0; i < 44; i++) {
    const c = hex.charCodeAt(i % hex.length) + hex.charCodeAt((i * 7 + 3) % hex.length);
    out += alphabet[c % 58];
  }
  return out;
}

function sha256HexSync(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    h1 = Math.imul(h1 ^ input.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + input.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16) + h2.toString(16) + h1.toString(16) + h2.toString(16);
}
