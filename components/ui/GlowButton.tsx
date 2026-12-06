"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";

/* ── GlowButton ──────────────────────────────────────────────────────
   Premium CTA. Violet = action. Gold = truth moments. Ghost = quiet.
   Slow shine sweep on hover. No bounce.                                */

type Variant = "primary" | "gold" | "ghost";
type Size = "md" | "lg";

const base =
  "btn-shine group inline-flex items-center justify-center gap-2.5 rounded-full font-sans font-medium tracking-tight transition-all duration-500 ease-out disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "text-white shadow-[0_0_0_1px_rgba(167,139,250,0.35),0_10px_40px_-8px_rgba(124,92,255,0.55)] hover:shadow-[0_0_0_1px_rgba(167,139,250,0.6),0_14px_55px_-6px_rgba(124,92,255,0.75)]",
  gold: "text-obsidian shadow-[0_0_0_1px_rgba(247,220,171,0.5),0_10px_40px_-8px_rgba(239,201,138,0.45)] hover:shadow-[0_0_0_1px_rgba(247,220,171,0.8),0_14px_55px_-6px_rgba(239,201,138,0.65)]",
  ghost:
    "text-white/75 bg-white/[0.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] hover:text-white hover:bg-white/[0.08] hover:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-6 text-[14px]",
  lg: "h-[52px] px-8 text-[15px]",
};

const bg: Record<Variant, string> = {
  primary: "btn-primary-bg hover:brightness-110",
  gold: "btn-gold-bg hover:brightness-105",
  ghost: "bg-transparent",
};

export default function GlowButton({
  children,
  href,
  onClick,
  variant = "primary",
  size = "md",
  disabled,
  className = "",
  type,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const cls = `${base} ${variants[variant]} ${sizes[size]} ${bg[variant]} ${className}`;
  const inner = <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>;

  if (href && !disabled) {
    return (
      // tabIndex={-1}: the lift is decorative — the inner link is the one
      // real tab stop. (framer injects tabindex=0 on tap-targets unless
      // one is provided, which would double-focus every CTA.)
      <motion.span
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.4, ease: EASE }}
        tabIndex={-1}
        className="inline-block"
      >
        <Link href={href} className={cls}>
          {inner}
        </Link>
      </motion.span>
    );
  }

  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.4, ease: EASE }}
      type={type ?? "button"}
      onClick={onClick}
      disabled={disabled}
      className={cls}
    >
      {inner}
    </motion.button>
  );
}
