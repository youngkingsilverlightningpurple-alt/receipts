"use client";

/* ── Receipts · Truth Engine · Store ─────────────────────────────────
   The ONLY bridge between the UI and the pure engine — and, since
   Phase 3, the only bridge between the engine and the MARKET ADAPTER.

   Architecture (never violated):
     UI  →  this store  →  Truth Engine (pure)
                      ↘  Market Adapter (demo | pm-AMM)  →  Solana

   React components never import blockchain code. Every chain fact
   arrives through state; every chain action through these actions.

   Persistence: localStorage survives judge refreshes mid-demo, and
   now carries the chain state with it — signatures, addresses, and
   the proof all restore exactly. Recovery: a refresh during RESOLVING
   exposes "Resume finalization"; an interrupted chain op leaves the
   local market at its last valid status and one retry action
   completes the missing step — local state is never corrupted.      */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Market } from "./types";
import { createMarket, createCustomMarket } from "./market";
import { transition } from "./stateMachine";
import {
  submitOffer,
  agree,
  fallbackToSeed,
  commitToVault,
  seedVault,
  canAgree,
  meetPoint,
  currentPositions,
  countersRemaining,
} from "./negotiation";
import {
  openResolution,
  submitEvidence,
  postChallenge,
  attestQuorum,
  closeChallenge,
  finalize,
} from "./resolution";
import { generateReceipt, attachReceiptChain, verifyReceipt } from "./receipt";
import { CANONICAL_SCENARIO, matchScenario, scriptFor } from "./scenarios";
import { NegotiationError } from "./negotiation";
import { getAdapter } from "@/lib/adapter";
import { serializeError, AdapterError } from "@/lib/adapter/errors";
import { txExplorerUrl, resolveConfig } from "@/lib/adapter/config";
import type { ChainOp, ProofCheck, ProgressSink, TxStage, ParticipantSeed } from "@/lib/adapter/types";
import type { ReceiptChain } from "./types";
import { useWallet } from "@/lib/wallet/wallet";

/** Adapter seed DTO from engine participants (fixed 2-tuple). */
function seedParticipants(ps: Market["participants"]): [ParticipantSeed, ParticipantSeed] {
  return [
    { id: ps[0].id, handle: ps[0].handle, side: ps[0].side, openOdds: ps[0].openOdds, stakeSOL: ps[0].stake },
    { id: ps[1].id, handle: ps[1].handle, side: ps[1].side, openOdds: ps[1].openOdds, stakeSOL: ps[1].stake },
  ];
}

const STORAGE_KEY = "receipts.demo.v1";
/** Monotonic receipt numbering — three forges must never mint two RCP-0042s. */
const COUNTER_KEY = "receipts.demo.counter.v1";

function nextReceiptNo(): string {
  try {
    const raw = window.localStorage.getItem(COUNTER_KEY);
    const n = Number.isFinite(Number(raw)) ? Math.max(42, Number(raw)) : 42;
    const next = n + 1;
    window.localStorage.setItem(COUNTER_KEY, String(next));
    return String(next).padStart(4, "0");
  } catch {
    return "0043"; // storage unavailable — old two-number behavior
  }
}

export interface DemoLogEntry {
  stage: string;
  label: string;
  detail?: string;
  at: number;
}

/* ── Chain progress — the transaction UX state ─────────────────────── */

export interface ChainError {
  code: string;
  userMessage: string;
  hint?: string;
  retryable: boolean;
  op: ChainOp | null;
}

export interface ChainProgressState {
  op: ChainOp | null;
  stage: TxStage | null;
  label: string | null;
  detail: string | null;
  signature: string | null;
  error: ChainError | null;
}

const IDLE_PROGRESS: ChainProgressState = {
  op: null,
  stage: null,
  label: null,
  detail: null,
  signature: null,
  error: null,
};

interface StoreValue {
  hydrated: boolean;
  market: Market | null;
  demo: { running: boolean; stage: string | null; log: DemoLogEntry[] };
  /** Chain plumbing — which adapter, live progress, verification. */
  chain: {
    adapterId: "demo" | "pmamm" | null;
    network: string | null;
    isLiveChain: boolean;
    progress: ChainProgressState;
    busy: boolean;
    proof: { checking: boolean; result: ProofCheck | null };
    requiresWallet: boolean;
  };
  derived: {
    positions: { a: number; b: number } | null;
    canAgree: boolean;
    meetPoint: number | null;
    countersLeft: Record<string, number>;
  };
  actions: {
    forge: (argument: string) => Promise<void>;
    openNegotiation: () => void;
    offer: (participantId: string, probability: number) => void;
    lock: () => void;
    fallback: () => void;
    commit: () => Promise<void>;
    runFullResolution: (simulateFailure?: boolean) => Promise<void>;
    resumeFinalization: (simulateFailure?: boolean) => Promise<void>;
    mintReceipt: () => Promise<void>;
    /** One retry action, driven by state — always lands on a valid status. */
    retryChain: () => Promise<void>;
    verifyProof: () => Promise<void>;
    reset: () => void;
  };
}

const StoreContext = createContext<StoreValue | null>(null);

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function persist(market: Market | null) {
  try {
    if (market === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ market }));
  } catch {
    /* storage unavailable — demo continues in-memory */
  }
}

/** Every status the state machine can legally hold — corrupt stored
 *  markets (old schema, hand-edited, foreign builds) are discarded. */
const VALID_STATUSES: ReadonlySet<string> = new Set([
  "DRAFT", "CREATED", "NEGOTIATING", "LOCKED", "LIVE", "RESOLVING", "RESOLVED", "RECEIPT_GENERATED",
]);

function loadStored(): Market | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { market?: Market };
    const m = parsed.market;
    const ok =
      !!m &&
      typeof m.id === "string" &&
      typeof m.no === "string" &&
      typeof m.argument === "string" &&
      typeof m.status === "string" && VALID_STATUSES.has(m.status) &&
      Array.isArray(m.history) &&
      Array.isArray(m.evidence) &&
      Array.isArray(m.challenges) &&
      Array.isArray(m.participants) && m.participants.length === 2 &&
      m.participants.every(
        (p) => p && typeof p.id === "string" && typeof p.stake === "number" && Number.isFinite(p.stake) && p.stake > 0,
      ) &&
      !!m.negotiation && typeof m.negotiation === "object" && Array.isArray(m.negotiation.offers) &&
      (!m.chain || (typeof m.chain === "object" && !!m.chain.signatures && typeof m.chain.signatures === "object"));
    if (!ok) return null;
    // Receipt integrity: a hand-edited receipt must never render as truth.
    // The proof recomputes from the committed content — any mismatch means
    // the whole blob is discarded and the canonical scenario re-seeds.
    if (m.receipt) {
      const shapeOk =
        typeof m.receipt.proof === "string" &&
        typeof m.receipt.content === "string" &&
        m.receipt.content.includes(`"no":"${m.no}"`);
      if (!shapeOk || !verifyReceipt(m.receipt).ok) return null;
    }
    return m;
  } catch {
    return null;
  }
}

export function MarketProvider({ children }: { children: ReactNode }) {
  const { address: walletAddress, status: walletStatus } = useWallet();

  const [market, setMarketState] = useState<Market | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [demo, setDemo] = useState<{ running: boolean; stage: string | null; log: DemoLogEntry[] }>({
    running: false,
    stage: null,
    log: [],
  });
  const [progress, setProgress] = useState<ChainProgressState>(IDLE_PROGRESS);
  const [proof, setProof] = useState<{ checking: boolean; result: ProofCheck | null }>({
    checking: false,
    result: null,
  });
  const [adapterInfo, setAdapterInfo] = useState<{ adapterId: "demo" | "pmamm" | null; network: string | null; isLiveChain: boolean }>({
    adapterId: null,
    network: null,
    isLiveChain: false,
  });

  const ref = useRef<Market | null>(null);
  const runningRef = useRef(false);
  const chainBusyRef = useRef(false);
  const autoAnchorRef = useRef<string | null>(null);

  /* Hydrate once on mount. No market stored → seed the canonical
     demo market so every locked screen renders its locked content. */
  useEffect(() => {
    let m = loadStored();
    if (!m) {
      m = createMarket(CANONICAL_SCENARIO, { no: "0042" });
      persist(m);
    }
    ref.current = m;
    setMarketState(m);
    setHydrated(true);

    const cfg = resolveConfig();
    setAdapterInfo({ adapterId: cfg.adapter, network: cfg.network, isLiveChain: cfg.network !== "development" });
  }, []);

  const apply = useCallback((fn: (m: Market) => Market) => {
    const cur = ref.current;
    if (!cur) return null;
    const next = fn(cur);
    if (next === cur) return cur; // no-op — no re-render, no storage write
    ref.current = next;
    setMarketState(next);
    persist(next);
    return next;
  }, []);

  const logStage = useCallback((stage: string, label: string, detail?: string) => {
    setDemo((d) => ({
      ...d,
      stage,
      log: [...d.log, { stage, label, detail, at: Date.now() }],
    }));
  }, []);

  /* ── Chain plumbing ──────────────────────────────────────────────── */

  const sink = useCallback((op: ChainOp) => {
    const onProgress: ProgressSink = (p) => {
      setProgress({
        op,
        stage: p.stage,
        label: p.label,
        detail: p.detail ?? null,
        signature: p.signature ?? null,
        error: null,
      });
    };
    return onProgress;
  }, []);

  const failProgress = useCallback((op: ChainOp | null, e: unknown) => {
    const s = serializeError(e);
    setProgress((prev) => ({
      op,
      stage: null,
      label: null,
      detail: null,
      signature: prev.signature,
      error: { ...s, op },
    }));
  }, []);

  /** Attach chain facts to the local market after a confirmed op.
   *  forMarketId: long-running ops must never contaminate a market that
   *  was forged while the request was in flight. */
  const attachChain = useCallback(
    (patch: Partial<NonNullable<Market["chain"]>>, opSignatures: Partial<Record<string, string>> = {}, forMarketId?: string) => {
      apply((m) => {
        if (forMarketId && m.id !== forMarketId) return m;
        const base: Market["chain"] = m.chain ?? {
          adapter: "demo",
          network: "development",
          marketAddress: null,
          vaultAddress: null,
          settlementAddress: null,
          signatures: {},
          chainStatus: null,
          confirmedAt: null,
        };
        const merged: Market["chain"] = {
          ...base,
          ...patch,
          signatures: { ...base.signatures, ...opSignatures },
        };
        return { ...m, chain: merged };
      });
    },
    [apply],
  );

  /** The full settlement sweep — adapter call, then receipt mint with chain.
   *  Reentrancy-safe: chainBusyRef is held for the entire sweep, so fast
   *  double-clicks can never broadcast two settlements. */
  const settleAndMint = useCallback(
    async (mkt: Market, opts: { simulateFailure?: boolean; log?: boolean } = {}): Promise<boolean> => {
      if (!mkt.resolution || chainBusyRef.current) return false;
      chainBusyRef.current = true;
      const marketId = mkt.id;
      try {
        const kind = mkt.resolution.kind;
        const adapter = await getAdapter();
        const cfg = adapter.config();

        if (opts.log) {
          logStage(
            "SETTLE",
            kind === "PAYOUT" ? "SETTLEMENT AUTHORIZED" : "REFUND AUTHORIZED",
            kind === "PAYOUT" ? "vault sweep → the truth" : "vault sweep → stakes returned",
          );
        }

        // In this build the funding wallet is the settlement destination:
        // both stakes originate from one wallet, so payout and refunds sweep
        // back to it. When both participants connect wallets, the adapter
        // already carries real per-participant destinations.
        const destination = walletAddress ?? null;
        if (adapter.isLiveChain() && !destination) {
          failProgress("settle", new Error("wallet missing"));
          setProgress((prev) => ({
            ...prev,
            error: {
              code: "WALLET_NOT_CONNECTED",
              userMessage: "Connect the wallet that funded this market to settle on-chain.",
              hint: "Demo mode settles without a wallet.",
              retryable: false,
              op: "settle",
            },
          }));
          return false;
        }

        // THE INVARIANT, ON A LIVE CHAIN: this single-wallet build cannot
        // prove the connected wallet IS the resolved winner. The protocol
        // refuses to pay a proxy — it fails to pay instead. It can never
        // wrongfully pay.
        if (kind === "PAYOUT" && adapter.isLiveChain()) {
          failProgress(
            "settle",
            new AdapterError("ADAPTER_UNAVAILABLE", {
              userMessage: "Payout needs the resolved winner's own wallet connected.",
              hint: "The protocol refuses to pay a proxy — the stakes stay vaulted until the winner's wallet signs.",
              detail: `winnerId=${mkt.resolution.winnerId} cannot be proven to own ${String(destination).slice(0, 8)}…`,
            }),
          );
          return false;
        }

        // Exact per-participant refund sweep (each stake returns to its
        // owner) — falls back to the uniform sweep when stakes are equal.
        const refundLines =
          kind === "REFUND" && mkt.resolution.refund?.amountsSOL && destination
            ? Object.entries(mkt.resolution.refund.amountsSOL).map(([participantId, amountSOL]) => ({
                participantId,
                amountSOL,
                toAddress: destination,
              }))
            : null;

        const result =
          kind === "PAYOUT"
            ? await adapter.settle(
                {
                  marketId,
                  kind: "PAYOUT",
                  winnerId: mkt.resolution.winnerId,
                  winnerAddress: destination,
                  payoutSOL: mkt.resolution.payout?.amountSOL ?? null,
                  refundEachSOL: null,
                  refundAddresses: destination ? [destination] : [],
                },
                sink("settle"),
              )
            : await adapter.refund(
                {
                  marketId,
                  kind: "REFUND",
                  winnerId: null,
                  winnerAddress: null,
                  payoutSOL: null,
                  refundEachSOL: mkt.resolution.refund?.amountEachSOL ?? null,
                  refundAddresses: destination ? [destination] : [],
                  refundLines: refundLines ?? undefined,
                },
                sink("settle"),
              );

        const chainBlock: ReceiptChain = {
          network: cfg.network,
          adapter: adapter.id,
          marketAddress: mkt.chain?.marketAddress ?? result.settlementAddress,
          settlementAddress: result.settlementAddress,
          transactionSignature: result.signature,
          createSignature: mkt.chain?.signatures.create ?? null,
          seedSignature: mkt.chain?.signatures.seed ?? null,
          publishSignature: mkt.chain?.signatures.publish ?? null,
          explorerUrl: txExplorerUrl(cfg.network, result.signature),
          confirmationTime: result.confirmedAt,
          proofIdentifier: kind === "PAYOUT" ? "RECEIPTS|SETTLE|v1|kind=PAYOUT" : "RECEIPTS|SETTLE|v1|kind=REFUND",
        };

        attachChain(
          {
            settlementAddress: result.settlementAddress,
            chainStatus: kind === "PAYOUT" ? "SETTLED" : "REFUNDED",
            confirmedAt: result.confirmedAt,
          },
          { settle: result.signature },
          marketId,
        );

        if (opts.log) {
          logStage("SETTLE", "SETTLEMENT CONFIRMED", result.signature.slice(0, 12) + "…");
        }

        // 6 · the receipt mints — immutable, proof-committed, chain-sealed.
        //     Identity-guarded: a market forged mid-settlement is untouched.
        apply((m) =>
          m.id !== marketId
            ? m
            : m.receipt
              ? attachReceiptChain(m, chainBlock)
              : generateReceipt(m, Date.now(), chainBlock).market,
        );
        setProgress(IDLE_PROGRESS);
        return true;
      } catch (e) {
        failProgress("settle", e);
        return false;
      } finally {
        chainBusyRef.current = false;
      }
    },
    [apply, attachChain, failProgress, logStage, sink, walletAddress],
  );

  /* ── Actions ─────────────────────────────────────────────────────── */

  /** Anchor an already-minted market with the adapter (idempotent).
   *  Serialized by chainBusyRef like every other chain op — a settle in
   *  flight and an anchor can never interleave writes to one progress. */
  const anchorCreation = useCallback(
    async (mkt: Market) => {
      if (chainBusyRef.current) return;
      chainBusyRef.current = true;
      try {
        const adapter = await getAdapter();
        const cfg = adapter.config();
        const result = await adapter.createMarket(
          {
            marketId: mkt.id,
            receiptNo: mkt.no,
            argument: mkt.argument,
            category: mkt.category,
            rules: mkt.rules,
            creator: mkt.creator,
            initialOdds: mkt.initialOdds,
            seededOdds: mkt.seededOdds,
            participants: seedParticipants(mkt.participants),
          },
          sink("create"),
        );
        attachChain(
          {
            adapter: adapter.id,
            network: cfg.network,
            marketAddress: result.marketAddress,
            chainStatus: "PENDING",
            confirmedAt: result.confirmedAt,
          },
          { create: result.signature },
          mkt.id,
        );
        setProgress(IDLE_PROGRESS);
      } catch (e) {
        // Local state stays CREATED — valid. Retry anchors it later.
        failProgress("create", e);
      } finally {
        chainBusyRef.current = false;
      }
    },
    [attachChain, failProgress, sink],
  );

  /* Fresh markets must carry their creation anchor. Markets that never
     went through forge — the canonical seed on first visit, every market
     after RESET DEMO STATE, straight entries into /negotiate — would
     otherwise settle and mint receipts whose verify step honestly reports
     "no creation commitment". One idempotent anchor attempt per market,
     silent on failure (the manual retry path still exists).            */
  useEffect(() => {
    const m = market;
    if (!hydrated || !m || m.status !== "CREATED") return;
    if (m.chain?.signatures.create) return;
    if (autoAnchorRef.current === m.id) return;
    autoAnchorRef.current = m.id;
    void anchorCreation(m);
  }, [hydrated, market, anchorCreation]);

  const forgeInternal = useCallback(
    async (argument: string) => {
      // No silent fallback: a blank or oversized claim is rejected by the
      // engine itself (MarketError) — the UI surfaces it, nothing mints.
      const text = argument.trim();
      const s = matchScenario(text);
      const no = nextReceiptNo();

      // 1 · THE ENGINE MINTS — pure, instant, always (DRAFT → CREATED).
      const draft = s ? createMarket(s, { no }) : createCustomMarket(text, { no });
      // Claim the anchor slot BEFORE the state lands: forgeInternal awaits
      // anchorCreation itself, so the auto-anchor effect below must not
      // fire a second createMarket for the same fresh market.
      autoAnchorRef.current = draft.id;
      ref.current = draft;
      setMarketState(draft);
      persist(draft);
      setProgress(IDLE_PROGRESS);
      setProof({ checking: false, result: null });

      // 2 · THE ADAPTER ANCHORS — demo ledger or real Solana commitment.
      await anchorCreation(draft);
    },
    [anchorCreation],
  );

  const forge = useCallback(
    (argument: string) => forgeInternal(argument),
    [forgeInternal],
  );

  const openNegotiation = useCallback(() => {
    apply((m) =>
      m.status === "CREATED"
        ? transition(m, "NEGOTIATING", "Both sides summoned to the arena. Offers open.")
        : m,
    );
  }, [apply]);

  const offer = useCallback(
    (participantId: string, probability: number) => {
      apply((m) => {
        // ignore unchanged re-dispatches (slider wiggles must not burn counters)
        try {
          const cur = currentPositions(m);
          const curVal =
            participantId === m.participants[0].id ? cur.a : participantId === m.participants[1].id ? cur.b : null;
          if (curVal === null || curVal === probability) return m;
          return submitOffer(m, participantId, probability);
        } catch (e) {
          if (e instanceof NegotiationError) return m; // cap reached — UI shows the fallback path
          throw e; // unknown engine failures must surface, never hide
        }
      });
    },
    [apply],
  );

  const lock = useCallback(() => {
    apply((m) => (m.status === "NEGOTIATING" && canAgree(m) ? agree(m) : m));
  }, [apply]);

  const fallback = useCallback(() => {
    apply((m) => (m.status === "NEGOTIATING" ? fallbackToSeed(m) : m));
  }, [apply]);

  /* ── COMMIT — agreement anchors, liquidity seeds, market publishes ── */

  const commit = useCallback(async () => {
    const start = ref.current;
    if (!start || start.status !== "LOCKED" || chainBusyRef.current) return;
    chainBusyRef.current = true;
    const marketId = start.id;
    // The op label follows the actual step in flight — errors never misname themselves.
    let currentOp: "seed" | "publish" = "seed";
    setProgress({ ...IDLE_PROGRESS, op: "seed", stage: "PREPARING", label: "Creating pool…" });

    try {
      const adapter = await getAdapter();
      const cfg = adapter.config();
      const mkt = ref.current;
      // Identity guard: a market forged while the wallet popup was open
      // must never receive another market's chain facts. The early exit
      // still clears progress — a stranded PREPARING would freeze chain.busy.
      if (!mkt || mkt.status !== "LOCKED" || mkt.id !== marketId) {
        setProgress(IDLE_PROGRESS);
        return;
      }

      // 1 · The agreement anchors on-chain (off-chain negotiation, on-chain fact).
      try {
        const lock = await adapter.lockNegotiation(
          {
            marketId: mkt.id,
            agreedOdds: mkt.finalOdds ?? mkt.seededOdds,
            mode: mkt.negotiation.mode ?? "FALLBACK_SEEDED",
            closedBy: mkt.negotiation.closedBy ?? "SEEDED_FALLBACK",
          },
          sink("lock"),
        );
        attachChain({ adapter: adapter.id, network: cfg.network }, { lock: lock.signature }, marketId);
      } catch (e) {
        // The agreement is real regardless; the anchor retries via retryChain.
        failProgress("lock", e);
        return;
      }

      // 2 · Liquidity — the commitment vault fills. Creating pool… Funding…
      currentOp = "seed";
      const total = mkt.participants.reduce((s, p) => s + p.stake, 0);
      const seed = await adapter.seedLiquidity(
        {
          marketId: mkt.id,
          totalSOL: total,
          participants: seedParticipants(mkt.participants),
          odds: mkt.finalOdds ?? mkt.seededOdds,
        },
        sink("seed"),
      );

      // 3 · pm-AMM mode: vault entry now (no transition), publish next.
      //     Demo mode: engine commit (LOCKED → LIVE with vault entry).
      if (adapter.isLiveChain()) {
        apply((m) =>
          m.id === marketId
            ? seedVault(m, {
                seededAt: Date.now(),
                amountEachSOL: m.participants[0].stake,
                participants: [m.participants[0].id, m.participants[1].id],
                address: seed.vaultAddress,
              })
            : m,
        );
        attachChain(
          { vaultAddress: seed.vaultAddress, confirmedAt: seed.confirmedAt },
          { seed: seed.signature },
          marketId,
        );

        // 4 · PUBLISH — pool live at the negotiated odds.
        currentOp = "publish";
        const pub = await adapter.publishMarket(
          {
            marketId: mkt.id,
            marketAddress: mkt.chain?.marketAddress ?? seed.vaultAddress,
            vaultAddress: seed.vaultAddress,
            odds: mkt.finalOdds ?? mkt.seededOdds,
            seedOddsBps: Math.min(9900, Math.max(1, Math.round((mkt.finalOdds ?? mkt.seededOdds) * 100))),
          },
          sink("publish"),
        );
        apply((m) =>
          m.id === marketId && m.status === "LOCKED"
            ? transition(m, "LIVE", `Commitment vault funded — pool published at ${m.finalOdds}%. Market is live.`, pub.confirmedAt)
            : m,
        );
        attachChain(
          { chainStatus: "LIVE", confirmedAt: pub.confirmedAt },
          { publish: pub.signature },
          marketId,
        );
      } else {
        apply((m) => (m.id === marketId ? commitToVault(m, seed.confirmedAt) : m));
        attachChain(
          {
            adapter: adapter.id,
            network: cfg.network,
            vaultAddress: seed.vaultAddress,
            chainStatus: "LIVE",
            confirmedAt: seed.confirmedAt,
          },
          { seed: seed.signature },
          marketId,
        );
      }

      setProgress(IDLE_PROGRESS);
    } catch (e) {
      // Local state stays LOCKED (valid) — the market is negotiated and
      // anchored, publication simply hasn't landed. Retry completes it.
      // The label names the op that actually failed — never a guess.
      failProgress(currentOp, e);
    } finally {
      chainBusyRef.current = false;
    }
  }, [apply, attachChain, failProgress, sink]);

  /* ── THE DEMO MODE — one button, the whole truth ─────────────────── */

  const runFullResolution = useCallback(
    async (simulateFailure = false) => {
      const start = ref.current;
      if (!start || start.status !== "LIVE" || runningRef.current) return;
      runningRef.current = true;
      setDemo({ running: true, stage: "OPENING", log: [] });
      const marketId = start.id;

      // Identity-guarded steps: if a new argument is forged mid-run, the
      // scripted stages never touch the new market — they fail honestly.
      const step = (fn: (m: Market) => Market) => apply((m) => (m.id === marketId ? fn(m) : m));

      try {
        // 1 · LIVE → RESOLVING — the evidence window opens
        logStage("OPENING", "RESOLUTION OPENED", "Challenge clock started");
        step((m) => openResolution(m));
        await sleep(1000);

        // 2 · a challenger posts a bond — noise has a price
        logStage("CHALLENGE", "CHALLENGE POSTED", "@DEXSCEPTIC · 0.02 SOL bond");
        step((m) => postChallenge(m, { challenger: "@DEXSCEPTIC", bondSOL: 0.02, claim: "Source snapshot is stale" }));
        await sleep(900);

        // 3 · evidence arrives, anchored, one entry at a time —
        //     pacing derives from the authored script offsets, never timers
        logStage("EVIDENCE", "EVIDENCE ARRIVED", "");
        const script = scriptFor(start.scenarioId);
        let lastOffset = 0;
        for (const e of script) {
          step((m) =>
            submitEvidence(m, { label: e.label, title: e.title, detail: e.detail, source: e.source, verified: e.verified }),
          );
          setDemo((d) => ({
            ...d,
            log: d.log.map((x, i) =>
              i === d.log.length - 1 && x.stage === "EVIDENCE"
                ? { ...x, detail: `${ref.current?.evidence.length ?? 0} entries anchored` }
                : x,
            ),
          }));
          const authoredGap = Math.max(0, e.offsetMs - lastOffset);
          lastOffset = e.offsetMs;
          await sleep(Math.min(1200, Math.max(500, authoredGap)));
        }

        // 4 · verification — the challenge is dismissed, quorum attests
        logStage("VERIFY", "VERIFICATION", "Sources re-checked · quorum attests");
        step((m) => closeChallenge(m, "DISMISSED"));
        step((m) => attestQuorum(m));
        await sleep(1100);

        // 5 · THE GUARDS — the refund invariant runs first, always
        logStage("VERDICT", simulateFailure ? "GUARD FAILED" : "GUARDS PASSED", simulateFailure ? "Refund invariant enforced" : "Payout authorized");
        step((m) => finalize(m, { simulateFailure }));
        await sleep(900);

        // 5.5 · THE SETTLEMENT — vault sweep via the market adapter
        const resolved = ref.current;
        if (resolved?.resolution) {
          const ok = await settleAndMint(resolved, { log: true });
          if (!ok) {
            logStage("SETTLE", "SETTLEMENT PENDING", "retry settles — nothing was corrupted");
            return; // finally clause stops the runner; state stays RESOLVED
          }
        }

        const done = ref.current;
        if (done?.receipt) {
          logStage(
            "RECEIPT",
            "RECEIPT GENERATED",
            done.resolution?.kind === "REFUND" ? `REFUND SETTLED · ${done.no}` : `SETTLED · ${done.no}`,
          );
        }
        await sleep(600);
      } catch (e) {
        // The runner fails loudly-but-calmly: the log records what happened,
        // local state stays valid, the finally clause releases the runner.
        logStage(
          "ERROR",
          "RESOLUTION PAUSED",
          e instanceof Error ? e.message : "unexpected error — nothing was corrupted",
        );
      } finally {
        setDemo((d) => ({ ...d, running: false, stage: null }));
        runningRef.current = false;
      }
    },
    [apply, logStage, settleAndMint],
  );

  /** Recovery for a judge who refreshed mid-resolution. */
  const resumeFinalization = useCallback(
    async (simulateFailure = false) => {
      const start = ref.current;
      if (!start || start.status !== "RESOLVING" || runningRef.current) return;
      runningRef.current = true;
      const marketId = start.id;
      setDemo({ running: true, stage: "VERDICT", log: [] });

      try {
        const x = apply((m) => {
          if (m.id !== marketId) return m;
          const closed = m.challenges.every((c) => c.status !== "OPEN") ? m : closeChallenge(m, "DISMISSED");
          return attestQuorum(closed);
        });
        if (!x || x.status !== "RESOLVING") return;

        logStage("VERIFY", "RESUMED", "Completing verification from persisted state");
        logStage("VERDICT", simulateFailure ? "GUARD FAILED" : "GUARDS PASSED", simulateFailure ? "Refund invariant enforced" : "Payout authorized");

        const settled = finalize(x, { simulateFailure });
        apply((m) => (m.id === marketId ? settled : m));

        const resolved = ref.current;
        if (resolved?.resolution) {
          const ok = await settleAndMint(resolved, { log: true });
          if (!ok) return;
        }
        logStage("RECEIPT", "RECEIPT GENERATED", `SETTLED · ${settled.no}`);
      } catch (e) {
        logStage(
          "ERROR",
          "RESOLUTION PAUSED",
          e instanceof Error ? e.message : "unexpected error — nothing was corrupted",
        );
      } finally {
        setDemo((d) => ({ ...d, running: false, stage: null }));
        runningRef.current = false;
      }
    },
    [apply, logStage, settleAndMint],
  );

  /** Mint the receipt if finalization completed but minting was interrupted. */
  const mintReceipt = useCallback(async () => {
    const m = ref.current;
    if (!m || m.status !== "RESOLVED" || m.receipt) return;
    await settleAndMint(m, { log: false });
    if (!ref.current?.receipt) {
      // Settlement unavailable — still mint the honest receipt (no chain
      // facts), the chain seals via attachReceiptChain when it lands.
      apply((mm) => (mm.receipt ? mm : generateReceipt(mm).market));
      setProgress(IDLE_PROGRESS);
    }
  }, [apply, settleAndMint]);

  /* ── ONE RETRY — state-driven recovery, always lands valid ───────── */

  const retryChain = useCallback(async () => {
    const m = ref.current;
    if (!m || chainBusyRef.current || runningRef.current) return;

    // a) creation never anchored → re-anchor the SAME market (idempotent)
    if (m.status === "CREATED" && !m.chain?.signatures.create) {
      await anchorCreation(m);
      return;
    }

    // b) locked but not live → complete seed + publish (idempotent)
    if (m.status === "LOCKED") {
      await commit();
      return;
    }

    // c) resolved but settlement missing → settle then mint
    if (m.status === "RESOLVED" && m.resolution) {
      setProgress(IDLE_PROGRESS);
      const ok = await settleAndMint(m, { log: true });
      if (!ok) return;
      return;
    }

    // d) receipt minted without chain facts → settle replay + seal
    if (m.status === "RECEIPT_GENERATED" && m.receipt && !m.receipt.chain && m.resolution) {
      await settleAndMint(m, { log: true });
      return;
    }
  }, [anchorCreation, commit, settleAndMint]);

  /* ── PROOF — three layers, never throws ──────────────────────────── */

  const verifyProofAction = useCallback(async () => {
    const m = ref.current;
    if (!m?.receipt) return;
    setProof({ checking: true, result: null });
    try {
      const adapter = await getAdapter();
      const result = await adapter.verifyProof({
        marketId: m.id,
        receiptHashOk: verifyReceipt(m.receipt).ok,
        settlementSignature: m.receipt.chain?.transactionSignature ?? null,
        createSignature: m.chain?.signatures.create ?? m.receipt.chain?.createSignature ?? null,
        marketAddress: m.chain?.marketAddress ?? m.receipt.chain?.marketAddress ?? null,
      });
      setProof({ checking: false, result });
    } catch (e) {
      const s = serializeError(e);
      setProof({
        checking: false,
        result: {
          receiptHashOk: verifyReceipt(m.receipt).ok,
          txOk: false,
          marketOk: false,
          ok: false,
          reasons: [s.userMessage, s.hint ?? "Verification could not reach the market ledger."],
          checkedAt: Date.now(),
        },
      });
    }
  }, []);

  /* ── Status sync — subscriptions where supported ─────────────────── */

  const marketAddress = market?.chain?.marketAddress ?? null;
  useEffect(() => {
    if (!marketAddress) return;
    let unsub: (() => void) | null = null;
    let cancelled = false;
    (async () => {
      const adapter = await getAdapter().catch(() => null);
      if (!adapter || cancelled) return;
      unsub = adapter.subscribeMarket(marketAddress, (snapshot) => {
        apply((m) => {
          if (!m.chain || m.chain.marketAddress !== snapshot.marketAddress) return m;
          // Emit only real deltas — a poll that reports no change must not
          // re-render the tree or rewrite storage every 4 seconds.
          const statusChanged = m.chain.chainStatus !== snapshot.chainStatus;
          const vaultChanged = snapshot.vaultAddress != null && m.chain.vaultAddress !== snapshot.vaultAddress;
          const timeChanged = snapshot.confirmedAt != null && m.chain.confirmedAt !== snapshot.confirmedAt;
          if (!statusChanged && !vaultChanged && !timeChanged) return m;
          return {
            ...m,
            chain: {
              ...m.chain,
              chainStatus: snapshot.chainStatus,
              vaultAddress: snapshot.vaultAddress ?? m.chain.vaultAddress,
              confirmedAt: snapshot.confirmedAt ?? m.chain.confirmedAt,
            },
          };
        });
      });
    })();
    return () => {
      cancelled = true;
      unsub?.();
    };
  }, [marketAddress, apply]);

  const reset = useCallback(() => {
    const fresh = createMarket(CANONICAL_SCENARIO, { no: "0042" });
    ref.current = fresh;
    setMarketState(fresh);
    setDemo({ running: false, stage: null, log: [] });
    setProgress(IDLE_PROGRESS);
    setProof({ checking: false, result: null });
    persist(fresh);
    try {
      window.localStorage.setItem(COUNTER_KEY, "42"); // the demo restarts its story
    } catch {
      /* storage unavailable — numbering simply continues */
    }
  }, []);

  /* ── Derived ─────────────────────────────────────────────────────── */

  const derived = useMemo(() => {
    const m = market;
    if (!m || m.status === "DRAFT" || m.status === "CREATED") {
      return { positions: null, canAgree: false, meetPoint: null, countersLeft: {} as Record<string, number> };
    }
    return {
      positions: currentPositions(m),
      canAgree: canAgree(m),
      meetPoint: meetPoint(m),
      countersLeft: Object.fromEntries(
        m.participants.map((p) => [p.id, countersRemaining(m, p.id)]),
      ),
    };
  }, [market]);

  const chainValue = useMemo(
    () => ({
      adapterId: adapterInfo.adapterId,
      network: adapterInfo.network,
      isLiveChain: adapterInfo.isLiveChain,
      progress,
      busy:
        (progress.op !== null && progress.stage !== null && progress.stage !== "COMPLETE") ||
        chainBusyRef.current ||
        demo.running,
      proof,
      requiresWallet: adapterInfo.adapterId === "pmamm" && walletStatus !== "connected",
    }),
    [adapterInfo, progress, proof, demo.running, walletStatus],
  );

  const value = useMemo<StoreValue>(
    () => ({
      hydrated,
      market,
      demo,
      chain: chainValue,
      derived,
      actions: {
        forge,
        openNegotiation,
        offer,
        lock,
        fallback,
        commit,
        runFullResolution,
        resumeFinalization,
        mintReceipt,
        retryChain,
        verifyProof: verifyProofAction,
        reset,
      },
    }),
    [hydrated, market, demo, chainValue, derived, forge, openNegotiation, offer, lock, fallback, commit, runFullResolution, resumeFinalization, mintReceipt, retryChain, verifyProofAction, reset],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useMarket(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useMarket must be used inside <MarketProvider>.");
  return ctx;
}
