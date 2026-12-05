import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";

/* ── ResolutionStamp ─────────────────────────────────────────────────
   The official mark of the truth engine. Rotated, double-bordered,
   mono-tracked. Gold = verified truth. Violet = locked.                */

export default function ResolutionStamp({
  text,
  tone = "gold",
  delay = 0,
  className = "",
}: {
  text: string;
  tone?: "gold" | "violet";
  delay?: number;
  className?: string;
}) {
  const c =
    tone === "gold"
      ? {
          border: "rgba(239,201,138,0.75)",
          inner: "rgba(239,201,138,0.35)",
          text: "#f7dcab",
          glow: "0 0 26px 2px rgba(239,201,138,0.28), inset 0 0 18px rgba(239,201,138,0.12)",
        }
      : {
          border: "rgba(167,139,250,0.7)",
          inner: "rgba(167,139,250,0.32)",
          text: "#c9baff",
          glow: "0 0 26px 2px rgba(124,92,255,0.3), inset 0 0 18px rgba(124,92,255,0.14)",
        };

  return (
    <motion.span
      initial={{ opacity: 0, scale: 1.5, rotate: -14, filter: "blur(8px)" }}
      animate={{ opacity: 1, scale: 1, rotate: -7, filter: "blur(0px)" }}
      transition={{ delay, duration: 0.55, ease: EASE }}
      className={`inline-grid select-none place-items-center rounded-[10px] px-4 py-2.5 ${className}`}
      style={{
        border: `1.5px solid ${c.border}`,
        boxShadow: c.glow,
        background: "rgba(5,5,5,0.35)",
        backdropFilter: "blur(6px)",
      }}
      aria-label={text}
    >
      <span
        className="grid place-items-center rounded-[6px] px-3 py-1.5"
        style={{ border: `1px solid ${c.inner}` }}
      >
        <span
          className="font-mono text-[12px] font-semibold tracking-[0.34em]"
          style={{ color: c.text }}
        >
          {text}
        </span>
      </span>
    </motion.span>
  );
}
