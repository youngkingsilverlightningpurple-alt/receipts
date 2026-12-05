import { DEMO } from "@/lib/data";

/* ── EvidenceTimeline ────────────────────────────────────────────────
   Truth has a paper trail. Vertical chronology with on-chain
   anchors. Used in the resolution chamber.                             */

export default function EvidenceTimeline({
  entries = DEMO.evidence,
}: {
  entries?: typeof DEMO.evidence;
}) {
  return (
    <div className="relative">
      {/* spine */}
      <span
        className="absolute left-[7px] top-2 bottom-2 w-px"
        style={{
          background:
            "linear-gradient(180deg, rgba(167,139,250,0.5), rgba(124,92,255,0.18) 60%, rgba(239,201,138,0.35))",
        }}
        aria-hidden
      />
      <ol className="space-y-6">
        {entries.map((e, i) => (
          <li key={i} className="relative flex gap-5 pl-0">
            <span className="relative z-10 mt-1 grid h-[15px] w-[15px] shrink-0 place-items-center">
              <span
                className="h-[9px] w-[9px] rounded-full"
                style={{
                  background: i === entries.length - 1 ? "#efc98a" : "#a78bfa",
                  boxShadow:
                    i === entries.length - 1
                      ? "0 0 12px 3px rgba(239,201,138,0.5)"
                      : "0 0 12px 3px rgba(167,139,250,0.45)",
                }}
              />
            </span>
            <div className="min-w-0 pb-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-[10px] tracking-[0.22em] text-white/40">
                  {e.time}
                </span>
                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[9px] tracking-[0.18em] text-white/55">
                  {e.source}
                </span>
              </div>
              <p className="mt-1.5 font-display text-[15px] font-medium tracking-tight text-white/90">
                {e.title}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-white/55">{e.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
