/* ── StatusIndicator ─────────────────────────────────────────────────
   State colors from the constitution:
   Winning/Resolved → gold clarity · Pending → violet pulse
   Conflict → subtle red warning · Draft → graphite quiet            */

export type StatusKind = "resolved" | "pending" | "challenged" | "draft";

const config: Record<
  StatusKind,
  { label: string; dot: string; text: string; ring: string; pulse?: string }
> = {
  resolved: {
    label: "Resolved",
    dot: "bg-gold-soft shadow-[0_0_10px_2px_rgba(239,201,138,0.55)]",
    text: "text-gold-soft/90",
    ring: "bg-white/[0.04] inset-ring inset-ring-white/10",
  },
  pending: {
    label: "Pending",
    dot: "bg-violet-neon shadow-[0_0_10px_2px_rgba(167,139,250,0.6)]",
    text: "text-violet-neon/90",
    ring: "bg-violet-electric/[0.07] inset-ring inset-ring-violet-neon/25 animate-pulse-violet rounded-full",
  },
  challenged: {
    label: "Challenged",
    dot: "bg-danger-soft shadow-[0_0_10px_2px_rgba(255,107,107,0.45)]",
    text: "text-danger-soft/90",
    ring: "bg-white/[0.04] inset-ring inset-ring-white/10",
  },
  draft: {
    label: "Draft",
    dot: "bg-white/40",
    text: "text-white/50",
    ring: "bg-white/[0.04] inset-ring inset-ring-white/10",
  },
};

export default function StatusIndicator({
  kind,
  label,
  className = "",
}: {
  kind: StatusKind;
  label?: string;
  className?: string;
}) {
  const c = config[kind];
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.22em] uppercase ${c.ring} ${c.text} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {label ?? c.label}
    </span>
  );
}
