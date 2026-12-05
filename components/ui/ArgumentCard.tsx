import GlassCard from "./GlassCard";
import ParticipantBadge from "./ParticipantBadge";
import StatusIndicator, { type StatusKind } from "./StatusIndicator";

/* ── ArgumentCard ────────────────────────────────────────────────────
   The argument, staged like a challenge — not like a row in a table.  */

export default function ArgumentCard({
  argument,
  category,
  a,
  b,
  status,
  odds,
  className = "",
}: {
  argument: string;
  category: string;
  a: { name: string; handle: string; side: string };
  b: { name: string; handle: string; side: string };
  status?: StatusKind;
  odds?: string;
  className?: string;
}) {
  return (
    <GlassCard variant="edge" className={`p-6 sm:p-8 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="label-micro">{category}</span>
        {status && <StatusIndicator kind={status} />}
      </div>
      <p className="mt-4 font-display text-[22px] font-medium leading-snug tracking-tight text-white sm:text-[26px]">
        <span className="text-violet-neon">“</span>
        {argument}
        <span className="text-violet-neon">”</span>
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6 sm:gap-10">
          <ParticipantBadge name={a.name} handle={a.handle} side={a.side} />
          <span className="font-mono text-[10px] tracking-[0.3em] text-white/30">VS</span>
          <ParticipantBadge name={b.name} handle={b.handle} side={b.side} align="right" />
        </div>
        {odds && (
          <span className="tnum font-mono text-[12px] tracking-wider text-white/55">
            {odds}
          </span>
        )}
      </div>
    </GlassCard>
  );
}
