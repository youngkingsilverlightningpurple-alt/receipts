"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import ConvergenceBurst from "@/components/ui/ConvergenceBurst";
import ResolutionStamp from "@/components/ui/ResolutionStamp";
import GlowButton from "@/components/ui/GlowButton";
import { EASE } from "@/lib/motion";
import { useMarket } from "@/lib/engine/store";
import { verifyReceipt } from "@/lib/engine/receipt";
import { shortProof } from "@/lib/engine/hash";

/* ── THE RECEIPT ─────────────────────────────────────────────────────
   The product. An Apple-grade product card, a luxury certificate,
   a collectible artifact. Losers are honored, never humiliated.

   Phase 2: this page renders the ENGINE'S receipt object — every
   number on it was computed by the truth engine. "VERIFY PROOF"
   recomputes the content hash live; any tampering breaks it.         */

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function stampFmt(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${d.getUTCFullYear()} · ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

const row = (k: string, v: React.ReactNode) => (
  <div className="flex items-baseline justify-between gap-6">
    <span className="font-mono text-[9.5px] tracking-[0.3em] text-white/35">{k}</span>
    <span className="min-w-0 text-right font-mono text-[11.5px] leading-relaxed text-white/75">
      {v}
    </span>
  </div>
);

const item = (children: React.ReactNode) => (
  <motion.div
    variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}
  >
    {children}
  </motion.div>
);

export default function ReceiptPage() {
  const { market: m, hydrated } = useMarket();
  const [verified, setVerified] = useState<null | boolean>(null);

  const receipt = m?.receipt ?? null;

  if (hydrated && !receipt) {
    // No receipt yet — the engine refuses to render a fake one.
    const cta = m && (m.status === "CREATED" || m.status === "DRAFT" || m.status === "NEGOTIATING" || m.status === "LOCKED")
      ? { href: "/negotiate", label: "Witness the negotiation" }
      : { href: "/resolve", label: "Take it to the resolution" };
    return (
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="glass-deep edge-glow rounded-[28px] p-10 text-center"
        >
          <p className="label-micro">The Artifact</p>
          <p className="mx-auto mt-5 max-w-[24ch] font-display text-[clamp(1.5rem,4vw,2.2rem)] font-semibold tracking-tight text-white">
            The receipt mints when truth settles.
          </p>
          <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-relaxed text-white/55">
            {m
              ? `This market is ${m.status}. The receipt is generated only from a settled resolution — never sooner.`
              : "No market in flight. Forge an argument first."}
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <GlowButton href={cta.href} variant="primary" size="lg">
              {cta.label}
            </GlowButton>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!receipt) {
    return <div className="min-h-[60vh]" />; // brief pre-hydration frame
  }

  const isPayout = receipt.outcome.kind === "PAYOUT";
  const [p0, p1] = receipt.participants;
  const modeLabel = receipt.finalOdds.mode === "FALLBACK_SEEDED" ? "SEEDED BY ENGINE" : "NEGOTIATED";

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
        <ConvergenceBurst active tone={isPayout ? "gold" : "violet"} className="z-0" />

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
            boxShadow: isPayout
              ? "0 60px 120px -40px rgba(0,0,0,0.95), 0 0 70px -18px rgba(124,92,255,0.22), inset 0 1px 0 rgba(255,255,255,0.08)"
              : "0 60px 120px -40px rgba(0,0,0,0.95), 0 0 70px -18px rgba(124,92,255,0.35), inset 0 1px 0 rgba(255,255,255,0.08)",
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
                  RECEIPT Nº {receipt.no}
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
              “{receipt.argument}”
            </motion.p>

            {/* metadata rows */}
            <motion.div
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.085, delayChildren: 0.75 } } }}
              className="mt-7 space-y-3.5"
            >
              {item(row("PARTICIPANTS", <>{p0.name.toUpperCase()} · {p0.handle.toUpperCase()} <span className="text-white/35">vs</span> {p1.name.toUpperCase()} · {p1.handle.toUpperCase()}</>))}
              {item(row("INITIAL BELIEF", <span>YES {receipt.initialOdds.yes}% <span className="text-white/35">·</span> NO {receipt.initialOdds.no}%</span>))}
              {item(row("LOCKED AT", <span className="text-violet-neon">{receipt.finalOdds.yes}% · {modeLabel}</span>))}
              {item(row("STAKES", <span>{p0.stakeSOL.toFixed(2)} SOL EACH · COMMITMENT VAULT SEEDED</span>))}
              {item(row("EVIDENCE", <span>{receipt.evidence.count} SNAPSHOTS · {receipt.evidence.sources.join(" · ").toUpperCase() || "GENERIC SOURCES"}{m ? ` · QUORUM ${m.quorum.attested}/${m.quorum.required}` : ""}</span>))}
              {item(row("TIMESTAMP", <span className="tnum">{stampFmt(receipt.timestamp)}</span>))}
              {item(row("RESOLUTION", <span>{receipt.resolutionMethod.replace(/_/g, " ")}</span>))}
              {item(row("PROOF", <span className="text-violet-neon/90">{shortProof(receipt.proof)}</span>))}
            </motion.div>

            {/* outcome */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1.5, ease: EASE }}
              className="rule-dashed mt-7 pt-7"
            >
              <p className="font-mono text-[9.5px] tracking-[0.3em] text-white/35">
                {isPayout ? "FINAL OUTCOME" : "FINAL DISPOSITION"}
              </p>
              <p
                className={`mt-3 font-display text-[clamp(1.35rem,4.2vw,1.75rem)] font-semibold tracking-tight ${isPayout ? "text-gold-soft" : "text-white"}`}
                style={{
                  textShadow: isPayout
                    ? "0 0 34px rgba(239,201,138,0.35)"
                    : "0 0 34px rgba(124,92,255,0.4)",
                }}
              >
                {isPayout ? receipt.outcome.verdict : "Refunded — no wrongful payout."}
              </p>

              {isPayout && receipt.outcome.winner && receipt.outcome.loser ? (
                <>
                  {/* winner */}
                  <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-gold-soft/[0.06] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(239,201,138,0.28)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.28em] text-gold-soft/70">WINNER</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-gold-soft">
                        {receipt.outcome.winner.name} <span className="text-white/40">· {receipt.outcome.winner.handle}</span>
                      </p>
                    </div>
                    <p className="tnum font-mono text-[13px] text-gold-soft/90">
                      +{receipt.outcome.winner.payout}
                    </p>
                  </div>

                  {/* loser — honored, never humiliated */}
                  <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl bg-white/[0.03] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.28em] text-white/40">PAID THE TRUTH TAX</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-white/75">
                        {receipt.outcome.loser.name} <span className="text-white/35">· {receipt.outcome.loser.handle}</span>
                      </p>
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.22em] text-white/55">
                      RESPECT EARNED.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  {/* refund — the invariant, on the record */}
                  <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-violet-electric/[0.08] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(167,139,250,0.35)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.28em] text-violet-neon/80">SETTLEMENT</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-white/85">
                        None — the protocol declined to pay
                      </p>
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.22em] text-violet-neon/80">
                      INVARIANT HELD
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl bg-white/[0.03] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.28em] text-white/40">BOTH PARTICIPANTS</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-white/75">
                        {p0.name} & {p1.name}
                      </p>
                    </div>
                    <p className="tnum font-mono text-[10px] tracking-[0.22em] text-white/55">
                      {p0.stakeSOL.toFixed(2)} SOL EACH · RETURNED
                    </p>
                  </div>
                </>
              )}

              {/* stamp */}
              <div className="mt-7 flex items-center justify-between">
                {isPayout ? (
                  <ResolutionStamp text="VERIFIED" tone="gold" delay={2.0} />
                ) : (
                  <ResolutionStamp text="REFUNDED" tone="violet" delay={2.0} />
                )}
                <span className="font-mono text-[9px] tracking-[0.26em] text-white/30">
                  IMMUTABLE · PERMANENT
                </span>
              </div>

              {/* verify proof — real integrity check */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setVerified(verifyReceipt(receipt).ok)}
                  className="rounded-full bg-white/[0.05] px-4 py-2 font-mono text-[10px] tracking-[0.24em] text-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-all duration-400 hover:bg-white/[0.09] hover:text-white"
                >
                  {verified === null ? "VERIFY PROOF INTEGRITY" : "RE-VERIFY"}
                </button>
                <span
                  className={`font-mono text-[9.5px] tracking-[0.22em] transition-opacity duration-500 ${
                    verified === null ? "opacity-0" : "opacity-100"
                  } ${verified ? "text-gold-soft/90" : "text-danger-soft"}`}
                >
                  {verified === null
                    ? ""
                    : verified
                    ? "INTEGRITY VERIFIED · HASH MATCHES CONTENT"
                    : "PROOF MISMATCH · RECEIPT TAMPERED"}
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
          <GlowButton href="/wall" variant={isPayout ? "gold" : "primary"} size="lg">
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
