"use client";

import { motion } from "framer-motion";
import GlowButton from "@/components/ui/GlowButton";
import ReceiptCard, { ReceiptGlyph } from "@/components/ui/ReceiptCard";
import { WALL, JOURNEY } from "@/lib/data";
import { EASE } from "@/lib/motion";
import { LiveFeedSection } from "@/components/social/LiveFeed";

/* ── LANDING ─────────────────────────────────────────────────────────
   The first 10 seconds decide the competition.
   Hero statement → floating receipts → the emotional journey.          */

const floats = [WALL[1], WALL[0], WALL[4]];

export default function Landing() {
  return (
    <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-28 sm:px-8 sm:pt-36">
      {/* ── Hero ── */}
      <section className="relative">
        {/* floating receipt cluster — desktop */}
        <div className="pointer-events-none absolute -right-2 -top-16 hidden w-[340px] lg:block xl:right-2">
          <motion.div
            initial={{ opacity: 0, y: 40, rotate: 4 }}
            animate={{ opacity: 1, y: 0, rotate: 3 }}
            transition={{ duration: 1.1, delay: 0.5, ease: EASE }}
            className="animate-float-slow"
          >
            <div className="opacity-90">
              <ReceiptCard r={floats[0]} href="/wall" />
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 40, rotate: -6 }}
            animate={{ opacity: 1, y: 0, rotate: -5 }}
            transition={{ duration: 1.1, delay: 0.75, ease: EASE }}
            className="animate-float-later -mt-6 ml-10 w-[88%]"
          >
            <div className="opacity-80">
              <ReceiptCard r={floats[1]} href="/receipt" />
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="flex items-center gap-3"
        >
          <span className="flex items-center gap-2 rounded-full bg-white/[0.05] px-3.5 py-1.5 font-mono text-[10px] tracking-[0.3em] text-white/55 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-neon shadow-[0_0_10px_2px_rgba(167,139,250,0.7)]" />
            THE TRUTH ENGINE · LIVE ON SOLANA
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.9, delay: 0.12, ease: EASE }}
          className="mt-7 max-w-[15ch] font-display text-[clamp(2.9rem,8.5vw,6.2rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-white"
        >
          Every argument leaves a{" "}
          <span className="relative inline-block">
            <span className="bg-[linear-gradient(115deg,#f7dcab_10%,#efc98a_45%,#c9baff_90%)] bg-clip-text text-transparent">
              receipt.
            </span>
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.1, delay: 1.1, ease: EASE }}
              className="absolute -bottom-1 left-0 h-[2px] w-full origin-left rounded-full"
              style={{
                background:
                  "linear-gradient(90deg, rgba(239,201,138,0.9), rgba(124,92,255,0.6))",
                boxShadow: "0 0 14px rgba(239,201,138,0.45)",
              }}
            />
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: EASE }}
          className="mt-6 max-w-md text-[16px] leading-relaxed text-white/60 sm:text-[17px]"
        >
          Turn disagreements into markets.
          <br />
          Prove who was right.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
          className="mt-9 flex flex-wrap items-center gap-4"
        >
          <GlowButton href="/create" size="lg">
            Create a Receipt
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
              <path d="M3 8h9m0 0-3.4-3.4M12 8l-3.4 3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </GlowButton>
          <GlowButton href="/wall" variant="ghost" size="lg">
            Explore Resolved Arguments
          </GlowButton>
        </motion.div>

        {/* ── The emotional journey ── */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
          className="mt-14 flex max-w-3xl flex-wrap items-center gap-x-1 gap-y-2.5"
        >
          {JOURNEY.map((s, i) => (
            <span key={s} className="flex items-center">
              <span
                className={`rounded-md px-2.5 py-1 font-mono text-[9.5px] tracking-[0.22em] uppercase ${
                  s === "Truth" || s === "Memory"
                    ? "bg-gold-soft/[0.08] text-gold-soft/80"
                    : "bg-white/[0.045] text-white/45"
                }`}
              >
                {s}
              </span>
              {i < JOURNEY.length - 1 && (
                <span className="px-1 font-mono text-[9px] text-white/25">→</span>
              )}
            </span>
          ))}
        </motion.div>
      </section>

      {/* ── THE LIVE ARGUMENT FEED — the floor is inhabited ── */}
      <LiveFeedSection />

      {/* ── Mobile receipt strip ── */}
      <section className="mt-16 lg:hidden">
        <div className="-mx-5 flex snap-x gap-4 overflow-x-auto overscroll-x-contain px-5 pb-4 [scrollbar-width:none] sm:-mx-8 sm:px-8">
          {floats.map((r) => (
            <div key={r.no} className="w-[260px] shrink-0 snap-start">
              <ReceiptCard r={r} href="/wall" />
            </div>
          ))}
        </div>
      </section>

      {/* ── Quiet value row ── */}
      <section className="mt-20 grid gap-4 sm:grid-cols-3">
        {[
          {
            k: "01",
            t: "Negotiated odds",
            d: "Both sides name their number. Reality locks where two people agree.",
          },
          {
            k: "02",
            t: "Honest resolution",
            d: "Evidence attached. Challengers post bonds. The protocol can refund — never mis-pay.",
          },
          {
            k: "03",
            t: "Permanent proof",
            d: "Every verdict leaves an on-chain artifact. The internet's memory, kept.",
          },
        ].map((v, i) => (
          <motion.div
            key={v.k}
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.75, delay: i * 0.12, ease: EASE }}
            className="glass rounded-3xl p-6"
          >
            <span className="font-mono text-[10px] tracking-[0.3em] text-violet-neon/70">
              {v.k}
            </span>
            <p className="mt-3 font-display text-[16px] font-medium tracking-tight text-white/90">
              {v.t}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/55">{v.d}</p>
          </motion.div>
        ))}
      </section>

      {/* ── Closing line ── */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.9, ease: EASE }}
        className="glass-deep edge-glow relative mt-16 overflow-hidden rounded-[28px] px-6 py-14 text-center sm:px-10"
      >
        <span className="absolute left-1/2 top-6 -translate-x-1/2 text-gold-soft/60">
          <ReceiptGlyph className="h-5 w-5" />
        </span>
        <h2 className="mx-auto mt-6 max-w-[16ch] font-display text-[clamp(1.9rem,5vw,3.2rem)] font-semibold leading-tight tracking-[-0.02em] text-white">
          Your argument.
          <br />
          Now has a verdict.
        </h2>
        <div className="mt-8 flex justify-center">
          <GlowButton href="/create" variant="gold" size="lg">
            Create a Receipt
          </GlowButton>
        </div>
      </motion.section>
    </div>
  );
}
