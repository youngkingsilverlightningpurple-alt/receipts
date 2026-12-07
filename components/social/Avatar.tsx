"use client";

/* ── Receipts · Social layer · Avatar system ─────────────────────────
   Identity marks, not initials. Every handle derives a unique
   geometric seal — a mirrored 4×4 grid of quarter-discs, discs and
   dots, rotated as a whole — so the same person always wears the same
   mark, everywhere in the product, on both server and client render
   (pure hash math: no randomness, no time, no hydration drift).

   The palette is the locked OLED tone family; the glass ring and
   depth shadow match the ParticipantBadge from Phase 1.             */

import { memo, useId, type ReactElement } from "react";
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
  xs: { box: "h-6 w-6" },
  sm: { box: "h-7 w-7" },
  md: { box: "h-9 w-9" },
  lg: { box: "h-12 w-12" },
  xl: { box: "h-16 w-16" },
  hero: { box: "h-24 w-24" },
} as const;

export type AvatarSize = keyof typeof SIZES;

/* ── The mark: mirrored quarter-circle identicon ──────────────────────
   One 32-bit hash drives everything: per cell, 2 bits pick the
   primitive (empty · quarter-disc · disc · dot) and 2 more pick its
   orientation; the top 2 bits rotate the whole seal in 90° steps.
   Columns mirror for the symmetry that makes generated marks feel
   designed rather than scattered.                                     */

function cellShape(cell: number, x: number, y: number, s: number): ReactElement | null {
  const value = cell & 3;
  const cx = x + s / 2;
  const cy = y + s / 2;
  if (value === 0) return null;
  /* woven depth: alternate cell opacity gives the seal rhythm */
  const opacity = (Math.floor(x / s) + Math.floor(y / s)) % 2 ? 0.72 : 1;
  const common = { key: `${x}-${y}`, fillOpacity: opacity };
  if (value === 2)
    return <circle {...common} cx={cx} cy={cy} r={s * 0.44} />;
  if (value === 3)
    return <circle {...common} cx={cx} cy={cy} r={s * 0.22} />;
  // value 1 — quarter disc, anchored top-left, rotated in 90° steps
  const rot = ((cell >>> 2) & 3) * 90;
  const d = `M ${x} ${y} L ${x + s} ${y} A ${s} ${s} 0 0 1 ${x} ${y + s} Z`;
  return (
    <path
      {...common}
      d={d}
      transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined}
    />
  );
}

function IdentityMark({ handle }: { handle: string }) {
  const h = hashStr(handle) >>> 0;
  const cells: Array<[number, number, number]> = []; // [value, x, y] for cols 0-1
  for (let i = 0; i < 8; i++) {
    const bits = (h >>> (i * 4)) & 0xf;
    const x = (i % 2) * 16;
    const y = Math.floor(i / 2) * 16;
    cells.push([bits, x, y]);
  }
  const groupRot = ((h >>> 30) & 3) * 90;
  const left = cells
    .map(([v, x, y]) => cellShape(v, x, y, 16))
    .filter(Boolean);
  return (
    <g transform={groupRot ? `rotate(${groupRot} 32 32)` : undefined}>
      <g>{left}</g>
      {/* mirrored columns — the designed symmetry */}
      <g transform="translate(64 0) scale(-1 1)">{left}</g>
    </g>
  );
}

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
  const tone = toneOf(handle);
  const [c1, c2] = TONES[tone];
  const gradientId = useId();
  return (
    <span
      aria-hidden
      className={`${s.box} relative inline-flex shrink-0 select-none overflow-hidden rounded-full ${className}`}
      style={{
        background: `linear-gradient(150deg, ${c1.replace(/0\.\d+\)/, "0.16)")}, rgba(8,7,12,0.9))`,
        boxShadow: glow
          ? `inset 0 0 0 1px rgba(167,139,250,0.55), 0 0 18px 2px rgba(124,92,255,0.4)`
          : "inset 0 0 0 1px rgba(255,255,255,0.16), 0 6px 16px -8px rgba(0,0,0,0.8)",
      }}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c2} />
          </linearGradient>
        </defs>
        <g fill={`url(#${gradientId})`}>
          <IdentityMark handle={handle} />
        </g>
      </svg>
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
        <span key={p.handle + i} className={`inline-flex ${i > 0 ? "-ml-2" : ""}`}>
          <Avatar handle={p.handle} name={p.name} size={size} />
        </span>
      ))}
      {overflow > 0 && (
        <span
          className={`-ml-2 inline-flex items-center justify-center rounded-full font-mono text-[9px] text-white/60 ${SIZES[size].box}`}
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
