"use client";

/* ── Receipts · Social layer · ActivityToasts ────────────────────────
   Floating notifications from the living floor. Subtle, premium,
   never blocking: the container is pointer-transparent, toasts auto-
   expire, stack capped. Desktop: bottom-right. Mobile: bottom-center
   above the safe area.                                                 */

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useSocial } from "@/lib/social/store";
import { EASE } from "@/lib/motion";
import { IconBolt, IconChart, IconChat, IconClock, IconFlame, IconPlus, IconShieldCheck, IconSpark, IconTrophy, IconUsers } from "./icons";
import type { ActivityKind } from "@/lib/social/types";

const ICONS: Record<ActivityKind, { el: (p: { className?: string }) => React.ReactElement; tint: string; ring: string }> = {
  JOIN: { el: IconUsers, tint: "text-violet-neon", ring: "rgba(124,92,255,0.35)" },
  CHALLENGE: { el: IconFlame, tint: "text-danger-soft", ring: "rgba(255,107,107,0.3)" },
  EVIDENCE: { el: IconShieldCheck, tint: "text-gold-soft", ring: "rgba(239,201,138,0.3)" },
  RESOLVED: { el: IconTrophy, tint: "text-gold-soft", ring: "rgba(239,201,138,0.4)" },
  RECEIPT: { el: IconSpark, tint: "text-gold-soft", ring: "rgba(239,201,138,0.4)" },
  MILESTONE: { el: IconChart, tint: "text-violet-neon", ring: "rgba(124,92,255,0.35)" },
  NEW_ARGUMENT: { el: IconPlus, tint: "text-violet-neon", ring: "rgba(124,92,255,0.35)" },
  ODDS: { el: IconBolt, tint: "text-violet-neon", ring: "rgba(124,92,255,0.35)" },
};

export default function ActivityToasts() {
  const { toasts, dismissToast, now, hydrated } = useSocial();
  if (!hydrated) return null;
  const visible = toasts.slice(0, 3);

  return (
    <div
      className="pointer-events-none fixed bottom-0 left-0 right-0 z-[60] flex flex-col items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-5 sm:left-auto sm:right-5 sm:items-end sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {visible.map((ev) => {
          const ic = ICONS[ev.kind];
          const age = Math.max(0, Math.round((now - ev.at) / 1000));
          return (
            <motion.div
              key={ev.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.94, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 10, scale: 0.96, filter: "blur(4px)", transition: { duration: 0.3 } }}
              transition={{ duration: 0.55, ease: EASE }}
              className="pointer-events-auto w-full max-w-[340px] sm:w-[340px]"
            >
              <div
                className="glass-deep flex items-start gap-3 rounded-2xl px-4 py-3.5"
                style={{ boxShadow: "0 24px 60px -20px rgba(0,0,0,0.95), inset 0 1px 0 rgba(255,255,255,0.08)" }}
              >
                <span
                  className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    boxShadow: `inset 0 0 0 1px ${ic.ring}`,
                  }}
                >
                  <ic.el className={`h-4 w-4 ${ic.tint}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium leading-snug text-white/90">
                    {ev.lead}
                  </span>
                  {ev.marketId ? (
                    <Link
                      href={`/market/${ev.marketId}`}
                      onClick={() => dismissToast(ev.id)}
                      className="mt-0.5 block truncate text-[11.5px] leading-snug text-white/50 transition-colors duration-300 hover:text-violet-neon/90"
                    >
                      {ev.context}
                    </Link>
                  ) : (
                    <span className="mt-0.5 block truncate text-[11.5px] leading-snug text-white/50">{ev.context}</span>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                  <span className="flex items-center gap-1 font-mono text-[9px] tracking-[0.14em] text-white/30">
                    <IconClock className="h-3 w-3" />
                    {age === 0 ? "now" : `${age}s`}
                  </span>
                  <button
                    type="button"
                    onClick={() => dismissToast(ev.id)}
                    className="-m-1.5 rounded-md p-2.5 text-white/30 transition-colors duration-300 hover:text-white/70"
                    aria-label="Dismiss notification"
                  >
                    <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" aria-hidden>
                      <path d="m2.5 2.5 7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                  </button>
                </span>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/* quiet companion: the compact activity ticker used inside market pages */
export function ActivityTicker({ className = "" }: { className?: string }) {
  const { activity } = useSocial();
  const last = activity[0];
  if (!last) return null;
  const ic = ICONS[last.kind];
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={last.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.45, ease: EASE }}
        className={`flex items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-white/45 ${className}`}
      >
        <ic.el className={`h-3.5 w-3.5 ${ic.tint}`} />
        <span className="truncate">{last.lead}</span>
        <IconChat className="h-3 w-3 text-white/25" />
      </motion.div>
    </AnimatePresence>
  );
}
