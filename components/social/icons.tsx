/* ── Receipts · Social layer · icon set ──────────────────────────────
   Hand-drawn 1.5px stroke icons in the existing visual language.
   One family, one grid: 24px viewBox, 1.5 stroke, round joins —
   1.3 stays legal ONLY for inner detail paths that must read lighter
   than the outline (flame core, spark arm, wallet latch), 1.4 for the
   torn-receipt brand glyph. No emoji anywhere — glyphs only.          */

import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { className?: string };

const base = (p: P) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  "aria-hidden": true,
  className: p.className ?? "h-4 w-4",
  ...p,
});

export const IconSearch = (p: P) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconBolt = (p: P) => (
  <svg {...base(p)}>
    <path d="M13 2.5 5.5 13.5H11l-1 8 8-11.5h-5.5l.5-7.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const IconUsers = (p: P) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8.5" r="3.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M3.5 19.5c.6-3.1 2.8-5 5.5-5s4.9 1.9 5.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M15.5 5.8a3.2 3.2 0 0 1 0 5.4M17.5 14.9c1.7.7 2.8 2.3 3.2 4.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconClock = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M12 7.5V12l3 2.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconCopy = (p: P) => (
  <svg {...base(p)}>
    <rect x="9" y="9" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.2 4.2L19 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconShieldCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3 5 5.8v5.4c0 4.4 2.9 7.6 7 9.3 4.1-1.7 7-4.9 7-9.3V5.8L12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="m9 11.8 2.2 2.2L15.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconDownload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4v10m0 0 4-4m-4 4-4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.5 17.5v1A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5v-1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconLink = (p: P) => (
  <svg {...base(p)}>
    <path d="M10 14.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.3 1.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M14 9.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.3-1.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconXPost = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 4.5 19 19.5M19 4.5 4.5 19.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconSend = (p: P) => (
  <svg {...base(p)}>
    <path d="M20 4 3.5 10.6l6 2.1 2.1 6L20 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M9.5 12.7 20 4" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const IconChat = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5v-8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M8.5 9h7M8.5 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconShare = (p: P) => (
  <svg {...base(p)}>
    <circle cx="6" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="17.5" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="17.5" cy="18.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="m8.3 10.8 7-4.2M8.3 13.2l7 4.2" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const IconFlame = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5c1 3-3.5 4.7-3.5 9a5.5 5.5 0 0 0 11 0c0-2.2-1-4-2.3-5.5-.4 1-1.2 1.7-1.9 2-.2-2.3-1.4-4.3-3.3-5.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M10.8 18.6a2.6 2.6 0 0 1 2.6-4.4c.9.7 1.3 1.6 1.3 2.6a2.6 2.6 0 0 1-3.9 1.8Z" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

export const IconSpark = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M18.5 15.5c.3 1.9 1.1 2.7 3 3-1.9.3-2.7 1.1-3 3-.3-1.9-1.1-2.7-3-3 1.9-.3 2.7-1.1 3-3Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

export const IconChart = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M4 20h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M7.5 15.5v-4M12 15.5v-8M16.5 15.5v-5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconDoc = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 3.5h8L18.5 8v12.5H6V3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M14 3.5V8h4.5M9 12h6M9 15h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconCamera = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="6.5" width="17" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M8 6.5 9.5 4h5L16 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const IconCrown = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 17.5 3 7l5 3.5L12 5l4 5.5L21 7l-1 10.5H4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const IconTrophy = (p: P) => (
  <svg {...base(p)}>
    <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M7 5.5H4.5V8a3 3 0 0 0 3 3M17 5.5h2.5V8a3 3 0 0 1-3 3M12 14v3.5M8.5 20.5h7M10 17.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconClose = (p: P) => (
  <svg {...base(p)}>
    <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconPin = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 13.5v7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M7.5 4h9l-1.2 5.2 2.2 4.3H6.5l2.2-4.3L7.5 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const IconAnchor = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M12 7.7V20.5M5 12h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M5 12c0 4.5 3 8.5 7 8.5s7-4 7-8.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const IconWallet = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="6" width="17" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M3.5 10h17" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="16.5" cy="14.5" r="1.2" stroke="currentColor" strokeWidth="1.3" />
  </svg>
);

/** Evidence kind → glyph. */
export function EvidenceGlyph({ kind, className }: { kind: string; className?: string }) {
  if (kind === "chart") return <IconChart className={className} />;
  if (kind === "tweet") return <IconXPost className={className} />;
  if (kind === "doc") return <IconDoc className={className} />;
  if (kind === "screenshot") return <IconCamera className={className} />;
  return <IconLink className={className} />;
}

/* ── 16px chrome glyphs — one drawing, everywhere ──────────────────── */

/** The action arrow — "continue the story". Used in every CTA pair. */
export const IconArrowRight = ({ className = "h-3.5 w-3.5", ...rest }: P) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden className={className} {...rest}>
    <path d="M3 8h9m0 0-3.4-3.4M12 8l-3.4 3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Compact close glyph for dense chrome (sheets, toasts). */
export const IconXSmall = ({ className = "h-3.5 w-3.5", ...rest }: P) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden className={className} {...rest}>
    <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* ── The brand glyph — the torn-bottom receipt ────────────────────────
   Canonical drawing: 24px grid, 1.4 stroke, violet→gold by context.    */

export const ReceiptGlyph = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
    <path
      d="M6 3.5h12v16.2l-2.4-1.8-2.4 1.8-2.4-1.8-2.4 1.8L6 19.7V3.5Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M9 8h6M9 11.4h6M9 14.8h3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);
