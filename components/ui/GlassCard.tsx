import type { ReactNode } from "react";

/* ── GlassCard ───────────────────────────────────────────────────────
   Floating glass panel. Variants: flat (quiet), deep (elevated),
   edge (hairline gradient border). Hover lift optional.               */

export default function GlassCard({
  children,
  className = "",
  variant = "flat",
  hover = false,
}: {
  children: ReactNode;
  className?: string;
  variant?: "flat" | "deep" | "edge";
  hover?: boolean;
}) {
  const v =
    variant === "deep" ? "glass-deep" : variant === "edge" ? "glass edge-glow" : "glass";
  return (
    <div
      className={`${v} ${
        hover
          ? "transition-all duration-500 ease-out hover:-translate-y-1 hover:border-white/[0.16] hover:shadow-[0_40px_90px_-30px_rgba(0,0,0,0.95),0_0_40px_-10px_rgba(124,92,255,0.25),inset_0_1px_0_rgba(255,255,255,0.09)]"
          : ""
      } rounded-3xl ${className}`}
    >
      {children}
    </div>
  );
}
