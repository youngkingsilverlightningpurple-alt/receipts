import type { ReactNode } from "react";

/* ── GlassCard ───────────────────────────────────────────────────────
   Floating glass panel. Variants: flat (quiet), deep (elevated),
   edge (hairline gradient border).                                    */

export default function GlassCard({
  children,
  className = "",
  variant = "flat",
}: {
  children: ReactNode;
  className?: string;
  variant?: "flat" | "deep" | "edge";
}) {
  const v =
    variant === "deep" ? "glass-deep" : variant === "edge" ? "glass edge-glow" : "glass";
  return (
    <div className={`${v} rounded-3xl ${className}`}>
      {children}
    </div>
  );
}
