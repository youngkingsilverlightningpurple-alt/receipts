import Link from "next/link";
import StatusIndicator, { type StatusKind } from "./StatusIndicator";
import type { WallReceipt } from "@/lib/data";

/* ── ReceiptCard ─────────────────────────────────────────────────────
   The compact artifact. A museum piece, not a list row.
   Used on the landing floats and the Receipt Wall.                     */

export function ReceiptGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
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
}

export default function ReceiptCard({
  r,
  href = "/receipt",
  className = "",
}: {
  r: WallReceipt;
  /** null = archived artifact with no detail page — renders honestly
   *  as a museum piece, never as a link that goes nowhere. */
  href?: string | null;
  className?: string;
}) {
  const kind: StatusKind =
    r.status === "resolved" ? "resolved" : r.status === "pending" ? "pending" : "challenged";

  const card = (
    <div
        className={`rounded-2xl p-5 transition-all duration-500 ease-out group-hover:-translate-y-1.5 ${
          r.status === "pending" ? "animate-pulse-violet" : ""
        } ${r.status === "challenged" ? "shadow-[inset_0_0_0_1px_rgba(255,107,107,0.22)]" : ""}`}
        style={{
          background:
            "linear-gradient(160deg, rgba(255,255,255,0.05), rgba(255,255,255,0.014) 55%, rgba(255,255,255,0.03))",
          border: "1px solid rgba(255,255,255,0.085)",
          backdropFilter: "blur(20px)",
          boxShadow: "0 24px 55px -22px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        {/* header row */}
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-mono text-[10px] tracking-[0.24em] text-white/45">
            <ReceiptGlyph className="h-3.5 w-3.5 text-violet-neon/80" />
            Nº {r.no}
          </span>
          <StatusIndicator kind={kind} />
        </div>

        {/* topic */}
        <p className="mt-4 font-display text-[17px] font-medium leading-snug tracking-tight text-white/92">
          {r.topic}
        </p>

        {/* participants */}
        <div className="mt-4 flex items-center gap-2">
          {[r.a, r.b].map((p, i) => (
            <span key={i} className="flex items-center gap-2">
              <span
                className="grid h-6 w-6 place-items-center rounded-full font-display text-[10px] font-semibold text-white/85"
                style={{
                  background: "linear-gradient(150deg, rgba(124,92,255,0.4), rgba(255,255,255,0.08))",
                  boxShadow: "inset 0 0 0 1px rgba(167,139,250,0.35)",
                }}
              >
                {p.name.charAt(0)}
              </span>
              <span className="font-mono text-[10px] text-white/45">{p.handle}</span>
            </span>
          ))}
        </div>

        {/* result / confidence */}
        <div className="rule-dashed mt-4 pt-3.5">
          {r.status === "resolved" ? (
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] tracking-wider text-gold-soft/90">
                {r.winner} was right
              </span>
              <span className="tnum font-mono text-[11px] text-white/45">
                {r.confidence}% conf
              </span>
            </div>
          ) : r.status === "pending" ? (
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] tracking-wider text-violet-neon/90">
                In the arena
              </span>
              <span className="tnum font-mono text-[11px] text-white/45">
                {r.confidence}% locked
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] tracking-wider text-danger-soft/85">
                Challenge window open
              </span>
              <span className="tnum font-mono text-[11px] text-white/45">
                {r.confidence}% locked
              </span>
            </div>
          )}
          {/* confidence hairline */}
          <div className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${r.confidence ?? 0}%`,
                background:
                  r.status === "resolved"
                    ? "linear-gradient(90deg, rgba(239,201,138,0.2), rgba(239,201,138,0.9))"
                    : "linear-gradient(90deg, rgba(124,92,255,0.25), rgba(167,139,250,0.9))",
              }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="font-mono text-[9px] tracking-[0.28em] text-white/30">
              {r.date}
            </span>
            {href ? (
              <span className="font-mono text-[9px] tracking-[0.28em] text-white/30 transition-colors duration-500 group-hover:text-violet-neon/80">
                OPEN →
              </span>
            ) : (
              <span className="font-mono text-[9px] tracking-[0.28em] text-white/30">ARCHIVED</span>
            )}
          </div>
        </div>
      </div>
  );

  if (!href) {
    return <div className={`relative rounded-2xl ${className}`}>{card}</div>;
  }

  return (
    <Link
      href={href}
      className={`group relative block rounded-2xl ${className}`}
      aria-label={`Receipt ${r.no}: ${r.topic}`}
    >
      {card}
    </Link>
  );
}
