"use client";

/* ── Receipts · Social layer · Avatar system ─────────────────────────
   Deterministic identity: the same handle always wears the same
   gradient, everywhere in the product. Same glass language as the
   ParticipantBadge from Phase 1 — this is an extension, not a new
   design.                                                             */

import { memo } from "react";
import { hashStr } from "@/lib/social/world";

/* gradient pairs anchored in the OLED palette */
const TONES: Array<[string, string]> = [
  ["rgba(124,92,255,0.55)", "rgba(60,40,150,0.35)"], // violet
  ["rgba(167,139,250,0.5)", "rgba(124,92,255,0.28)"], // lavender
  ["rgba(239,201,138,0.45)", "rgba(180,130,60,0.28)"], // gold
  ["rgba(150,120,255,0.5)", "rgba(90,60,180,0.3)"], // iris
  ["rgba(110,150,255,0.42)", "rgba(60,80,160,0.28)"], // soft blue
  ["rgba(230,140,220,0.4)", "rgba(140,70,140,0.26)"], // soft magenta
  ["rgba(130,200,220,0.38)", "rgba(60,120,150,0.26)"], // soft teal
  ["rgba(240,170,130,0.42)", "rgba(170,100,60,0.26)"], // ember
];

export function toneOf(handle: string): number {
  return hashStr(handle) % TONES.length;
}

export const SIZES = {
  xs: { box: "h-6 w-6", text: "text-[9px]", ring: true },
  sm: { box: "h-7 w-7", text: "text-[10px]", ring: true },
  md: { box: "h-9 w-9", text: "text-[12px]", ring: true },
  lg: { box: "h-12 w-12", text: "text-[16px]", ring: true },
  xl: { box: "h-16 w-16", text: "text-[22px]", ring: false },
  hero: { box: "h-24 w-24", text: "text-[34px]", ring: false },
} as const;

export type AvatarSize = keyof typeof SIZES;

export const Avatar = memo(function Avatar({
  handle,
  name,
  size = "md",
  glow = false,
  className = "",
}: {
  handle: string;
  name?: string;
  size?: AvatarSize;
  glow?: boolean;
  className?: string;
}) {
  const s = SIZES[size];
  const [c1, c2] = TONES[toneOf(handle)];
  const label = (name ?? handle.replace("@", "")).charAt(0).toUpperCase();
  return (
    <span
      aria-hidden
      className={`${s.box} relative grid shrink-0 select-none place-items-center rounded-full font-display font-semibold text-white/90 ${className}`}
      style={{
        background: `linear-gradient(150deg, ${c1}, ${c2})`,
        boxShadow: glow
          ? `inset 0 0 0 1px rgba(167,139,250,0.55), 0 0 18px 2px rgba(124,92,255,0.4)`
          : "inset 0 0 0 1px rgba(255,255,255,0.16), 0 6px 16px -8px rgba(0,0,0,0.8)",
      }}
    >
      {label}
    </span>
  );
});

export function AvatarStack({
  people,
  max = 5,
  size = "xs",
  extra,
}: {
  people: Array<{ handle: string; name?: string }>;
  max?: number;
  size?: AvatarSize;
  extra?: number;
}) {
  const shown = people.slice(0, max);
  const overflow = extra ?? Math.max(0, people.length - max);
  return (
    <span className="flex items-center">
      {shown.map((p, i) => (
        <span key={p.handle + i} className={i > 0 ? "-ml-2" : ""}>
          <Avatar handle={p.handle} name={p.name} size={size} />
        </span>
      ))}
      {overflow > 0 && (
        <span
          className={`-ml-2 grid place-items-center rounded-full font-mono text-[9px] text-white/60 ${SIZES[size].box}`}
          style={{
            background: "rgba(255,255,255,0.06)",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14)",
          }}
        >
          +{overflow}
        </span>
      )}
    </span>
  );
}
