"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import GlowButton from "@/components/ui/GlowButton";
import ParticipantBadge from "@/components/ui/ParticipantBadge";
import ProbabilitySlider from "@/components/ui/ProbabilitySlider";
import ConvergenceBurst from "@/components/ui/ConvergenceBurst";
import { EASE } from "@/lib/motion";
import { DEMO } from "@/lib/data";

/* ── NEGOTIATION ARENA ───────────────────────────────────────────────
   THE WOW MOMENT. Two people locking reality. Numbers glide, the
   gap breathes, and when the sides meet — LOCKED.                      */

const AGREEMENT_THRESHOLD = 8;

export default function NegotiatePage() {
  const [a, setA] = useState(DEMO.a.openOdds);
  const [b, setB] = useState(DEMO.b.openOdds);
  const [locked, setLocked] = useState(false);

  const gap = Math.abs(a - b);
  const agree = gap <= AGREEMENT_THRESHOLD;
  const mid = useMemo(() => Math.round((a + b) / 2), [a, b]);

  const lock = () => {
    if (!agree || locked) return;
    setA(mid);
    setB(mid);
    setLocked(true);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="text-center"
      >
        <p className="label-micro">Step 02 — The Negotiation · Receipt Nº {DEMO.no}</p>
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
        <ConvergenceBurst active={locked} tone={agree ? "gold" : "violet"} className="z-20" />

        <GlassCard variant="deep" className={`relative overflow-hidden p-5 transition-shadow duration-1000 sm:p-8 ${agree && !locked ? "animate-pulse-gold" : ""}`}>
          <div
            className={`grid items-center gap-6 lg:grid-cols-[1fr_auto_1fr] lg:gap-8`}
          >
            {/* ── Side A ── */}
            <ArenaSide
              name={DEMO.a.name}
              handle={DEMO.a.handle}
              side={DEMO.a.side}
              claim="Solana flips Ethereum"
              value={a}
              setValue={setA}
              disabled={locked}
              align="left"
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
                      locked ? "text-gold-soft" : agree ? "text-white" : "text-white/85"
                    }`}
                    style={{
                      textShadow: agree
                        ? "0 0 26px rgba(239,201,138,0.4)"
                        : "0 0 26px rgba(124,92,255,0.35)",
                    }}
                  >
                    {locked ? `${mid}%` : `${gap} pts apart`}
                  </span>
                  <span
                    className={`font-mono text-[9px] tracking-[0.26em] uppercase transition-colors duration-700 ${
                      locked
                        ? "text-gold-soft"
                        : agree
                        ? "text-gold-soft/90"
                        : "text-white/40"
                    }`}
                  >
                    {locked ? "Locked" : agree ? "Meet point in range" : "No meet yet"}
                  </span>
                </div>
              </div>
            </div>

            {/* ── Side B ── */}
            <ArenaSide
              name={DEMO.b.name}
              handle={DEMO.b.handle}
              side={DEMO.b.side}
              claim="Ethereum holds the line"
              value={b}
              setValue={setB}
              disabled={locked}
              align="right"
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
                  <p className="font-mono text-[10px] tracking-[0.24em] text-white/35">
                    0.05 SOL EACH · COMMITMENT VAULT
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="locked"
                  initial={{ opacity: 0, scale: 1.45, filter: "blur(14px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  transition={{ duration: 0.75, delay: 0.85, ease: EASE }}
                  className="flex flex-col items-center gap-5 py-2"
                >
                  <span
                    className="font-display text-[clamp(2.6rem,8vw,4.6rem)] font-bold tracking-[0.12em] text-white"
                    style={{ textShadow: "0 0 44px rgba(239,201,138,0.5), 0 0 90px rgba(124,92,255,0.4)" }}
                  >
                    LOCKED
                  </span>
                  <p className="tnum font-mono text-[12px] tracking-[0.3em] text-gold-soft">
                    55% · 0.05 SOL EACH · WITNESSED ON SOLANA
                  </p>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6, delay: 1.5 }}
                    className="text-[13px] text-white/55"
                  >
                    The receipt begins to form…
                  </motion.p>
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 1.8, ease: EASE }}
                  >
                    <GlowButton href="/resolve" variant="gold" size="lg">
                      Take it to the truth
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
                        <path d="M3 8h9m0 0-3.4-3.4M12 8l-3.4 3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </GlowButton>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </GlassCard>
      </motion.div>

      {/* ── Stage hint ── */}
      <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-x-1 gap-y-2">
        {["Created", "Negotiated", "Committed", "Resolving", "Completed"].map((s, i) => {
          const step = locked ? 2 : 1;
          const state = i < step ? "done" : i === step ? "now" : "todo";
          return (
            <span key={s} className="flex items-center">
              <span
                className={`rounded-md px-2.5 py-1 font-mono text-[9px] tracking-[0.22em] uppercase ${
                  state === "done"
                    ? "bg-white/[0.07] text-white/70"
                    : state === "now"
                    ? "bg-violet-electric/15 text-violet-neon shadow-[inset_0_0_0_1px_rgba(167,139,250,0.35)]"
                    : "bg-white/[0.03] text-white/30"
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
}: {
  name: string;
  handle: string;
  side: string;
  claim: string;
  value: number;
  setValue: (v: number) => void;
  disabled: boolean;
  align: "left" | "right";
}) {
  return (
    <motion.div
      animate={disabled ? { opacity: 0.92 } : { opacity: 1 }}
      transition={{ duration: 0.8, ease: EASE }}
      className={`flex flex-col gap-5 ${align === "right" ? "items-start lg:items-end" : "items-start"}`}
    >
      <ParticipantBadge name={name} handle={handle} side={side} size="lg" />
      <p className="font-display text-[17px] font-medium tracking-tight text-white/85 sm:text-[19px]">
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
          <span className="font-mono text-[18px] text-white/45">%</span>
        </div>
        <div className={`mt-4 max-w-[300px] ${align === "right" ? "lg:ml-auto" : ""}`}>
          <ProbabilitySlider value={value} onChange={setValue} disabled={disabled} />
        </div>
      </div>
    </motion.div>
  );
}
