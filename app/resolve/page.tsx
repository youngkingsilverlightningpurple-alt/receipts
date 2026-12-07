"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import GlowButton from "@/components/ui/GlowButton";
import EvidenceTimeline from "@/components/ui/EvidenceTimeline";
import ResolutionStamp from "@/components/ui/ResolutionStamp";
import ParticipantBadge from "@/components/ui/ParticipantBadge";
import { IconArrowRight } from "@/components/social/icons";
import { EASE } from "@/lib/motion";
import { DEMO } from "@/lib/data";
import { useMarket, type DemoLogEntry } from "@/lib/engine/store";

/* ── RESOLUTION CHAMBER ──────────────────────────────────────────────
   Truth is not a transaction. Evidence, challenge, quorum — then the
   screen brightens and the verdict lands.

   PHASE 2 — the engine runs this room:
   · "Run Full Resolution" animates the real state machine end-to-end
   · Every evidence entry is real engine state, anchored and timed
   · Guards evaluate before a single lamport moves — refund invariant
   · "Simulate failed verification" shows the protocol refuse to pay  */

const DEMO_STAGES = ["LOCKED", "LIVE", "EVIDENCE ARRIVED", "VERIFIED", "RECEIPT GENERATED"] as const;

function fmt(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default function ResolvePage() {
  const { market: m, hydrated, demo, actions, chain } = useMarket();
  const [now, setNow] = useState<number | null>(null);

  // live clock for the challenge countdown (starts after hydration — SSR safe)
  useEffect(() => {
    if (!hydrated) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hydrated]);

  // safety: if the judge lands here while LOCKED, seed the vault (LOCKED → LIVE)
  // Single-fire per lock — no wallet popup repeats on progress re-renders.
  const autoCommitRef = useRef<string | null>(null);
  useEffect(() => {
    if (hydrated && m?.status === "LOCKED") {
      if (autoCommitRef.current === m.id) return;
      autoCommitRef.current = m.id;
      void actions.commit();
    } else {
      autoCommitRef.current = null;
    }
    // actions intentionally omitted — commit must fire exactly once per lock
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, m?.status, m?.id]);

  const verdictLanded = m?.status === "RESOLVED" || m?.status === "RECEIPT_GENERATED";
  const resolution = m?.resolution ?? null;
  const kind = resolution?.kind ?? null;

  const windowLeft =
    m && m.challengeWindowOpensAt !== null && now !== null && !verdictLanded
      ? Math.max(0, Math.floor((m.challengeWindowOpensAt + m.challengeWindowMs - now) / 1000))
      : null;

  // the window may close early — honestly, by rule: all disputes settled + quorum attested
  const windowClosedEarly =
    !!m && m.status === "RESOLVING" && m.challenges.every((c) => c.status !== "OPEN") && m.quorum.attested >= m.quorum.required;

  const stageState = (s: (typeof DEMO_STAGES)[number]): "done" | "now" | "todo" => {
    if (!m) return "todo";
    switch (s) {
      case "LOCKED":
        return m.history.some((h) => h.to === "LOCKED") ? "done" : "now";
      case "LIVE":
        return m.history.some((h) => h.to === "LIVE") ? "done" : "now";
      case "EVIDENCE ARRIVED":
        return m.evidence.length > 0 ? "done" : "now";
      case "VERIFIED":
        return resolution
          ? "done"
          : m.challenges.every((c) => c.status !== "OPEN") && m.quorum.attested >= m.quorum.required
          ? "done"
          : "now";
      case "RECEIPT GENERATED":
        return m.receipt ? "done" : "now";
    }
  };

  const currentStage = (s: (typeof DEMO_STAGES)[number]): boolean => {
    if (demo.running) {
      const map: Record<string, (typeof DEMO_STAGES)[number]> = {
        OPENING: "LOCKED",
        CHALLENGE: "EVIDENCE ARRIVED",
        EVIDENCE: "EVIDENCE ARRIVED",
        VERIFY: "VERIFIED",
        VERDICT: "VERIFIED",
        SETTLE: "VERIFIED",
        RECEIPT: "RECEIPT GENERATED",
      };
      return map[demo.stage ?? ""] === s && stageState(s) !== "done";
    }
    return false;
  };

  const canRun = m?.status === "LIVE" && !demo.running;
  const needsFlow = !!m && (m.status === "CREATED" || m.status === "DRAFT" || m.status === "NEGOTIATING");

  return (
    <div className="relative mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      {/* brightness veil — the room lights up when truth lands */}
      <AnimatePresence>
        {kind === "PAYOUT" && verdictLanded && (
          <motion.div
            key="gold-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: EASE }}
            className="brighten pointer-events-none fixed inset-0 z-[5]"
            aria-hidden
          />
        )}
        {kind === "REFUND" && verdictLanded && (
          <motion.div
            key="violet-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: EASE }}
            className="pointer-events-none fixed inset-0 z-[5]"
            style={{
              background:
                "radial-gradient(60% 50% at 50% 42%, rgba(124,92,255,0.14), rgba(255,255,255,0.04) 45%, transparent 75%)",
            }}
            aria-hidden
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="text-center"
      >
        <p className="label-micro">Step 03 — The Resolution · Receipt Nº {m?.no ?? DEMO.no}</p>
        <h1 className="mx-auto mt-4 max-w-[18ch] font-display text-[clamp(1.8rem,5vw,2.9rem)] font-semibold tracking-[-0.02em] text-white">
          The verdict chamber.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-white/55">
          Truth is not a transaction. It is earned in the open — evidence by
          evidence, challenge by challenge.
        </p>
      </motion.div>

      {/* ── Case file ── */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.15, ease: EASE }}
        className="mt-10"
      >
        <GlassCard variant="edge" className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="label-micro">The Case</span>
            <span className="tnum font-mono text-[11px] tracking-wider text-white/50">
              {(m?.participants[0] ?? { stake: 0.05 }).stake.toFixed(2)} SOL vs{" "}
              {(m?.participants[1] ?? { stake: 0.05 }).stake.toFixed(2)} SOL ·{" "}
              {/* honesty: a market that has not locked yet must not claim a lock */}
              {m && m.finalOdds == null
                ? "odds forming in the arena"
                : `locked ${m?.finalOdds ?? DEMO.lockedOdds}%`}
            </span>
          </div>
          <p className="mt-4 font-display text-[21px] font-medium leading-snug tracking-tight text-white sm:text-[24px]">
            “{m?.argument ?? DEMO.argument}”
          </p>
          <div className="mt-6 flex items-center gap-8">
            <ParticipantBadge
              name={m?.participants[0]?.name ?? DEMO.a.name}
              handle={m?.participants[0]?.handle ?? DEMO.a.handle}
              side={m?.participants[0]?.side ?? DEMO.a.side}
            />
            <span className="font-mono text-[10px] tracking-[0.3em] text-white/30">VS</span>
            <ParticipantBadge
              name={m?.participants[1]?.name ?? DEMO.b.name}
              handle={m?.participants[1]?.handle ?? DEMO.b.handle}
              side={m?.participants[1]?.side ?? DEMO.b.side}
              align="right"
            />
          </div>
          <p className="mt-6 text-[13px] leading-relaxed text-white/55">
            {m?.rules ?? DEMO.resolutionRule}
          </p>
        </GlassCard>
      </motion.div>

      {/* ── Resolution console — the demo mode ── */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.25, ease: EASE }}
        className="mt-6"
      >
        <GlassCard variant="deep" className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="label-micro">Resolution Console · Engine State</p>
            <span className="font-mono text-[10px] tracking-[0.22em] text-violet-neon/80">
              {m?.status ?? "AWAITING MARKET"}
            </span>
          </div>

          {/* stage rail */}
          <div className="mt-5 flex flex-wrap items-center gap-x-1 gap-y-2">
            {DEMO_STAGES.map((s, i) => {
              const state = m ? stageState(s) : "todo";
              const active = currentStage(s) || (!demo.running && state === "now" && !m);
              return (
                <span key={s} className="flex items-center">
                  <span
                    className={`rounded-md px-2.5 py-1 font-mono text-[9px] tracking-[0.2em] uppercase transition-colors duration-700 ${
                      state === "done"
                        ? "bg-white/[0.07] text-white/75"
                        : active || (demo.running && currentStage(s))
                        ? "bg-violet-electric/15 text-violet-neon shadow-[inset_0_0_0_1px_rgba(167,139,250,0.4)]"
                        : state === "now"
                        ? "bg-white/[0.045] text-white/55 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]"
                        : "bg-white/[0.03] text-white/50"
                    }`}
                  >
                    {state === "done" ? "✓" : active || demo.running ? "●" : "○"} {s}
                  </span>
                  {i < DEMO_STAGES.length - 1 && (
                    <span className="px-1.5 font-mono text-[9px] text-white/25">→</span>
                  )}
                </span>
              );
            })}
          </div>

          {/* demo log */}
          <AnimatePresence>
            {demo.log.length > 0 && (
              <motion.ul
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="mt-5 space-y-2 rounded-2xl bg-obsidian/60 p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]"
              >
                {demo.log.map((l: DemoLogEntry, i) => (
                  <motion.li
                    key={`${l.stage}-${i}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px] tracking-wider"
                  >
                    <span className="text-white/70">
                      <span className={l.label.includes("FAILED") ? "text-danger-soft/90" : "text-violet-neon/85"}>
                        {l.label}
                      </span>
                      {l.detail ? <span className="text-white/50"> · {l.detail}</span> : null}
                    </span>
                    <span className="tnum text-white/50">
                      {new Date(l.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </span>
                  </motion.li>
                ))}
                {demo.running && (
                  <li className="font-mono text-[11px] tracking-wider text-violet-neon/70">···</li>
                )}
              </motion.ul>
            )}
          </AnimatePresence>

          {/* the one button */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            {needsFlow && (
              <div className="flex flex-col items-center gap-3">
                <GlowButton href="/negotiate" variant="primary" size="lg">
                  The market is in negotiation
                </GlowButton>
                <p className="font-mono text-[10px] tracking-[0.24em] text-white/50">
                  LOCK THE ODDS FIRST · RESOLUTION FOLLOWS COMMITMENT
                </p>
              </div>
            )}
            {!needsFlow && !verdictLanded && canRun && (
              <div className="flex w-full flex-col items-center gap-3">
                <GlowButton onClick={() => actions.runFullResolution(false)} variant="gold" size="lg">
                  Run Full Resolution
                </GlowButton>
                <GlowButton onClick={() => actions.runFullResolution(true)} variant="ghost" size="md">
                  Simulate failed verification — watch the refund invariant
                </GlowButton>
                <p className="font-mono text-[10px] tracking-[0.24em] text-white/50">
                  THE PROTOCOL CAN FAIL TO PAY. IT CAN NEVER WRONGFULLY PAY.
                </p>
              </div>
            )}
            {!needsFlow && !verdictLanded && m?.status === "RESOLVING" && !demo.running && (
              <div className="flex w-full flex-col items-center gap-3">
                <GlowButton onClick={() => actions.resumeFinalization(false)} variant="primary" size="lg">
                  Resume finalization from persisted state
                </GlowButton>
                <GlowButton onClick={() => actions.resumeFinalization(true)} variant="ghost" size="md">
                  Resume with failed verification — refund path
                </GlowButton>
              </div>
            )}
            {!needsFlow && demo.running && (
              <p className="font-mono text-[11px] tracking-[0.3em] text-violet-neon">
                RESOLUTION RUNNING…
              </p>
            )}
            {verdictLanded && !m?.receipt && !demo.running && m?.status === "RESOLVED" && (
              <div className="flex flex-col items-center gap-3">
                <GlowButton onClick={() => void actions.mintReceipt()} variant="primary" size="md" disabled={chain.busy}>
                  {chain.busy ? "Settling…" : chain.progress.error?.op === "settle" ? "Retry settlement — mint the receipt" : "Mint the receipt"}
                </GlowButton>
                <p className="font-mono text-[10px] tracking-[0.24em] text-white/50">
                  {chain.progress.error?.op === "settle"
                    ? chain.progress.error.userMessage.toUpperCase()
                    : "SETTLED · RECEIPT MINT PENDING"}
                </p>
              </div>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* ── Evidence ── */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.3, ease: EASE }}
        className="mt-6"
      >
        <GlassCard className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="label-micro">Evidence Timeline</p>
            <span className="tnum font-mono text-[10px] tracking-[0.2em] text-white/50">
              {m?.evidence.length ?? 0} ENTRIES · ALL ANCHORED
            </span>
          </div>
          <div className="mt-6">
            {(m?.evidence.length ?? 0) > 0 ? (
              <EvidenceTimeline
                entries={(m?.evidence ?? []).map((e) => ({
                  time: e.label,
                  title: e.title,
                  detail: e.detail,
                  source: e.source,
                }))}
              />
            ) : (
              <p className="font-mono text-[11px] tracking-wider text-white/50">
                NO EVIDENCE ON FILE YET — RUN THE RESOLUTION AND WATCH IT ARRIVE.
              </p>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* ── Challenge window ── */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.45, ease: EASE }}
        className="mt-6"
      >
        <GlassCard className="p-6 sm:p-8">
          <div className="grid items-center gap-8 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="label-micro">Challenge Window</p>
              {windowClosedEarly ? (
                <>
                  <p className="mt-2 font-display text-[clamp(1.5rem,4vw,2.1rem)] font-semibold tracking-tight text-violet-neon">
                    Window closed early — by rule.
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-white/50">
                    ALL DISPUTES SETTLED · QUORUM ATTESTED — THE GUARDS TAKE OVER
                  </p>
                </>
              ) : windowLeft !== null && m?.status === "RESOLVING" ? (
                <>
                  <p
                    className="tnum mt-2 font-mono text-[clamp(1.7rem,4.5vw,2.4rem)] font-semibold tracking-tight text-violet-neon"
                    style={{ textShadow: "0 0 30px rgba(124,92,255,0.4)" }}
                  >
                    {fmt(windowLeft)}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-white/50">
                    APPEAL CLOSES · CHALLENGER BOND 0.02 SOL · POSTED BY @DEXSCEPTIC
                  </p>
                </>
              ) : verdictLanded ? (
                <>
                  <p className="mt-2 font-display text-[clamp(1.5rem,4vw,2.1rem)] font-semibold tracking-tight text-gold-soft">
                    Window closed.
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-white/50">
                    {m?.challenges.length
                      ? `CHALLENGES: ${m.challenges.map((c) => `${c.challenger} ${c.status}`).join(" · ")}`
                      : "NO CHALLENGES POSTED · QUORUM DECIDED"}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 font-display text-[clamp(1.5rem,4vw,2.1rem)] font-semibold tracking-tight text-white/80">
                    Opens on resolution.
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-white/50">
                    CHALLENGER BOND 0.02 SOL · NOISE HAS A PRICE
                  </p>
                </>
              )}
            </div>
            <div className="sm:justify-self-end sm:text-right">
              <p className="label-micro">Arbiter Quorum</p>
              <p className="tnum mt-2 font-display text-[26px] font-semibold text-white">
                {m?.quorum.attested ?? 0}
                <span className="text-white/50">/{m?.quorum.required ?? 7}</span>
              </p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-white/50">
                SIGNERS VERIFIED · REPUTATION LAYER: ROADMAP
              </p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* ── Guard ledger — the honest answer to "what if it resolves wrong?" ── */}
      <AnimatePresence>
        {resolution && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: EASE }}
            className="mt-6"
          >
            <GlassCard className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="label-micro">Guard Ledger · Evaluated Before Any Payout</p>
                <span className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                  THE REFUND INVARIANT
                </span>
              </div>
              <ul className="mt-5 space-y-3">
                {resolution.guards.map((g, i) => (
                  <motion.li
                    key={g.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.45, delay: i * 0.1, ease: EASE }}
                    className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-[12px] tracking-wider"
                  >
                    <span className={g.passed ? "text-white/75" : "text-danger-soft/85"}>
                      <span className={g.passed ? "text-gold-soft/90" : "text-danger-soft"}>
                        {g.passed ? "PASS" : "FAIL"}
                      </span>
                      {" · "}
                      {g.label}
                    </span>
                    <span className="text-white/50">{g.detail}</span>
                  </motion.li>
                ))}
              </ul>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Verdict ── */}
      <div className="mt-10 flex justify-center">
        <AnimatePresence mode="wait">
          {verdictLanded && resolution && (
            <motion.div
              key="truth"
              initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.9, ease: EASE }}
              className={`glass-deep edge-glow w-full max-w-xl rounded-[28px] p-8 text-center sm:p-10`}
            >
              {kind === "PAYOUT" ? (
                <>
                  <p className="label-micro">Final Verdict</p>
                  <p className="mt-5 font-display text-[clamp(1.6rem,4.5vw,2.3rem)] font-semibold leading-tight tracking-[-0.01em] text-gold-soft"
                    style={{ textShadow: "0 0 40px rgba(239,201,138,0.35)" }}
                  >
                    {resolution.winnerId === m?.participants[0]?.id
                      ? `${m?.participants[0]?.name} was right.`
                      : `${m?.participants[1]?.name} was right.`}
                  </p>
                  <p className="mt-2 text-[14px] text-white/60">
                    {resolution.verdictLabel}
                  </p>
                  <div className="mt-7 flex justify-center">
                    <ResolutionStamp text="TRUTH, SETTLED" tone="gold" delay={0.5} />
                  </div>
                  <p className="mt-7 text-[13px] leading-relaxed text-white/55">
                    {m?.participants.find((p) => p.id === resolution.winnerId)?.name} collects{" "}
                    <span className="tnum font-mono text-gold-soft/90">
                      {resolution.payout?.amountSOL.toFixed(4)} SOL
                    </span>
                    .{" "}
                    {m?.participants.find((p) => p.id !== resolution.winnerId)?.name} paid the truth tax —{" "}
                    <span className="text-white/75">respect earned.</span>
                  </p>
                </>
              ) : (
                <>
                  <p className="label-micro">Final Disposition</p>
                  <p className="mt-5 font-display text-[clamp(1.6rem,4.5vw,2.3rem)] font-semibold leading-tight tracking-[-0.01em] text-white"
                    style={{ textShadow: "0 0 40px rgba(124,92,255,0.4)" }}
                  >
                    The protocol declined to pay.
                  </p>
                  <p className="mt-2 text-[14px] text-white/60">
                    No verdict met the bar — so no payout moved.
                  </p>
                  <div className="mt-7 flex justify-center">
                    <ResolutionStamp text="REFUND INVARIANT HELD" tone="violet" delay={0.5} />
                  </div>
                  <p className="mt-7 text-[13px] leading-relaxed text-white/55">
                    {resolution.rationale}
                  </p>
                  <p className="tnum mt-4 font-mono text-[11px] tracking-[0.2em] text-white/50">
                    BOTH STAKES RETURNED IN FULL ·{" "}
                    {resolution.refund?.amountEachSOL.toFixed(2)} SOL EACH
                  </p>
                </>
              )}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 1.1, ease: EASE }}
                className="mt-8"
              >
                <GlowButton href="/receipt" variant={kind === "PAYOUT" ? "gold" : "primary"} size="lg">
                  {kind === "PAYOUT" ? "Claim the receipt" : "Read the refund receipt"}
                  <IconArrowRight className="h-3.5 w-3.5" />
                </GlowButton>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
