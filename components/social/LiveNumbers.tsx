"use client";

/* ── Receipts · Social layer · living numbers ────────────────────────
   The probability meter (fluid YES/NO split), the countdown, and the
   rolling number. Every transition reinforces trust: nothing jumps,
   everything glides.                                                   */

import { memo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useMotionIntel } from "@/lib/motion-intel/engine";
import { countdown } from "@/lib/social/world";

/* ── rolling number: digits glide when value changes ───────────────── */

export const RollNumber = memo(function RollNumber({
  value,
  className = "",
  suffix = "%",
}: {
  value: string | number;
  className?: string;
  suffix?: string;
}) {
  const key = String(value);
  return (
    <span className={`inline-flex items-baseline overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={key}
          initial={{ y: 12, opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: -12, opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="tnum inline-block"
        >
          {key}
        </motion.span>
      </AnimatePresence>
      {suffix && <span className="ml-0.5 font-mono text-[0.62em] text-white/50">{suffix}</span>}
    </span>
  );
});

/* ── the probability split ─────────────────────────────────────────── */

export const ProbabilityMeter = memo(function ProbabilityMeter({
  yesProb,
  height = 6,
  showLabels = true,
  negotiating = false,
}: {
  yesProb: number;
  height?: number;
  showLabels?: boolean;
  negotiating?: boolean;
}) {
  const p = Math.min(97, Math.max(3, yesProb));
  return (
    <div>
      {showLabels && (
        <div className="flex items-baseline justify-between">
          <span className="flex items-baseline gap-1.5">
            <span className="font-mono text-[9px] tracking-[0.22em] text-white/50">YES</span>
            <RollNumber value={Math.round(p)} className="font-mono text-[13px] font-medium text-violet-neon" />
          </span>
          <span className="flex items-baseline gap-1.5">
            <RollNumber value={Math.round(100 - p)} className="font-mono text-[13px] font-medium text-white/70" />
            <span className="font-mono text-[9px] tracking-[0.22em] text-white/50">NO</span>
          </span>
        </div>
      )}
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(p)}
        aria-label={`Market odds — YES ${Math.round(p)}%, NO ${Math.round(100 - p)}%`}
        className="relative mt-2 w-full overflow-hidden rounded-full"
        style={{ height, background: "rgba(255,255,255,0.07)" }}
      >
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            background: "linear-gradient(90deg, rgba(124,92,255,0.35), rgba(167,139,250,0.95))",
            boxShadow: "0 0 14px rgba(124,92,255,0.5)",
          }}
          animate={{ width: `${p}%` }}
          transition={{ duration: 1.1, ease: EASE }}
        />
        <motion.div
          className="absolute inset-y-0"
          style={{
            right: 0,
            background: "linear-gradient(90deg, rgba(255,255,255,0.1), rgba(255,255,255,0.16))",
          }}
          animate={{ width: `${100 - p}%` }}
          transition={{ duration: 1.1, ease: EASE }}
        />
        {negotiating && <NegotiationProbe />}
      </div>
    </div>
  );
});

/* The negotiation probe — the meeting point still being fought over.
   Its path is the negotiation state's signature, its pace the room's
   breath; under a stillness preference it simply rests at the midpoint. */
function NegotiationProbe() {
  const { snap } = useMotionIntel();
  if (snap.reducedMotion) {
    return <span aria-hidden className="absolute top-0 bottom-0 left-1/2 w-[2px] rounded-full bg-gold-soft/70" style={{ boxShadow: "0 0 12px 2px rgba(239,201,138,0.45)" }} />;
  }
  return (
    <motion.span
      aria-hidden
      className="absolute top-0 bottom-0 w-[2px] rounded-full bg-gold-soft"
      style={{ boxShadow: "0 0 12px 2px rgba(239,201,138,0.6)" }}
      animate={{ left: ["18%", "74%", "40%", "60%", "18%"] }}
      transition={{
        /* pace follows the room's motion language — intense rooms argue faster */
        duration: Math.max(6, 14 / Math.max(0.45, snap.language.motionScale)),
        repeat: Infinity,
        ease: "easeInOut",
      }}
    />
  );
}

/* ── the countdown chip ────────────────────────────────────────────── */

export const CountdownChip = memo(function CountdownChip({
  endsAt,
  now,
  resolved = false,
}: {
  endsAt: number;
  now: number;
  resolved?: boolean;
}) {
  if (resolved) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-gold-soft/80">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-gold-soft shadow-[0_0_8px_2px_rgba(239,201,138,0.5)]" />
        SETTLED
      </span>
    );
  }
  const left = endsAt - now;
  const urgent = left > 0 && left < 1000 * 60 * 60;
  const soon = !urgent && left > 0 && left < 1000 * 60 * 60 * 6;
  return (
    <span
      className={`tnum inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] ${
        urgent ? "text-danger-soft" : soon ? "text-gold-soft/90" : "text-white/55"
      }`}
    >
      <span
        aria-hidden
        className={`h-1.5 w-1.5 rounded-full ${
          urgent
            ? "bg-danger-soft shadow-[0_0_8px_2px_rgba(255,107,107,0.55)]"
            : soon
              ? "bg-gold-soft shadow-[0_0_8px_2px_rgba(239,201,138,0.45)]"
              : "bg-white/40"
        }`}
      />
      {countdown(left)}
    </span>
  );
});

/* ── activity pulse — the heartbeat of a living market ─────────────── */

export const ActivityPulse = memo(function ActivityPulse({ hot = false }: { hot?: boolean }) {
  const { snap } = useMotionIntel();
  const bars = [0.5, 0.9, 0.6, 1, 0.45];
  return (
    <span className="flex h-3.5 items-end gap-[2.5px]" aria-hidden>
      {bars.map((h, i) => (
        <motion.span
          key={i}
          className={`w-[2.5px] rounded-full ${hot ? "bg-violet-neon" : "bg-white/30"}`}
          style={{ height: `${h * 72}%`, ...(hot ? { boxShadow: "0 0 6px rgba(167,139,250,0.6)" } : {}) }}
          animate={snap.reducedMotion ? undefined : { height: [`${h * 40}%`, "100%", `${h * 45}%`] }}
          transition={{
            duration: hot ? 1.4 + i * 0.22 : 3.2 + i * 0.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.12,
          }}
        />
      ))}
    </span>
  );
});
