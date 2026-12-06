"use client";

/* ── BreathRoot · the attention layer ─────────────────────────────────
   Light, depth, timing — never flash, never bounce, never shake.

   A fixed, pointer-events-none layer that renders the interface's
   breath (an almost-subconscious global pulse via CSS variables the
   engine maintains) and the attention spotlight: a faint cone of light
   that follows where the eye probably is. Opacity is gated by focus —
   when the hand is busy scrolling, the light steps aside.              */

export default function BreathRoot() {
  return (
    <div className="pointer-events-none fixed inset-0 z-[1]" aria-hidden data-motion-breath>
      {/* attention spotlight — light, not flash. The cone is a fixed
          bitmap moved by transform only: the gradient never re-paints,
          the compositor just slides it toward the probable gaze. */}
      <div
        className="absolute left-0 top-0 will-change-transform"
        style={{
          width: "1120px",
          height: "1120px",
          marginLeft: "-560px",
          marginTop: "-560px",
          transform: "translate3d(var(--attn-x, 50vw), var(--attn-y, 42vh), 0)",
          background: "radial-gradient(circle closest-side, rgba(124,92,255,0.055), transparent 62%)",
          opacity: "calc(var(--attn-focus, 0))",
        }}
      />
      {/* the breath — one global pulse the whole room rides on */}
      <div
        className="absolute inset-0 motion-breath-layer"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 110%, rgba(124,92,255,0.045), transparent 55%)",
          opacity: "calc(var(--atmo-glow, 1) * 0.9)",
        }}
      />
    </div>
  );
}
