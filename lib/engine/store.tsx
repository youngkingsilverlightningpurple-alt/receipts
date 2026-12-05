"use client";

/* ── Receipts · Truth Engine · Store ─────────────────────────────────
   The ONLY bridge between the UI and the pure engine. Pages read
   market state here and dispatch explicit actions. Business logic
   lives in lib/engine/*, never in components.

   Persistence: localStorage survives judge refreshes mid-demo.
   Recovery: a refresh during RESOLVING exposes "Resume finalization"
   on the resolution page — state is never faked to look alive.        */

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
  canAgree,
  meetPoint,
  currentPositions,
  countersRemaining,
  AGREEMENT_THRESHOLD,
} from "./negotiation";
import {
  openResolution,
  submitEvidence,
  postChallenge,
  attestQuorum,
  closeChallenge,
  finalize,
} from "./resolution";
import { generateReceipt } from "./receipt";
import { CANONICAL_SCENARIO, SCENARIOS, matchScenario, scriptFor } from "./scenarios";

const STORAGE_KEY = "receipts.demo.v1";

export interface DemoLogEntry {
  stage: string;
  label: string;
  detail?: string;
  at: number;
}

interface StoreValue {
  hydrated: boolean;
  market: Market | null;
  demo: { running: boolean; stage: string | null; log: DemoLogEntry[] };
  /** Next open slot on the wall (0042 = newest). */
  derived: {
    positions: { a: number; b: number } | null;
    canAgree: boolean;
    meetPoint: number | null;
    countersLeft: Record<string, number>;
  };
  actions: {
    forge: (argument: string) => void;
    forgeScenario: (scenarioId: string) => void;
    openNegotiation: () => void;
    offer: (participantId: string, probability: number) => void;
    lock: () => void;
    fallback: () => void;
    commit: () => void;
    runFullResolution: (simulateFailure?: boolean) => void;
    resumeFinalization: (simulateFailure?: boolean) => void;
    mintReceipt: () => void;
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

function loadStored(): Market | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { market?: Market };
    const m = parsed.market;
    if (m && typeof m.id === "string" && typeof m.status === "string" && Array.isArray(m.history)) {
      return m;
    }
    return null;
  } catch {
    return null;
  }
}

export function MarketProvider({ children }: { children: ReactNode }) {
  const [market, setMarketState] = useState<Market | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [demo, setDemo] = useState<{ running: boolean; stage: string | null; log: DemoLogEntry[] }>({
    running: false,
    stage: null,
    log: [],
  });
  const ref = useRef<Market | null>(null);
  const runningRef = useRef(false);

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
  }, []);

  const apply = useCallback((fn: (m: Market) => Market) => {
    const cur = ref.current;
    if (!cur) return null;
    const next = fn(cur);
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

  /* ── Actions ─────────────────────────────────────────────────────── */

  const forgeScenario = useCallback(
    (scenarioId: string) => {
      const s = SCENARIOS.find((x) => x.id === scenarioId);
      if (!s) return;
      const prev = ref.current;
      const no = prev?.receipt ? "0043" : "0042"; // next open slot on the wall
      apply(() => createMarket(s, { no }));
    },
    [apply],
  );

  const forge = useCallback(
    (argument: string) => {
      const text = argument.trim() || CANONICAL_SCENARIO.argument;
      const s = matchScenario(text);
      const prev = ref.current;
      const no = prev?.receipt ? "0043" : "0042";
      if (s) apply(() => createMarket(s, { no }));
      else apply(() => createCustomMarket(text, { no }));
    },
    [apply],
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
        } catch {
          return m; // cap reached — UI shows the fallback path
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

  const commit = useCallback(() => {
    apply((m) => (m.status === "LOCKED" ? commitToVault(m) : m));
  }, [apply]);

  /* ── THE DEMO MODE — one button, the whole truth ─────────────────── */

  const runFullResolution = useCallback(
    (simulateFailure = false) => {
      const start = ref.current;
      if (!start || start.status !== "LIVE" || runningRef.current) return;
      runningRef.current = true;
      setDemo({ running: true, stage: "OPENING", log: [] });

      const step = (fn: (m: Market) => Market) => apply(fn);

      (async () => {
        // 1 · LIVE → RESOLVING — the evidence window opens
        logStage("OPENING", "RESOLUTION OPENED", "Challenge clock started");
        step((m) => openResolution(m));
        await sleep(1000);

        // 2 · a challenger posts a bond — noise has a price
        logStage("CHALLENGE", "CHALLENGE POSTED", "@DEXSCEPTIC · 0.02 SOL bond");
        step((m) => postChallenge(m, { challenger: "@DEXSCEPTIC", bondSOL: 0.02, claim: "Source snapshot is stale" }));
        await sleep(900);

        // 3 · evidence arrives, anchored, one entry at a time
        logStage("EVIDENCE", "EVIDENCE ARRIVED", "");
        const script = scriptFor(start.scenarioId);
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
          await sleep(850);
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

        // 6 · the receipt mints — immutable, proof-committed
        const done = ref.current;
        logStage(
          "RECEIPT",
          "RECEIPT GENERATED",
          done?.resolution?.kind === "REFUND"
            ? `REFUND SETTLED · ${done?.no}`
            : `SETTLED · ${done?.no}`,
        );
        step((m) => (m.receipt ? m : generateReceipt(m).market));
        await sleep(600);

        setDemo((d) => ({ ...d, running: false, stage: null }));
        runningRef.current = false;
      })();
    },
    [apply, logStage],
  );

  /** Mint the receipt if finalization completed but minting was interrupted. */
  const mintReceipt = useCallback(() => {
    apply((m) => (m.status === "RESOLVED" && !m.receipt ? generateReceipt(m).market : m));
  }, [apply]);

  /** Recovery for a judge who refreshed mid-resolution. */
  const resumeFinalization = useCallback(
    (simulateFailure = false) => {
      if (!ref.current || ref.current.status !== "RESOLVING" || runningRef.current) return;
      runningRef.current = true;
      setDemo({ running: true, stage: "VERDICT", log: [] });

      let x = apply((m) => {
        const closed = m.challenges.every((c) => c.status !== "OPEN") ? m : closeChallenge(m, "DISMISSED");
        return attestQuorum(closed);
      });

      logStage("VERIFY", "RESUMED", "Completing verification from persisted state");
      logStage("VERDICT", simulateFailure ? "GUARD FAILED" : "GUARDS PASSED", simulateFailure ? "Refund invariant enforced" : "Payout authorized");

      x = finalize(x!, { simulateFailure });
      apply(() => x);

      logStage("RECEIPT", "RECEIPT GENERATED", `SETTLED · ${x.no}`);
      apply((mm) => (mm.receipt ? mm : generateReceipt(mm).market));

      setDemo((d) => ({ ...d, running: false, stage: null }));
      runningRef.current = false;
    },
    [apply, logStage],
  );

  const reset = useCallback(() => {
    const fresh = createMarket(CANONICAL_SCENARIO, { no: "0042" });
    ref.current = fresh;
    setMarketState(fresh);
    setDemo({ running: false, stage: null, log: [] });
    persist(fresh);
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

  const value = useMemo<StoreValue>(
    () => ({
      hydrated,
      market,
      demo,
      derived,
      actions: {
        forge,
        forgeScenario,
        openNegotiation,
        offer,
        lock,
        fallback,
        commit,
        runFullResolution,
        resumeFinalization,
        mintReceipt,
        reset,
      },
    }),
    [hydrated, market, demo, derived, forge, forgeScenario, openNegotiation, offer, lock, fallback, commit, runFullResolution, resumeFinalization, mintReceipt, reset],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useMarket(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useMarket must be used inside <MarketProvider>.");
  return ctx;
}

/** Convenience: the active market, throwing if absent (never renders fake state). */
export function useActiveMarket(): Market {
  const { market } = useMarket();
  if (!market) throw new Error("No market in flight.");
  return market;
}
