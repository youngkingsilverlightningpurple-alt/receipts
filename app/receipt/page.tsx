"use client";

import { motion } from "framer-motion";
import ConvergenceBurst from "@/components/ui/ConvergenceBurst";
import ResolutionStamp from "@/components/ui/ResolutionStamp";
import GlowButton from "@/components/ui/GlowButton";
import { EASE } from "@/lib/motion";
import { DEMO } from "@/lib/data";

/* ── THE RECEIPT ─────────────────────────────────────────────────────
   The product. An Apple-grade product card, a luxury certificate,
   a collectible artifact. Losers are honored, never humiliated.       */

const row = (k: string, v: React.ReactNode) => (
  <div className="flex items-baseline justify-between gap-6">
    <span className="font-mono text-[9.5px] tracking-[0.3em] text-white/35">{k}</span>
    <span className="min-w-0 text-right font-mono text-[11.5px] leading-relaxed text-white/75">
      {v}
    </span>
  </div>
);

export default function ReceiptPage() {
  return (
    <div className="relative mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="text-center"
      >
        <p className="label-micro">The Artifact · Screenshot-worthy by design</p>
      </motion.div>

      {/* ── The receipt object ── */}
      <div className="relative mt-10">
        <ConvergenceBurst active tone="gold" className="z-0" />

        {/* stacked sheet behind — depth */}
        <motion.div
          initial={{ opacity: 0, y: 26, rotate: 2.4 }}
          animate={{ opacity: 1, y: 10, rotate: 2.4 }}
          transition={{ duration: 1, delay: 0.55, ease: EASE }}
          className="absolute inset-x-6 top-4 h-[86%] rounded-[22px]"
          style={{
            background: "rgba(255,255,255,0.028)",
            border: "1px solid rgba(255,255,255,0.06)",
            backdropFilter: "blur(10px)",
          }}
          aria-hidden
        />

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.94, rotate: -1.2, filter: "blur(14px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: -0.6, filter: "blur(0px)" }}
          transition={{ duration: 1.1, ease: EASE }}
          className="receipt-cut relative z-10 mx-auto w-full max-w-[440px] rounded-t-[22px]"
          style={{
            background:
              "linear-gradient(168deg, rgba(24,24,30,0.92) 0%, rgba(12,12,15,0.94) 48%, rgba(17,17,22,0.92) 100%)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderBottom: "none",
            backdropFilter: "blur(26px)",
            boxShadow:
              "0 60px 120px -40px rgba(0,0,0,0.95), 0 0 70px -18px rgba(124,92,255,0.22), inset 0 1px 0 rgba(255,255,255,0.08)",
          }}
        >
          <div className="px-7 pb-14 pt-8 sm:px-9">
            {/* header */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35, ease: EASE }}
              className="flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-violet-neon" aria-hidden>
                  <path d="M6 3.5h12v16.2l-2.4-1.8-2.4 1.8-2.4-1.8-2.4 1.8L6 19.7V3.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M9 8h6M9 11.4h6M9 14.8h3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <span className="font-mono text-[11px] tracking-[0.34em] text-white/60">
                  RECEIPT Nº {DEMO.no}
                </span>
              </span>
              <span className="font-mono text-[9px] tracking-[0.26em] text-white/35">
                TRUTH ENGINE · SOLANA
              </span>
            </motion.div>

            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
              className="rule-dashed mt-5 origin-left"
            />

            {/* argument */}
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6, ease: EASE }}
              className="mt-6 font-display text-[20px] font-medium leading-snug tracking-tight text-white sm:text-[22px]"
            >
              “{DEMO.argument}”
            </motion.p>

            {/* metadata rows */}
            <motion.div
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.085, delayChildren: 0.75 } } }}
              className="mt-7 space-y-3.5"
            >
              <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                {row("PARTICIPANTS", <>ALEX · @alexhunt <span className="text-white/35">vs</span> MARA · @marabuilds</>)}
              </motion.div>
              <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                {row("OPEN ODDS", <span>YES 70% <span className="text-white/35">·</span> NO 40%</span>)}
              </motion.div>
              <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                {row("LOCKED AT", <span className="text-violet-neon">55% · NEGOTIATED</span>)}
              </motion.div>
              <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                {row("STAKES", <span>0.05 SOL EACH · COMMITMENT VAULT SEEDED</span>)}
              </motion.div>
              <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                {row("EVIDENCE", <span>3 SNAPSHOTS · COINGECKO · QUORUM 5/7</span>)}
              </motion.div>
              <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                {row("TIMESTAMP", <span className="tnum">{DEMO.outcome.stamp}</span>)}
              </motion.div>
              <motion.div variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}>
                {row("PROOF", <span className="text-violet-neon/90">{DEMO.outcome.tx}</span>)}
              </motion.div>
            </motion.div>

            {/* outcome */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1.5, ease: EASE }}
              className="rule-dashed mt-7 pt-7"
            >
              <p className="font-mono text-[9.5px] tracking-[0.3em] text-white/35">
                FINAL OUTCOME
              </p>
              <p
                className="mt-3 font-display text-[clamp(1.4rem,4.2vw,1.8rem)] font-semibold tracking-tight text-gold-soft"
                style={{ textShadow: "0 0 34px rgba(239,201,138,0.35)" }}
              >
                {DEMO.outcome.verdict}
              </p>

              {/* winner */}
              <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-gold-soft/[0.06] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(239,201,138,0.28)]">
                <div>
                  <p className="font-mono text-[9px] tracking-[0.28em] text-gold-soft/70">WINNER</p>
                  <p className="mt-1 font-display text-[15px] font-medium text-gold-soft">
                    Mara <span className="text-white/40">· @marabuilds</span>
                  </p>
                </div>
                <p className="tnum font-mono text-[13px] text-gold-soft/90">
                  +{DEMO.outcome.winner.payout}
                </p>
              </div>

              {/* loser — honored, never humiliated */}
              <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl bg-white/[0.03] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                <div>
                  <p className="font-mono text-[9px] tracking-[0.28em] text-white/40">PAID THE TRUTH TAX</p>
                  <p className="mt-1 font-display text-[15px] font-medium text-white/75">
                    Alex <span className="text-white/35">· @alexhunt</span>
                  </p>
                </div>
                <p className="font-mono text-[10px] tracking-[0.22em] text-white/55">
                  RESPECT EARNED.
                </p>
              </div>

              {/* stamp */}
              <div className="mt-7 flex items-center justify-between">
                <ResolutionStamp text="VERIFIED" tone="gold" delay={2.0} />
                <span className="font-mono text-[9px] tracking-[0.26em] text-white/30">
                  IMMUTABLE · PERMANENT
                </span>
              </div>

              {/* barcode */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 2.3 }}
                className="mt-7 flex h-10 items-stretch gap-[3px] overflow-hidden"
                aria-hidden
              >
                {[3, 1, 2, 1, 4, 2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 1, 2, 4, 1, 3, 2, 1, 2, 3, 4, 1, 2, 1, 3, 2].map((wd, i) => (
                  <span
                    key={i}
                    className="rounded-[1px]"
                    style={{
                      width: wd,
                      background: `rgba(255,255,255,${0.14 + (i % 5) * 0.09})`,
                    }}
                  />
                ))}
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* ── Share row ── */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 2.55, ease: EASE }}
        className="relative z-10 mt-12 flex flex-col items-center gap-4"
      >
        <div className="flex flex-wrap items-center justify-center gap-4">
          <GlowButton href="/wall" variant="gold" size="lg">
            Add it to the Wall
          </GlowButton>
          <GlowButton href="/create" variant="ghost" size="lg">
            Forge a new argument
          </GlowButton>
        </div>
        <p className="text-center font-mono text-[10px] tracking-[0.28em] text-white/35">
          RECEIPTS ARE PERMANENT. ARGUMENTS ARE NOT.
        </p>
      </motion.div>
    </div>
  );
}
