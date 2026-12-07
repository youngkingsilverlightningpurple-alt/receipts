"use client";

/* ── ParticipantBadge ────────────────────────────────────────────────
   Identity chip for an argument participant: the deterministic
   geometric seal (social/Avatar — same mark everywhere), name,
   handle, and side tag. The seal is pure hash math, so server and
   client always render the identical identity — no hydration drift. */

import { Avatar, type AvatarSize } from "@/components/social/Avatar";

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
  const avatarSize: AvatarSize = size;

  return (
    <div className={`flex items-center gap-3 ${align === "right" ? "flex-row-reverse text-right" : ""}`}>
      <Avatar handle={handle} name={name} size={avatarSize} />
      <span className="leading-tight">
        <span className="flex items-center gap-2">
          <span className="font-display text-[14px] font-medium tracking-tight text-white/88">
            {name}
          </span>
          {side && (
            <span
              className={`rounded-md px-1.5 py-0.5 font-mono text-[9px] tracking-[0.22em] ${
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
