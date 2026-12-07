"use client";

import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";

export interface TimelineEntry {
  time: string;
  title: string;
  detail: string;
  source: string;
}

/* ── EvidenceTimeline ────────────────────────────────────────────────
   Truth has a paper trail. Vertical chronology with on-chain
   anchors. Used in the resolution chamber. Entries animate in as
   the engine appends them — the paper trail grows live.               */

export default function EvidenceTimeline({
  entries,
}: {
  entries: TimelineEntry[];
}) {
  return (
    <div className="relative">
      {/* spine */}
      <span
        className="absolute left-[7px] top-2 bottom-2 w-px"
        style={{
          background:
            "linear-gradient(180deg, rgba(167,139,250,0.5), rgba(124,92,255,0.18) 60%, rgba(239,201,138,0.35))",
        }}
        aria-hidden
      />
      <ol className="space-y-6">
        {entries.map((e, i) => (
          <motion.li
            key={`${e.title}-${i}`}
            data-tl-state={i === entries.length - 1 ? "current" : "done"}
            initial={{ opacity: 0, x: -12, filter: "blur(4px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.55, ease: EASE }}
            className="relative flex gap-5 pl-0"
          >
            <span className="relative z-10 mt-1 grid h-[15px] w-[15px] shrink-0 place-items-center">
              <span
                className="tl-node-dot h-[9px] w-[9px] rounded-full"
                style={{
                  background: i === entries.length - 1 ? "#efc98a" : "#a78bfa",
                  boxShadow:
                    i === entries.length - 1
                      ? "0 0 12px 3px rgba(239,201,138,0.5)"
                      : "0 0 12px 3px rgba(167,139,250,0.45)",
                }}
              />
            </span>
            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                  {e.time}
                </span>
                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[9px] tracking-[0.18em] text-white/55">
                  {e.source}
                </span>
              </div>
              <p className="mt-1.5 font-display text-[15px] font-medium tracking-tight text-white/90">
                {e.title}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-white/55">{e.detail}</p>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
