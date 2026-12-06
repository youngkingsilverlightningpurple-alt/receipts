/* ── Receipts · Market Adapter · DemoAdapter ──────────────────────────
   The simulated market layer. Satisfies the SAME MarketAdapter
   contract as the real pm-AMM adapter — the UI cannot tell them
   apart except by configuration.

   · Deterministic ledger persisted to localStorage — "VERIFY PROOF"
     and page refreshes survive because the ledger survives.
   · Realistic staged latency for every operation, so transaction
     progress UX is identical in both modes.
   · Optional failure injection (demoFailures config) proves the
     failure-recovery paths to judges without touching a real chain.   */

import type {
  ChainMarketStatus,
  ChainSignatureSet,
  ChainSnapshot,
  ChainOp,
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
import { DEFAULT_CONFIG, type AdapterId, type NetworkId, type ReceiptsConfig } from "./config";
import { AdapterError } from "./errors";
import { signatureLike } from "../engine/hash";

const LEDGER_KEY = "receipts.demo.ledger.v1";

interface DemoLedgerEntry {
  marketId: string;
  marketAddress: string;
  vaultAddress: string | null;
  settlementAddress: string | null;
  chainStatus: ChainMarketStatus;
  signatures: ChainSignatureSet;
  memos: Partial<Record<string, string>>;
  confirmedAt: number | null;
  createdAt: number;
  positions: MarketPosition[];
  /** Failure-injection memory: publish fails on first attempt when enabled. */
  injectedFailures: Record<string, number>;
  /** Which settlement kind the settle signature covers — a PAYOUT sweep can
   *  never be answered with a REFUND signature, or the other way around. */
  settleKind?: "PAYOUT" | "REFUND" | null;
}

type DemoLedger = Record<string, DemoLedgerEntry>; // key: marketAddress

/** In-memory fallback when localStorage is unavailable (tests, SSR, sandbox). */
const memoryLedger: DemoLedger = {};

function loadLedger(): DemoLedger {
  if (typeof window === "undefined") return memoryLedger;
  try {
    const raw = window.localStorage.getItem(LEDGER_KEY);
    return raw ? (JSON.parse(raw) as DemoLedger) : memoryLedger;
  } catch {
    return memoryLedger;
  }
}

function saveLedger(l: DemoLedger): void {
  if (typeof window === "undefined") {
    // The working set IS the memory store — never copy an object onto itself.
    if (l !== memoryLedger) {
      for (const k of Object.keys(memoryLedger)) delete memoryLedger[k];
      Object.assign(memoryLedger, l);
    }
    return;
  }
  try {
    window.localStorage.setItem(LEDGER_KEY, JSON.stringify(l));
  } catch {
    /* in-memory only */
  }
}

const sleep = (ms: number) => new Promise<void>((r) => globalThis.setTimeout(r, ms));

/** Staged demo latency — same rhythm a real RPC round-trip would have. */
async function staged(
  op: ChainOp,
  onProgress: ProgressSink | undefined,
  plan: Array<{ stage: TxStageLike; label: string; ms: number; detail?: string; signature?: string }>,
): Promise<void> {
  for (const step of plan) {
    onProgress?.({
      op,
      stage: step.stage,
      label: step.label,
      detail: step.detail,
      signature: step.signature,
    });
    await sleep(step.ms);
  }
}

type TxStageLike = "PREPARING" | "SIGNING" | "BROADCASTING" | "CONFIRMING" | "COMPLETE";

export class DemoAdapter implements MarketAdapter {
  readonly id: AdapterId = "demo";
  readonly label = "Simulated ledger · zero RPC";
  private readonly networkId: NetworkId;
  private readonly cfg: ReceiptsConfig;
  private signer: AdapterSigner | null = null;

  constructor(cfg: ReceiptsConfig = DEFAULT_CONFIG) {
    this.cfg = cfg;
    this.networkId = cfg.network;
  }

  config(): ReceiptsConfig {
    return this.cfg;
  }
  get network(): NetworkId {
    return this.networkId;
  }
  isLiveChain(): boolean {
    return false;
  }
  setSigner(signer: AdapterSigner | null): void {
    this.signer = signer; // accepted for interface parity; demo never uses it
  }
  getSigner(): AdapterSigner | null {
    return this.signer;
  }

  /* ── Lifecycle ───────────────────────────────────────────────────── */

  async createMarket(req: CreateMarketRequest, onProgress?: ProgressSink): Promise<CreateMarketResult> {
    const ledger = loadLedger();
    const marketAddress = signatureLike(`addr:${req.marketId}`).slice(0, 44);

    // Market already exists → idempotent recovery, never a duplicate burn.
    const existing = ledger[marketAddress];
    const memo = `RECEIPTS|CREATE|v1|${req.marketId}|RCP-${req.receiptNo}|odds=${req.initialOdds.yes}/${req.initialOdds.no}`;

    if (existing && existing.signatures.create) {
      const signature = existing.signatures.create;
      onProgress?.({ op: "create", stage: "CONFIRMING", label: "Already submitted — recovering…", signature });
      await sleep(160);
      onProgress?.({
        op: "create",
        stage: "COMPLETE",
        label: "Complete.",
        signature,
        detail: "market already on-chain — recovered",
      });
      return { signature, confirmedAt: existing.confirmedAt ?? Date.now(), marketAddress: existing.marketAddress };
    }

    await staged("create", onProgress, [
      { stage: "PREPARING", label: "Preparing…", ms: 140 },
      { stage: "BROADCASTING", label: "Broadcasting…", ms: 240, detail: "simulated ledger" },
      { stage: "CONFIRMING", label: "Confirming…", ms: 380 },
      {
        stage: "COMPLETE",
        label: "Complete.",
        ms: 120,
        detail: `market ${marketAddress.slice(0, 8)}…`,
        signature: signatureLike(`create:${req.marketId}`),
      },
    ]);

    const signature = signatureLike(`create:${req.marketId}`);
    const now = Date.now();
    ledger[marketAddress] = {
      marketId: req.marketId,
      marketAddress,
      vaultAddress: null,
      settlementAddress: null,
      chainStatus: "PENDING",
      signatures: { create: signature },
      memos: { create: memo },
      confirmedAt: now,
      createdAt: now,
      positions: req.participants.map((p) => ({
        participantId: p.id,
        side: p.side,
        stakeSOL: p.stakeSOL,
        shares: Math.round(p.stakeSOL * 1000),
      })),
      injectedFailures: {},
    };
    saveLedger(ledger);

    onProgress?.({
      op: "create",
      stage: "COMPLETE",
      label: "Complete.",
      signature,
      detail: `market ${marketAddress.slice(0, 8)}…`,
    });

    return { signature, confirmedAt: now, marketAddress };
  }

  async lockNegotiation(req: LockNegotiationRequest, onProgress?: ProgressSink): Promise<TxResult> {
    const ledger = loadLedger();
    const entry = this.ensureEntry(ledger, req.marketId);
    if (entry.signatures.lock) return this.replay(entry, "lock", onProgress);

    await staged("lock", onProgress, [
      { stage: "PREPARING", label: "Preparing…", ms: 120 },
      { stage: "BROADCASTING", label: "Broadcasting…", ms: 200, detail: "agreement anchor" },
      { stage: "CONFIRMING", label: "Confirming…", ms: 300 },
      { stage: "COMPLETE", label: "Complete.", ms: 100, signature: signatureLike(`lock:${req.marketId}`) },
    ]);

    const signature = signatureLike(`lock:${req.marketId}`);
    const now = Date.now();
    entry.signatures.lock = signature;
    entry.memos.lock = `RECEIPTS|LOCK|v1|${req.marketId}|odds=${req.agreedOdds}|mode=${req.mode}`;
    entry.confirmedAt = now;
    saveLedger(ledger);
    onProgress?.({ op: "lock", stage: "COMPLETE", label: "Complete.", signature });
    return { signature, confirmedAt: now };
  }

  async seedLiquidity(req: SeedLiquidityRequest, onProgress?: ProgressSink): Promise<SeedLiquidityResult> {
    const ledger = loadLedger();
    const entry = this.ensureEntry(ledger, req.marketId);
    if (entry.signatures.seed && entry.vaultAddress) {
      return this.replaySeed(entry, onProgress);
    }

    // Optional judge-facing failure injection: the FIRST seed attempt
    // fails (demo mode's last chain step before publish). Retry lands —
    // proving failure recovery without touching a real chain.
    if (this.cfg.demoFailures && !(entry.injectedFailures.seed > 0)) {
      entry.injectedFailures.seed = (entry.injectedFailures.seed ?? 0) + 1;
      saveLedger(ledger);
      await staged("seed", onProgress, [
        { stage: "PREPARING", label: "Creating pool…", ms: 300 },
        { stage: "SIGNING", label: "Funding…", ms: 340 },
        { stage: "CONFIRMING", label: "Waiting confirmation…", ms: 380 },
      ]);
      throw new AdapterError("CONFIRMATION_FAILED", {
        userMessage: "The simulated network dropped the funding — nothing was corrupted.",
        hint: "Retry — the market stays locked until the vault fills.",
        detail: "demo failure injection (demoFailures=1) — first seed attempt",
      });
    }

    // The locked liquidity script: Creating pool… Funding… Waiting confirmation… Confirmed.
    await staged("seed", onProgress, [
      { stage: "PREPARING", label: "Creating pool…", ms: 340, detail: `pm-AMM seed odds ${req.odds}%` },
      { stage: "SIGNING", label: "Funding…", ms: 380, detail: `${req.totalSOL.toFixed(2)} SOL commitment vault` },
      { stage: "BROADCASTING", label: "Funding…", ms: 240 },
      { stage: "CONFIRMING", label: "Waiting confirmation…", ms: 420 },
    ]);

    const vaultAddress = signatureLike(`vault:${req.marketId}`).slice(0, 44);
    const signature = signatureLike(`seed:${req.marketId}`);
    const now = Date.now();

    entry.vaultAddress = vaultAddress;
    entry.signatures.seed = signature;
    entry.memos.seed = `RECEIPTS|SEED|v1|${req.marketId}|total=${req.totalSOL.toFixed(3)}|odds=${req.odds}`;
    entry.confirmedAt = now;
    saveLedger(ledger);

    onProgress?.({
      op: "seed",
      stage: "COMPLETE",
      label: "Confirmed.",
      detail: `${req.totalSOL.toFixed(2)} SOL · vault ${vaultAddress.slice(0, 8)}…`,
      signature,
    });

    return { vaultAddress, signature, confirmedAt: now };
  }

  async publishMarket(req: PublishMarketRequest, onProgress?: ProgressSink): Promise<TxResult> {
    const ledger = loadLedger();
    const entry = this.ensureEntry(ledger, req.marketId);

    if (entry.signatures.publish) return this.replay(entry, "publish", onProgress);

    // Optional judge-facing failure injection: publish fails once, retry succeeds.
    if (this.cfg.demoFailures && !(entry.injectedFailures.publish > 0)) {
      entry.injectedFailures.publish = (entry.injectedFailures.publish ?? 0) + 1;
      saveLedger(ledger);
      await staged("publish", onProgress, [
        { stage: "PREPARING", label: "Preparing…", ms: 160 },
        { stage: "BROADCASTING", label: "Broadcasting…", ms: 220 },
        { stage: "CONFIRMING", label: "Confirming…", ms: 300 },
      ]);
      throw new AdapterError("CONFIRMATION_FAILED", {
        userMessage: "The simulated network dropped the publication — nothing was corrupted.",
        hint: "Retry publication. The market stays locked and funded until it succeeds.",
        detail: "demo failure injection (demoFailures=1) — first publish attempt",
      });
    }

    await staged("publish", onProgress, [
      { stage: "PREPARING", label: "Preparing…", ms: 160, detail: `pool published at ${req.odds}%` },
      { stage: "BROADCASTING", label: "Broadcasting…", ms: 240, detail: "seed odds locked in the pool" },
      { stage: "CONFIRMING", label: "Confirming…", ms: 360 },
    ]);

    const signature = signatureLike(`publish:${req.marketId}`);
    const now = Date.now();
    entry.signatures.publish = signature;
    entry.memos.publish = `RECEIPTS|PUBLISH|v1|${req.marketId}|odds=${req.odds}|seedBps=${req.seedOddsBps}`;
    entry.chainStatus = "LIVE";
    entry.confirmedAt = now;
    saveLedger(ledger);

    onProgress?.({ op: "publish", stage: "COMPLETE", label: "Complete.", signature, detail: "market is live" });
    return { signature, confirmedAt: now };
  }

  async settle(req: SettleRequest, onProgress?: ProgressSink): Promise<SettleResult> {
    const ledger = loadLedger();
    const entry = this.ensureEntry(ledger, req.marketId);
    if (entry.signatures.settle && entry.settlementAddress) {
      // The vault can only be swept once, and the recorded signature covers
      // exactly one kind. A mismatched request is refused loudly — never
      // answered with a receipt that contradicts the ledger.
      if (entry.settleKind && entry.settleKind !== req.kind) {
        throw new AdapterError("ADAPTER_UNAVAILABLE", {
          userMessage: `This market already settled as ${entry.settleKind} — a ${req.kind} sweep is impossible.`,
          hint: "The vault can only be swept once. Refresh the receipt to read the recorded outcome.",
          detail: `ledger settleKind=${entry.settleKind} · request kind=${req.kind}`,
        });
      }
      return this.replaySettle(entry, onProgress);
    }

    await staged("settle", onProgress, [
      { stage: "PREPARING", label: "Preparing settlement…", ms: 200, detail: "vault sweep" },
      { stage: "BROADCASTING", label: "Broadcasting…", ms: 280, detail: req.kind === "PAYOUT" ? "payout to the truth" : "stakes returned" },
      { stage: "CONFIRMING", label: "Confirming…", ms: 420 },
    ]);

    const signature = signatureLike(`settle:${req.marketId}`);
    const settlementAddress = entry.vaultAddress ?? signatureLike(`settleAddr:${req.marketId}`).slice(0, 44);
    const now = Date.now();

    entry.signatures.settle = signature;
    entry.signatures.refund = req.kind === "REFUND" ? signature : entry.signatures.refund;
    entry.settleKind = req.kind;
    entry.memos.settle =
      req.kind === "PAYOUT"
        ? `RECEIPTS|SETTLE|v1|${req.marketId}|kind=PAYOUT|winner=${req.winnerId ?? "—"}`
        : `RECEIPTS|SETTLE|v1|${req.marketId}|kind=REFUND`;
    entry.settlementAddress = settlementAddress;
    entry.chainStatus = req.kind === "PAYOUT" ? "SETTLED" : "REFUNDED";
    entry.confirmedAt = now;
    saveLedger(ledger);

    onProgress?.({
      op: "settle",
      stage: "COMPLETE",
      label: "Complete.",
      signature,
      detail: req.kind === "PAYOUT" ? "payout confirmed" : "refund confirmed",
    });
    return { signature, settlementAddress, confirmedAt: now };
  }

  async refund(req: SettleRequest, onProgress?: ProgressSink): Promise<SettleResult> {
    return this.settle({ ...req, kind: "REFUND" }, onProgress);
  }

  async close(req: CloseRequest, onProgress?: ProgressSink): Promise<TxResult> {
    const ledger = loadLedger();
    const entry = this.ensureEntry(ledger, req.marketId);
    if (entry.signatures.close) return this.replay(entry, "close", onProgress);

    await staged("close", onProgress, [
      { stage: "PREPARING", label: "Preparing…", ms: 140 },
      { stage: "BROADCASTING", label: "Broadcasting…", ms: 220 },
      { stage: "CONFIRMING", label: "Confirming…", ms: 320 },
    ]);

    const signature = signatureLike(`close:${req.marketId}`);
    const now = Date.now();
    entry.signatures.close = signature;
    entry.chainStatus = "CLOSED";
    entry.confirmedAt = now;
    saveLedger(ledger);
    onProgress?.({ op: "close", stage: "COMPLETE", label: "Complete.", signature });
    return { signature, confirmedAt: now };
  }

  /* ── Reads ───────────────────────────────────────────────────────── */

  async fetchMarket(marketAddress: string): Promise<ChainSnapshot | null> {
    const ledger = loadLedger();
    const entry = ledger[marketAddress] ?? this.entryByMarketId(ledger, marketAddress);
    if (!entry) return null;
    return {
      marketId: entry.marketId,
      marketAddress: entry.marketAddress,
      vaultAddress: entry.vaultAddress,
      chainStatus: entry.chainStatus,
      signatures: entry.signatures,
      confirmedAt: entry.confirmedAt,
    };
  }

  async fetchPositions(marketAddress: string): Promise<MarketPosition[]> {
    const ledger = loadLedger();
    const entry = ledger[marketAddress] ?? this.entryByMarketId(ledger, marketAddress);
    return entry ? entry.positions : [];
  }

  async fetchTransaction(signature: string): Promise<TransactionInfo> {
    const ledger = loadLedger();
    for (const entry of Object.values(ledger)) {
      for (const [op, sig] of Object.entries(entry.signatures)) {
        if (sig === signature) {
          return {
            exists: true,
            memo: entry.memos[op] ?? null,
            slot: 21000000 + (Math.abs(hashString(signature)) % 900000),
            blockTime: entry.confirmedAt,
          };
        }
      }
    }
    return { exists: false, memo: null, slot: null, blockTime: null };
  }

  async verifyProof(req: VerifyProofRequest): Promise<ProofCheck> {
    const reasons: string[] = [];
    const checkedAt = Date.now();

    // Layer 1 — the content hash (computed by the receipt generator).
    if (!req.receiptHashOk) reasons.push("Receipt hash does not match its committed content.");

    // Layer 2 — the settlement transaction must exist in the ledger.
    let txOk = false;
    if (!req.settlementSignature) {
      reasons.push("No settlement transaction reference — the receipt predates on-chain settlement.");
    } else {
      const tx = await this.fetchTransaction(req.settlementSignature);
      txOk = tx.exists;
      if (!tx.exists) reasons.push("The settlement transaction is not in the market ledger.");
    }

    // Layer 3 — the on-chain create commitment must name this market.
    let marketOk = false;
    if (!req.createSignature) {
      reasons.push("No creation commitment to check the market identity against.");
    } else {
      const tx = await this.fetchTransaction(req.createSignature);
      marketOk = tx.exists && tx.memo !== null && tx.memo.includes(req.marketId);
      if (!marketOk) reasons.push("The creation commitment does not name this market identity.");
    }

    return { receiptHashOk: req.receiptHashOk, txOk, marketOk, ok: reasons.length === 0, reasons, checkedAt };
  }

  subscribeMarket(marketAddress: string, listener: MarketStatusListener): Unsubscribe {
    const emit = () => {
      if (typeof document !== "undefined" && document.hidden) return; // the tab sleeps, the demo waits
      void this.fetchMarket(marketAddress).then((s) => {
        if (s) listener(s);
      });
    };
    emit(); // immediate
    const id = globalThis.setInterval(emit, 4000); // efficient refresh — demo ledger is cheap
    return () => globalThis.clearInterval(id);
  }

  /* ── Internals ───────────────────────────────────────────────────── */

  private entryByMarketId(ledger: DemoLedger, id: string): DemoLedgerEntry | null {
    if (ledger[id]) return ledger[id];
    for (const e of Object.values(ledger)) if (e.marketId === id) return e;
    return null;
  }

  /**
   * Upsert a ledger entry — the simulated chain is self-contained, so
   * any op that lands must be recorded even if the market was minted
   * under another adapter before a config swap.
   */
  private ensureEntry(ledger: DemoLedger, marketId: string): DemoLedgerEntry {
    const existing = this.entryByMarketId(ledger, marketId);
    if (existing) return existing;
    const marketAddress = signatureLike(`addr:${marketId}`).slice(0, 44);
    const now = Date.now();
    const fresh: DemoLedgerEntry = {
      marketId,
      marketAddress,
      vaultAddress: null,
      settlementAddress: null,
      chainStatus: "PENDING",
      signatures: {},
      memos: {},
      confirmedAt: now,
      createdAt: now,
      positions: [],
      injectedFailures: {},
      settleKind: null,
    };
    ledger[marketAddress] = fresh;
    saveLedger(ledger);
    return fresh;
  }

  /** Idempotent replay of an already-confirmed op — no duplicate burn. */
  private async replay(
    entry: DemoLedgerEntry,
    op: "create" | "lock" | "publish" | "close",
    onProgress?: ProgressSink,
  ): Promise<TxResult> {
    const signature = entry.signatures[op]!;
    onProgress?.({ op, stage: "CONFIRMING", label: "Already submitted — recovering…", signature });
    await sleep(160);
    onProgress?.({ op, stage: "COMPLETE", label: "Complete.", signature, detail: "recovered original" });
    return { signature, confirmedAt: entry.confirmedAt ?? Date.now() };
  }

  private async replaySeed(entry: DemoLedgerEntry, onProgress?: ProgressSink): Promise<SeedLiquidityResult> {
    const signature = entry.signatures.seed!;
    onProgress?.({ op: "seed", stage: "CONFIRMING", label: "Already funded — recovering…", signature });
    await sleep(160);
    onProgress?.({ op: "seed", stage: "COMPLETE", label: "Confirmed.", signature, detail: "recovered original" });
    return { vaultAddress: entry.vaultAddress!, signature, confirmedAt: entry.confirmedAt ?? Date.now() };
  }

  private async replaySettle(entry: DemoLedgerEntry, onProgress?: ProgressSink): Promise<SettleResult> {
    const signature = entry.signatures.settle!;
    onProgress?.({ op: "settle", stage: "CONFIRMING", label: "Already settled — recovering…", signature });
    await sleep(160);
    onProgress?.({ op: "settle", stage: "COMPLETE", label: "Complete.", signature });
    return { signature, settlementAddress: entry.settlementAddress ?? entry.marketAddress, confirmedAt: entry.confirmedAt ?? Date.now() };
  }
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}
