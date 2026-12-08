"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import GlowButton from "@/components/ui/GlowButton";
import ParticipantBadge from "@/components/ui/ParticipantBadge";
import ProbabilitySlider from "@/components/ui/ProbabilitySlider";
import ConvergenceBurst from "@/components/ui/ConvergenceBurst";
import { IconArrowRight } from "@/components/social/icons";
import { EASE } from "@/lib/motion";
import { DEMO } from "@/lib/data";
import { useMarket } from "@/lib/engine/store";
import { AGREEMENT_THRESHOLD, MAX_COUNTERS } from "@/lib/engine/negotiation";

/* ── NEGOTIATION ARENA ───────────────────────────────────────────────
   THE WOW MOMENT. Two people locking reality. Numbers glide, the
   gap breathes, and when the sides meet — LOCKED.

   Phase 3: the commit runs through the MARKET ADAPTER. Demo mode
   keeps its exact rhythm and copy; pm-AMM mode surfaces the real
   transaction stages (Creating pool… Funding… Waiting confirmation…
   Confirmed.) in the same mono language, with a typed retry if the
   publication fails — the market never leaves a valid state.         */

export default function NegotiatePage() {
  const { market, hydrated, derived, actions, chain } = useMarket();
  const [dragA, setDragA] = useState<number | null>(null);
  const [dragB, setDragB] = useState<number | null>(null);

  const m = market;
  const locked = !!m && m.status !== "CREATED" && m.status !== "NEGOTIATING" && m.status !== "DRAFT";
  const negotiating = !!m && m.status === "NEGOTIATING";

  // Auto-summon: entering the arena opens the negotiation (CREATED → NEGOTIATING).
  useEffect(() => {
    if (hydrated && m?.status === "CREATED") actions.openNegotiation();
  }, [hydrated, m?.status, actions]);

  // Auto-commit: seconds after LOCK, stakes enter the vault (LOCKED → LIVE).
  // Single-fire per lock: the adapter is idempotent, but the wallet
  // popup must never re-open because a progress update re-rendered.
  const autoCommitRef = useRef<string | null>(null);
  useEffect(() => {
    if (m?.status !== "LOCKED") {
      autoCommitRef.current = null;
      return;
    }
    if (autoCommitRef.current === m.id) return;
    autoCommitRef.current = m.id;
    const id = window.setTimeout(() => void actions.commit(), 1400);
    return () => window.clearTimeout(id);
    // actions intentionally omitted — commit must fire exactly once per lock
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m?.status, m?.id]);

  const pos = derived.positions ?? { a: DEMO.a.openOdds, b: DEMO.b.openOdds };
  const a = dragA ?? pos.a;
  const b = dragB ?? pos.b;
  const gap = Math.abs(a - b);
  const engineGap = Math.abs(pos.a - pos.b);
  const agree = engineGap <= AGREEMENT_THRESHOLD;
  const mid = Math.round((a + b) / 2);
  const lockedOdds = m?.finalOdds ?? m?.negotiation.agreedOdds ?? DEMO.lockedOdds;
  const countersLeft = derived.countersLeft;
  const pA = m?.participants[0];
  const pB = m?.participants[1];
  const bothExhausted =
    !!pA && !!pB && (countersLeft[pA.id] ?? 0) === 0 && (countersLeft[pB.id] ?? 0) === 0;
  const showFallback = negotiating && bothExhausted && !agree;

  const setA = (v: number) => setDragA(v);
  const setB = (v: number) => setDragB(v);
  const release = (side: "a" | "b", value: number) => {
    if (!m || locked || !pA || !pB) return;
    const pid = side === "a" ? pA.id : pB.id;
    actions.offer(pid, value);
    if (side === "a") setDragA(null);
    else setDragB(null);
  };

  const lock = () => {
    if (!agree || locked) return;
    actions.lock();
  };

  const mode = m?.negotiation.mode;
  const closedBy = m?.negotiation.closedBy;

  // ── Chain commit progress (adapter-driven, both modes) ──
  const commitOps = new Set(["lock", "seed", "publish"]);
  const committing =
    !!m && m.status === "LOCKED" && chain.progress.op !== null && commitOps.has(chain.progress.op) && chain.progress.stage !== null;
  const commitFailed =
    !!m && m.status === "LOCKED" && chain.progress.error !== null && commitOps.has(chain.progress.error.op ?? "seed");
  const shortSig = (s: string) => `${s.slice(0, 8)}…${s.slice(-4)}`;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="text-center"
      >
        <p className="label-micro">
          Step 02 — The Negotiation · <span className="whitespace-nowrap">Receipt Nº {m?.no ?? DEMO.no}</span>
        </p>
        <h1 className="mx-auto mt-4 max-w-[20ch] font-display text-[clamp(1.7rem,4.5vw,2.7rem)] font-semibold tracking-[-0.02em] text-white">
          {locked ? (
            <span className="text-gold-soft">Reality has an odds now.</span>
          ) : (
            "Two people. One number between them."
          )}
        </h1>
      </motion.div>

      {/* ── The arena ── */}
      <motion.div
        initial={{ opacity: 0, y: 34, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
        className="relative mt-10"
      >
        <ConvergenceBurst active={locked} tone={agree || locked ? "gold" : "violet"} className="z-20" />

        <GlassCard variant="deep" className={`relative overflow-hidden p-5 transition-shadow duration-700 sm:p-8 ${agree && !locked ? "animate-pulse-gold" : ""}`}>
          <div
            className={`grid items-center gap-6 lg:grid-cols-[1fr_auto_1fr] lg:gap-8`}
          >
            {/* ── Side A ── */}
            <ArenaSide
              name={pA?.name ?? DEMO.a.name}
              handle={pA?.handle ?? DEMO.a.handle}
              side={pA?.side ?? DEMO.a.side}
              claim={pA?.claim ?? "Solana flips Ethereum"}
              value={a}
              setValue={setA}
              disabled={locked}
              align="left"
              countersLeft={pA ? countersLeft[pA.id] : undefined}
              sliderLabel={`Side A probability — ${pA?.name ?? DEMO.a.name}`}
              onRelease={(v) => release("a", v)}
              onKeyRelease={(v) => release("a", v)}
            />

            {/* ── The probability line ── */}
            <div className="order-first flex flex-col items-center justify-center lg:order-none lg:h-[240px]">
              {/* mobile: horizontal line / desktop: vertical line */}
              <div className="relative flex w-full flex-col items-center lg:h-full lg:w-auto">
                <span className="absolute left-4 right-4 top-1/2 h-px w-auto -translate-y-1/2 lg:left-1/2 lg:top-0 lg:h-full lg:w-px lg:translate-x-0 lg:-translate-y-0"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, rgba(167,139,250,0.5), rgba(239,201,138,0.6), rgba(167,139,250,0.5), transparent)",
                  }}
                  aria-hidden
                />
                <div className="relative z-10 flex flex-col items-center gap-1.5 rounded-2xl bg-obsidian/80 px-5 py-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] backdrop-blur-md">
                  <span className="label-micro">The Probability Line</span>
                  <span
                    className={`tnum font-mono text-[26px] font-semibold tracking-tight transition-colors duration-700 sm:text-[30px] ${
                      locked ? "text-gold-soft" : agree ? "text-white" : "text-white/75"
                    }`}
                    style={{
                      textShadow: agree
                        ? "0 0 26px rgba(239,201,138,0.4)"
                        : "0 0 26px rgba(124,92,255,0.35)",
                    }}
                  >
                    {locked ? `${lockedOdds}%` : gap === 1 ? "1 pt apart" : `${gap} pts apart`}
                  </span>
                  <span
                    className={`font-mono text-[9px] tracking-[0.3em] uppercase transition-colors duration-700 ${
                      locked
                        ? "text-gold-soft"
                        : agree
                        ? "text-gold-soft/90"
                        : "text-white/50"
                    }`}
                  >
                    {locked
                      ? mode === "FALLBACK_SEEDED"
                        ? "Seeded by the engine"
                        : "Locked"
                      : agree
                      ? "Meet point in range"
                      : "No meet yet"}
                  </span>
                </div>
              </div>
            </div>

            {/* ── Side B ── */}
            <ArenaSide
              name={pB?.name ?? DEMO.b.name}
              handle={pB?.handle ?? DEMO.b.handle}
              side={pB?.side ?? DEMO.b.side}
              claim={pB?.claim ?? "Ethereum holds the line"}
              value={b}
              setValue={setB}
              disabled={locked}
              align="right"
              countersLeft={pB ? countersLeft[pB.id] : undefined}
              sliderLabel={`Side B probability — ${pB?.name ?? DEMO.b.name}`}
              onRelease={(v) => release("b", v)}
              onKeyRelease={(v) => release("b", v)}
            />
          </div>

          {/* ── Lock action / locked state ── */}
          <div className="mt-8 flex justify-center">
            <AnimatePresence mode="wait">
              {!locked ? (
                <motion.div
                  key="lock"
                  exit={{ opacity: 0, y: -14, filter: "blur(6px)" }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="flex flex-col items-center gap-4"
                >
                  <GlowButton onClick={lock} variant={agree ? "gold" : "ghost"} size="lg" disabled={!agree}>
                    {agree ? "Lock it in" : "Drag until you meet"}
                  </GlowButton>
                  {showFallback && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: EASE }}
                      className="flex flex-col items-center gap-3"
                    >
                      <GlowButton onClick={() => actions.fallback()} variant="primary" size="md">
                        Let the engine seed it — {m?.seededOdds ?? 55}% take-it-or-leave-it
                      </GlowButton>
                      <p className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                        COUNTER OFFERS EXHAUSTED · THE MARKET STILL IS BORN
                      </p>
                    </motion.div>
                  )}
                  <p className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                    0.05 SOL EACH · COMMITMENT VAULT · MAX {MAX_COUNTERS} COUNTER OFFERS EACH
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="locked"
                  initial={{ opacity: 0, scale: 1.45, filter: "blur(14px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  transition={{ duration: 0.7, delay: 0.85, ease: EASE }}
                  className="flex flex-col items-center gap-5 py-2"
                >
                  <span
                    className="font-display text-[clamp(2.6rem,8vw,4.6rem)] font-bold tracking-[0.12em] text-white"
                    style={{ textShadow: "0 0 44px rgba(239,201,138,0.5), 0 0 90px rgba(124,92,255,0.4)" }}
                  >
                    LOCKED
                  </span>
                  <p className="tnum font-mono text-[12px] tracking-[0.3em] text-gold-soft">
                    {chain.isLiveChain
                      ? `${lockedOdds}% · 0.05 SOL EACH · WITNESSED ON SOLANA${m?.chain?.signatures.lock ? ` · TX ${shortSig(m.chain.signatures.lock)}` : ""}`
                      : `${lockedOdds}% · 0.05 SOL EACH · SIMULATED LEDGER · DEMO TRANSACTION`}
                  </p>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6, delay: 1.5 }}
                    className="font-mono text-[11px] tracking-[0.3em] text-white/50"
                  >
                    {committing
                      ? `${chain.progress.label?.toUpperCase() ?? "SEEDING THE COMMITMENT VAULT…"}${chain.progress.detail ? ` · ${chain.progress.detail.toUpperCase()}` : ""}`
                      : commitFailed
                      ? chain.progress.error?.userMessage.toUpperCase() ?? "COMMIT PENDING — RETRY TO CONTINUE"
                      : m?.status === "LOCKED"
                      ? m?.vault
                        ? `VAULT SEEDED · ${m.vault.address.slice(0, 8)}… · PUBLISHING POOL…`
                        : "SEEDING THE COMMITMENT VAULT…"
                      : m?.vault
                      ? `VAULT SEEDED · ${m.vault.address.slice(0, 8)}… · MARKET LIVE`
                      : "THE RECEIPT BEGINS TO FORM…"}
                  </motion.p>
                  {commitFailed && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: EASE }}
                      className="flex flex-col items-center gap-2"
                    >
                      <GlowButton onClick={() => void actions.retryChain()} variant="primary" size="md" disabled={chain.busy}>
                        {chain.busy ? "Working…" : "Retry publication"}
                      </GlowButton>
                      <p className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                        {chain.progress.error?.hint?.toUpperCase() ?? "THE MARKET STAYS LOCKED AND FUNDED — NOTHING WAS CORRUPTED"}
                      </p>
                    </motion.div>
                  )}
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 1.8, ease: EASE }}
                  >
                    <GlowButton href="/resolve" variant="gold" size="lg">
                      Take it to the truth
                      <IconArrowRight className="h-3.5 w-3.5" />
                    </GlowButton>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Offer ledger — the negotiation is real and audit-visible ── */}
          <div className="mt-8 rounded-2xl bg-white/[0.03] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="label-micro">Offer Ledger · {closedBy === "SEEDED_FALLBACK" ? "Closed by engine seed" : closedBy === "MUTUAL_AGREEMENT" ? "Closed by mutual agreement" : "Live"}</p>
              <p className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                MEET TOLERANCE ±{AGREEMENT_THRESHOLD} PTS
              </p>
            </div>
            <ul className="mt-4 space-y-2">
              {(m?.negotiation.offers ?? []).length === 0 && (
                <li className="font-mono text-[11px] tracking-wider text-white/50">
                  {locked && mode === "FALLBACK_SEEDED"
                    ? "NO OFFERS SUBMITTED — ENGINE SEEDED THE CUSTOM ODDS."
                    : "NO OFFERS YET — DRAG TO NAME YOUR NUMBER."}
                </li>
              )}
              {(m?.negotiation.offers ?? []).map((o, i) => {
                const p = m?.participants.find((x) => x.id === o.participantId);
                return (
                  <li key={i} className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px] tracking-wider">
                    <span className="text-white/50">
                      <span className={o.kind === "OPENING" ? "text-violet-neon/80" : "text-white/50"}>
                        {o.kind}
                      </span>
                      {" · "}
                      <span className="text-white/75">{p?.name?.toUpperCase() ?? o.participantId}</span>
                      {" → "}
                      <span className="tnum text-white/88">{o.probability}%</span>
                    </span>
                    <span className="tnum text-white/50">
                      {new Date(o.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                  </li>
                );
              })}
              {locked && (
                <li className="flex flex-wrap items-baseline justify-between gap-2 pt-2 font-mono text-[11px] tracking-wider">
                  <span className="text-gold-soft/90">
                    {closedBy === "SEEDED_FALLBACK" ? "ENGINE SEED" : "BOTH SIDES ACCEPTED"}
                    {" → "}
                    <span className="tnum">{lockedOdds}%</span>
                  </span>
                  <span className="text-white/50">
                    {mode === "FALLBACK_SEEDED" ? "TAKE-IT-OR-LEAVE-IT" : "LOCKED"}
                  </span>
                </li>
              )}
            </ul>
          </div>
        </GlassCard>
      </motion.div>

      {/* ── Stage hint ── */}
      <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-x-1 gap-y-2">
        {["Created", "Negotiated", "Committed", "Resolving", "Completed"].map((s, i) => {
          const step = statusStep(m?.status);
          const state = i < step ? "done" : i === step ? "now" : "todo";
          return (
            <span key={s} className="flex items-center">
              <span
                className={`rounded-md px-2.5 py-1 font-mono text-[9px] tracking-[0.22em] uppercase ${
                  state === "done"
                    ? "bg-white/[0.07] text-white/75"
                    : state === "now"
                    ? "bg-violet-electric/15 text-violet-neon shadow-[inset_0_0_0_1px_rgba(167,139,250,0.35)]"
                    : "bg-white/[0.03] text-white/50"
                }`}
              >
                {state === "done" ? "✓" : state === "now" ? "●" : "○"} {s}
              </span>
              {i < 4 && <span className="px-1.5 font-mono text-[9px] text-white/25">→</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Maps engine status → step index on the 5-node rail. */
function statusStep(status?: string): number {
  switch (status) {
    case "DRAFT":
    case "CREATED":
      return 0;
    case "NEGOTIATING":
      return 1;
    case "LOCKED":
      return 2;
    case "LIVE":
    case "RESOLVING":
      return 3;
    case "RESOLVED":
    case "RECEIPT_GENERATED":
      return 4;
    default:
      return 1;
  }
}

/* ── One side of the arena ── */
function ArenaSide({
  name,
  handle,
  side,
  claim,
  value,
  setValue,
  disabled,
  align,
  countersLeft,
  sliderLabel,
  onRelease,
  onKeyRelease,
}: {
  name: string;
  handle: string;
  side: string;
  claim: string;
  value: number;
  setValue: (v: number) => void;
  disabled: boolean;
  align: "left" | "right";
  countersLeft?: number;
  sliderLabel: string;
  onRelease: (v: number) => void;
  onKeyRelease: (v: number) => void;
}) {
  // Keyboard sessions settle like a drag: the last VALUE-CHANGING keyup
  // schedules ONE offer 550ms later — arrow keys must not burn counter
  // offers, and keys that never moved the number (Space, Enter, Tab…)
  // must never name one either.
  const keyTimer = useRef<number | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  const scheduleKeyRelease = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (
      e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "ArrowUp" &&
      e.key !== "ArrowDown" && e.key !== "Home" && e.key !== "End" &&
      e.key !== "PageUp" && e.key !== "PageDown"
    ) {
      return;
    }
    if (keyTimer.current) window.clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(() => onKeyRelease(valueRef.current), 550);
  };
  const cancelKeyRelease = () => {
    if (keyTimer.current) window.clearTimeout(keyTimer.current);
  };

  return (
    <motion.div
      animate={disabled ? { opacity: 0.92 } : { opacity: 1 }}
      transition={{ duration: 0.8, ease: EASE }}
      className={`flex flex-col gap-5 ${align === "right" ? "items-start lg:items-end" : "items-start"}`}
    >
      <ParticipantBadge name={name} handle={handle} side={side} size="lg" />
      <p className="font-display text-[17px] font-medium tracking-tight text-white/88 sm:text-[19px]">
        “{claim}”
      </p>
      <div className={`w-full ${align === "right" ? "lg:text-right" : ""}`}>
        <div
          className={`flex items-baseline gap-2 ${
            align === "right" ? "lg:justify-end" : ""
          }`}
        >
          <span
            className={`tnum font-mono text-[clamp(3rem,7vw,4.6rem)] font-semibold leading-none tracking-tight transition-colors duration-700 ${
              disabled ? "text-gold-soft" : "text-white"
            }`}
            style={{
              textShadow: disabled
                ? "0 0 34px rgba(239,201,138,0.45)"
                : "0 0 34px rgba(124,92,255,0.4)",
            }}
          >
            {value}
          </span>
          <span className="font-mono text-[18px] text-white/50">%</span>
        </div>
        <div
          className={`mt-4 max-w-[300px] ${align === "right" ? "lg:ml-auto" : ""}`}
          onPointerUp={() => !disabled && onRelease(value)}
          onTouchEnd={() => !disabled && onRelease(value)}
          onKeyUp={scheduleKeyRelease}
          onKeyDown={cancelKeyRelease}
        >
          <ProbabilitySlider value={value} onChange={setValue} disabled={disabled} ariaLabel={sliderLabel} />
        </div>
        {typeof countersLeft === "number" && !disabled && (
          <p
            className={`mt-2 font-mono text-[9px] tracking-[0.22em] ${
              countersLeft === 0 ? "text-danger-soft/80" : "text-white/50"
            } ${align === "right" ? "lg:text-right" : ""}`}
          >
            {countersLeft === 0
              ? "COUNTER OFFERS EXHAUSTED"
              : `COUNTER OFFERS LEFT · ${countersLeft}/${MAX_COUNTERS}`}
          </p>
        )}
      </div>
    </motion.div>
  );
}
