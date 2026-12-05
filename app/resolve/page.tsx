"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import GlowButton from "@/components/ui/GlowButton";
import EvidenceTimeline from "@/components/ui/EvidenceTimeline";
import ResolutionStamp from "@/components/ui/ResolutionStamp";
import ParticipantBadge from "@/components/ui/ParticipantBadge";
import { EASE } from "@/lib/motion";
import { DEMO } from "@/lib/data";

/* ── RESOLUTION CHAMBER ──────────────────────────────────────────────
   Truth is not a transaction. Evidence, challenge, quorum — then the
   screen brightens and the verdict lands.                              */

const CHALLENGE_SECONDS = 1 * 3600 + 47 * 60 + 22; // 1:47:22

function fmt(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default function ResolvePage() {
  const [left, setLeft] = useState(CHALLENGE_SECONDS);
  const [verdict, setVerdict] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      {/* brightness veil — the room lights up when truth lands */}
      <AnimatePresence>
        {verdict && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4, ease: EASE }}
            className="brighten pointer-events-none fixed inset-0 z-[5]"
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
        <p className="label-micro">Step 03 — The Resolution · Receipt Nº {DEMO.no}</p>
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
              {DEMO.a.stake} vs {DEMO.b.stake} · locked {DEMO.lockedOdds}%
            </span>
          </div>
          <p className="mt-4 font-display text-[21px] font-medium leading-snug tracking-tight text-white sm:text-[24px]">
            “{DEMO.argument}”
          </p>
          <div className="mt-6 flex items-center gap-8">
            <ParticipantBadge name={DEMO.a.name} handle={DEMO.a.handle} side={DEMO.a.side} />
            <span className="font-mono text-[10px] tracking-[0.3em] text-white/30">VS</span>
            <ParticipantBadge name={DEMO.b.name} handle={DEMO.b.handle} side={DEMO.b.side} align="right" />
          </div>
          <p className="mt-6 text-[13px] leading-relaxed text-white/55">
            {DEMO.resolutionRule}
          </p>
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
          <p className="label-micro">Evidence Timeline</p>
          <div className="mt-6">
            <EvidenceTimeline />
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
              <p
                className="tnum mt-2 font-mono text-[clamp(1.7rem,4.5vw,2.4rem)] font-semibold tracking-tight text-violet-neon"
                style={{ textShadow: "0 0 30px rgba(124,92,255,0.4)" }}
              >
                {fmt(left)}
              </p>
              <p className="mt-1.5 font-mono text-[10px] tracking-[0.2em] text-white/40">
                APPEAL CLOSES · CHALLENGER BOND 0.02 SOL · POSTED BY @DEXSCEPTIC
              </p>
            </div>
            <div className="sm:justify-self-end sm:text-right">
              <p className="label-micro">Arbiter Quorum</p>
              <p className="tnum mt-2 font-display text-[26px] font-semibold text-white">
                5<span className="text-white/35">/7</span>
              </p>
              <p className="mt-1 font-mono text-[10px] tracking-[0.2em] text-white/40">
                BRIER-SCORED · REPUTATION ON THE LINE
              </p>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* ── Verdict ── */}
      <div className="mt-10 flex justify-center">
        <AnimatePresence mode="wait">
          {!verdict ? (
            <motion.div
              key="deliver"
              exit={{ opacity: 0, y: -16, filter: "blur(6px)" }}
              transition={{ duration: 0.45, ease: EASE }}
              className="flex flex-col items-center gap-3"
            >
              <GlowButton onClick={() => setVerdict(true)} variant="primary" size="lg">
                Deliver the verdict
              </GlowButton>
              <p className="font-mono text-[10px] tracking-[0.24em] text-white/35">
                QUORUM REACHED · NO WRONGFUL PAYOUT, EVER
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="truth"
              initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.9, ease: EASE }}
              className="glass-deep edge-glow w-full max-w-xl rounded-[28px] p-8 text-center sm:p-10"
            >
              <p className="label-micro">Final Verdict</p>
              <p className="mt-5 font-display text-[clamp(1.6rem,4.5vw,2.3rem)] font-semibold leading-tight tracking-[-0.01em] text-gold-soft"
                style={{ textShadow: "0 0 40px rgba(239,201,138,0.35)" }}
              >
                Mara was right.
              </p>
              <p className="mt-2 text-[14px] text-white/60">
                NO — Ethereum holds the line.
              </p>
              <div className="mt-7 flex justify-center">
                <ResolutionStamp text="TRUTH, SETTLED" tone="gold" delay={0.5} />
              </div>
              <p className="mt-7 text-[13px] leading-relaxed text-white/55">
                {DEMO.outcome.winner.name} collects{" "}
                <span className="tnum font-mono text-gold-soft/90">
                  {DEMO.outcome.winner.payout}
                </span>
                . {DEMO.outcome.loser.name} paid the truth tax —{" "}
                <span className="text-white/75">respect earned.</span>
              </p>
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 1.1, ease: EASE }}
                className="mt-8"
              >
                <GlowButton href="/receipt" variant="gold" size="lg">
                  Claim the receipt
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
                    <path d="M3 8h9m0 0-3.4-3.4M12 8l-3.4 3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </GlowButton>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
