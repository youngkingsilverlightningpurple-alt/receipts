/* ── ParticipantBadge ────────────────────────────────────────────────
   Identity chip for an argument participant: initial avatar with
   gradient ring, name, handle, and side tag.                           */

export default function ParticipantBadge({
  name,
  handle,
  side,
  size = "md",
  align = "left",
}: {
  name: string;
  handle: string;
  side?: string;
  size?: "sm" | "md" | "lg";
  align?: "left" | "right";
}) {
  const dims =
    size === "lg" ? "h-12 w-12 text-[17px]" : size === "sm" ? "h-7 w-7 text-[11px]" : "h-9 w-9 text-[13px]";
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className={`flex items-center gap-3 ${align === "right" ? "flex-row-reverse text-right" : ""}`}>
      <span
        className={`${dims} relative grid shrink-0 place-items-center rounded-full font-display font-semibold text-white/90`}
        style={{
          background: "linear-gradient(150deg, rgba(124,92,255,0.35), rgba(255,255,255,0.06))",
          boxShadow:
            "inset 0 0 0 1px rgba(167,139,250,0.4), 0 6px 18px -6px rgba(124,92,255,0.5)",
        }}
      >
        {initial}
      </span>
      <span className="leading-tight">
        <span className="flex items-center gap-2">
          <span className="font-display text-[14px] font-medium tracking-tight text-white/90">
            {name}
          </span>
          {side && (
            <span
              className={`rounded-md px-1.5 py-0.5 font-mono text-[9px] tracking-[0.18em] ${
                side === "YES"
                  ? "bg-violet-electric/15 text-violet-neon"
                  : "bg-white/[0.07] text-white/60"
              }`}
            >
              {side}
            </span>
          )}
        </span>
        <span className="block font-mono text-[10px] tracking-wider text-white/50">
          {handle}
        </span>
      </span>
    </div>
  );
}
