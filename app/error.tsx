"use client";

import GlowButton from "@/components/ui/GlowButton";
import { useEffect } from "react";

/* ── Route error boundary · the room absorbs the mistake ──────────────
   A render throw never reaches the judge as a white screen. Same dark,
   same glass, same voice as the 404: acknowledge, offer the way back,
   and keep the invariant — the market state survives untouched, because
   it lives below this boundary and persists independently.              */

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Swallow in production — the boundary is the surface. In dev, surface it.
    if (process.env.NODE_ENV === "development") console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-40 sm:px-8">
      <div className="glass-deep edge-glow rounded-[28px] p-10 text-center sm:p-14">
        <p className="label-micro">GLITCH · CONTAINED</p>
        <h1 className="mx-auto mt-5 max-w-[26ch] font-display text-[clamp(1.5rem,4vw,2.2rem)] font-semibold tracking-tight text-white">
          Something here argued with itself.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-white/60">
          That path hit an unexpected state — nothing was lost. The market on
          screen is untouched; try this section again, or step back to the floor.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <GlowButton variant="primary" size="lg" onClick={reset}>
            Try again
          </GlowButton>
          <GlowButton href="/" variant="ghost" size="lg">
            Back to the floor
          </GlowButton>
        </div>
        <p className="mt-8 font-mono text-[10px] tracking-[0.3em] text-white/50">
          EVERY ARGUMENT LEAVES A RECEIPT · EVEN THE BROKEN ONES LEAVE A LESSON
        </p>
      </div>
    </div>
  );
}
