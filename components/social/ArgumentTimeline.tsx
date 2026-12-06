"use client";

/* ── Receipts · Social layer · the cinematic argument timeline ───────
   Birth → Negotiation → Locked → Live → Evidence → Challenge →
   Resolution → Appeal → Receipt. Every node animated, every
   transition emotional. The line draws itself; the current node
   breathes; the receipt node burns gold.                              */

import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useMotionIntel } from "@/lib/motion-intel/engine";
import type { TimelineNode } from "@/lib/social/types";
import { stampOf } from "@/lib/social/world";
import { IconBolt, IconDoc, IconFlame, IconPlus, IconShieldCheck, IconSpark, IconTrophy, IconUsers, IconClock, IconAnchor } from "./icons";

const NODE_ICON: Record<string, (p: { className?: string }) => React.ReactElement> = {
  BIRTH: IconPlus,
  NEGOTIATION: IconUsers,
  LOCKED: IconAnchor,
  LIVE: IconBolt,
  EVIDENCE: IconDoc,
  CHALLENGE: IconFlame,
  RESOLUTION: IconTrophy,
  APPEAL: IconClock,
  RECEIPT: IconSpark,
};

function toneOfNode(n: TimelineNode): { dot: string; text: string; glow: string } {
  if (n.key === "RECEIPT" && n.state === "done")
    return { dot: "bg-gold-soft", text: "text-gold-soft", glow: "rgba(239,201,138,0.55)" };
  if (n.state === "current") return { dot: "bg-violet-neon", text: "text-violet-neon", glow: "rgba(167,139,250,0.55)" };
  if (n.state === "done") return { dot: "bg-white/50", text: "text-white/70", glow: "rgba(255,255,255,0.12)" };
  return { dot: "bg-white/15", text: "text-white/40", glow: "rgba(255,255,255,0.04)" };
}

export default function ArgumentTimeline({ nodes }: { nodes: TimelineNode[] }) {
  const { snap } = useMotionIntel();
  return (
    <div className="relative">
      {/* the spine */}
      <motion.span
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 1.6, ease: EASE }}
        className="absolute bottom-4 left-[15px] top-4 w-px origin-top sm:left-[19px]"
        style={{ background: "linear-gradient(180deg, rgba(167,139,250,0.45), rgba(255,255,255,0.08) 65%, rgba(239,201,138,0.35))" }}
        aria-hidden
      />

      <ol className="space-y-3">
        {nodes.map((n, i) => {
          const tone = toneOfNode(n);
          const Icon = NODE_ICON[n.key] ?? IconDoc;
          const future = n.state === "future";
          return (
            <motion.li
              key={n.key}
              data-tl-state={n.state}
              data-tl-key={n.key}
              initial={{ opacity: 0, x: -18, filter: "blur(4px)" }}
              whileInView={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6, delay: i * 0.06, ease: EASE }}
              className="relative flex gap-4 sm:gap-5"
            >
              {/* node — the current ring pings once the room is awake;
                    stillness preferences get the steady CSS ring instead */}
              <span className="relative z-10 mt-3 grid h-8 w-8 shrink-0 place-items-center sm:h-10 sm:w-10" aria-hidden>
                {n.state === "current" && !snap.reducedMotion && (
                  <motion.span
                    className="tl-node-ring absolute inset-0 rounded-full"
                    style={{ boxShadow: `0 0 0 1px ${tone.glow}` }}
                    animate={{ scale: [1, 1.35], opacity: [0.8, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
                <span
                  className={`tl-node-dot grid h-8 w-8 place-items-center rounded-full transition-all duration-500 sm:h-10 sm:w-10 ${
                    future ? "bg-white/[0.03]" : "bg-white/[0.06]"
                  }`}
                  style={{
                    boxShadow: future
                      ? "inset 0 0 0 1px rgba(255,255,255,0.08)"
                      : `inset 0 0 0 1px ${n.key === "RECEIPT" && n.state === "done" ? "rgba(239,201,138,0.5)" : "rgba(167,139,250,0.3)"}, 0 0 18px -6px ${tone.glow}`,
                  }}
                >
                  <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${tone.text} ${future ? "opacity-60" : ""}`} />
                </span>
              </span>

              {/* card */}
              <div
                className={`min-w-0 flex-1 rounded-2xl px-4 py-3.5 transition-all duration-500 sm:px-5 ${
                  n.state === "current" ? "animate-pulse-violet" : ""
                }`}
                style={{
                  background: future
                    ? "rgba(255,255,255,0.015)"
                    : "linear-gradient(160deg, rgba(255,255,255,0.045), rgba(255,255,255,0.012) 60%)",
                  border: `1px solid ${n.state === "current" ? "rgba(167,139,250,0.3)" : n.key === "RECEIPT" && n.state === "done" ? "rgba(239,201,138,0.25)" : "rgba(255,255,255,0.06)"}`,
                }}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className={`font-mono text-[10px] tracking-[0.28em] uppercase ${tone.text}`}>
                    {n.label}
                  </p>
                  <p className="tnum font-mono text-[9px] tracking-[0.16em] text-white/45">
                    {n.at ? stampOf(n.at) : future ? "PENDING" : ""}
                  </p>
                </div>
                <p className={`mt-1.5 font-display text-[15px] font-medium leading-snug tracking-tight ${future ? "text-white/45" : "text-white/88"}`}>
                  {n.title}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-white/45">{n.detail}</p>
                {n.key === "RECEIPT" && n.state === "done" && (
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-gold-soft/[0.08] px-2.5 py-1 font-mono text-[9px] tracking-[0.24em] text-gold-soft/90">
                    <IconShieldCheck className="h-3 w-3" />
                    ON-CHAIN · PERMANENT
                  </span>
                )}
              </div>
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
