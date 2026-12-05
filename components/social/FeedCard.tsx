"use client";

/* ── Receipts · Social layer · FeedCard ──────────────────────────────
   The living market card. Argument, stakes, crowd, probability,
   countdown, pulse. Every number on it moves because the world moved.
   Same glass language as ReceiptCard — a sibling, not a redesign.     */

import Link from "next/link";
import { memo } from "react";
import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { Avatar, AvatarStack } from "./Avatar";
import { IconChat, IconClock, IconShieldCheck, IconUsers } from "./icons";
import { ActivityPulse, CountdownChip, ProbabilityMeter } from "./LiveNumbers";
import type { FeedMarket } from "@/lib/social/types";
import { fmtSOL, joinsOf, relTime, stampOf } from "@/lib/social/world";

const STATUS = {
  NEGOTIATING: { label: "Negotiating", cls: "text-gold-soft/90", dot: "bg-gold-soft shadow-[0_0_8px_2px_rgba(239,201,138,0.5)]" },
  LIVE: { label: "Live", cls: "text-violet-neon/90", dot: "bg-violet-neon shadow-[0_0_8px_2px_rgba(167,139,250,0.6)]" },
  RESOLVED: { label: "Settled", cls: "text-gold-soft/90", dot: "bg-gold-soft shadow-[0_0_8px_2px_rgba(239,201,138,0.5)]" },
} as const;

function FeedCardInner({ m, now }: { m: FeedMarket; now: number }) {
  const st = STATUS[m.status];
  const hot = now - m.lastActivityAt < 90_000 && m.status !== "RESOLVED";
  const recent = m.crowd[0];
  const settled = m.status === "RESOLVED";

  return (
    <Link
      href={`/market/${m.id}`}
      className="group relative block rounded-3xl focus-visible:outline-none"
      aria-label={`${m.argument} — ${st.label} market`}
    >
      <motion.div
        whileHover={{ y: -3 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="glass edge-glow rounded-3xl p-5 transition-shadow duration-500 group-hover:shadow-[0_36px_80px_-28px_rgba(0,0,0,0.95),0_0_44px_-12px_rgba(124,92,255,0.3),inset_0_1px_0_rgba(255,255,255,0.09)]"
      >
        {/* header */}
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2.5">
            <span className="rounded-md bg-white/[0.05] px-2 py-1 font-mono text-[9px] tracking-[0.24em] text-white/50">
              {m.category.toUpperCase()}
            </span>
            <span className={`flex items-center gap-1.5 font-mono text-[9px] tracking-[0.24em] uppercase ${st.cls}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
              {st.label}
            </span>
          </span>
          <span className="flex items-center gap-2.5">
            {hot && <ActivityPulse hot />}
            {settled && m.resolved && (
              <span className="tnum font-mono text-[9px] tracking-[0.2em] text-gold-soft/70">
                Nº {m.resolved.receiptNo}
              </span>
            )}
          </span>
        </div>

        {/* argument */}
        <p className="mt-3.5 line-clamp-2 font-display text-[16.5px] font-medium leading-snug tracking-tight text-white/92 transition-colors duration-500 group-hover:text-white">
          <span className="text-violet-neon/80">“</span>
          {m.argument}
          <span className="text-violet-neon/80">”</span>
        </p>

        {/* principals */}
        <div className="mt-4 flex items-center gap-2">
          {m.participants.map((p, i) => (
            <span key={p.handle} className={`flex min-w-0 items-center gap-2 ${i === 1 ? "ml-auto flex-row-reverse text-right" : ""}`}>
              <Avatar handle={p.handle} name={p.name} size="sm" />
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-mono text-[10px] text-white/60">{p.handle}</span>
                <span className={`block font-mono text-[9px] tracking-[0.16em] ${p.side === "YES" ? "text-violet-neon/80" : "text-white/40"}`}>
                  {p.side} · {fmtSOL(p.stakeSOL)} SOL
                </span>
              </span>
            </span>
          ))}
        </div>

        {/* probability — the living heart */}
        <div className="mt-4">
          <ProbabilityMeter yesProb={m.yesProb} showLabels={!settled} negotiating={m.status === "NEGOTIATING"} />
          {settled && m.resolved && (
            <p className="mt-2.5 font-mono text-[11px] tracking-wider text-gold-soft/90">
              {m.resolved.verdict} · {m.resolved.confidence}% conf
            </p>
          )}
        </div>

        {/* crowd */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2.5">
            <AvatarStack people={m.crowd.slice(0, 6)} max={5} extra={Math.max(0, joinsOf(m) - 7)} size="xs" />
            <span className="tnum flex items-center gap-1 font-mono text-[10px] text-white/45">
              <IconUsers className="h-3 w-3 text-white/35" />
              {joinsOf(m)}
            </span>
            <span className="tnum flex items-center gap-1 font-mono text-[10px] text-white/45">
              <IconChat className="h-3 w-3 text-white/35" />
              {m.discussion.length}
            </span>
            {m.evidence.length > 0 && (
              <span className="flex items-center gap-1 font-mono text-[10px] text-gold-soft/70">
                <IconShieldCheck className="h-3 w-3" />
                {m.evidence.length}
              </span>
            )}
          </span>
          <span className="flex items-baseline gap-1.5">
            <span className="tnum font-mono text-[12.5px] font-medium text-white/85">{fmtSOL(m.poolSOL)}</span>
            <span className="font-mono text-[9px] tracking-[0.18em] text-white/35">SOL POOL</span>
          </span>
        </div>

        {/* footer — clock + last breath */}
        <div className="rule-dashed mt-3.5 flex items-center justify-between gap-3 pt-3">
          <CountdownChip endsAt={m.endsAt} now={now} resolved={settled} />
          <span className="min-w-0 truncate font-mono text-[9px] tracking-[0.14em] text-white/35">
            {recent
              ? `${recent.handle} joined · ${relTime(recent.joinedAt, now)}`
              : `forged ${stampOf(m.createdAt).slice(0, 6).toLowerCase()}`}
          </span>
        </div>
      </motion.div>
    </Link>
  );
}

export const FeedCard = memo(FeedCardInner);

/* ── the in-flight engine market, bridged read-only into the feed ──── */

export function InFlightCard({ m, href, tag }: { m: { argument: string; status: string; odds: number | null; poolSOL: number; participants: Array<{ name: string; handle: string; side: string; stake: number }> }; href: string; tag: string }) {
  return (
    <Link href={href} className="group relative block rounded-3xl focus-visible:outline-none" aria-label={m.argument}>
      <motion.div
        whileHover={{ y: -3 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="animate-pulse-violet rounded-3xl p-5"
        style={{
          background: "linear-gradient(160deg, rgba(124,92,255,0.14), rgba(255,255,255,0.02) 55%, rgba(255,255,255,0.04))",
          border: "1px solid rgba(167,139,250,0.35)",
          backdropFilter: "blur(20px)",
          boxShadow: "0 24px 55px -22px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.06)",
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2.5">
            <span className="rounded-md bg-violet-electric/20 px-2 py-1 font-mono text-[9px] tracking-[0.24em] text-violet-neon">
              {tag}
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.24em] uppercase text-violet-neon/90">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-neon shadow-[0_0_8px_2px_rgba(167,139,250,0.6)]" />
              YOUR ARGUMENT
            </span>
          </span>
          <ActivityPulse hot />
        </div>
        <p className="mt-3.5 line-clamp-2 font-display text-[16.5px] font-medium leading-snug tracking-tight text-white">
          <span className="text-violet-neon/80">“</span>
          {m.argument}
          <span className="text-violet-neon/80">”</span>
        </p>
        <div className="mt-4 flex items-center gap-2">
          {m.participants.map((p, i) => (
            <span key={p.handle} className={`flex min-w-0 items-center gap-2 ${i === 1 ? "ml-auto flex-row-reverse text-right" : ""}`}>
              <Avatar handle={p.handle} name={p.name} size="sm" />
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-mono text-[10px] text-white/60">{p.handle}</span>
                <span className={`block font-mono text-[9px] tracking-[0.16em] ${p.side === "YES" ? "text-violet-neon/80" : "text-white/40"}`}>
                  {p.side} · {p.stake.toFixed(2)} SOL
                </span>
              </span>
            </span>
          ))}
        </div>
        <div className="rule-dashed mt-4 flex items-center justify-between pt-3">
          <span className="font-mono text-[10px] tracking-[0.18em] text-white/55">
            {m.status === "NEGOTIATING"
              ? "IN THE ARENA — OPEN NOW"
              : m.status === "LOCKED" || m.status === "LIVE"
                ? `${m.odds !== null ? `${Math.round(m.odds)}%` : "—"} LOCKED · IN THE VAULT`
                : m.status === "RESOLVED" || m.status === "RECEIPT_GENERATED"
                  ? "SETTLED — RECEIPT MINTED"
                  : m.status.toUpperCase()}
          </span>
          <span className="font-mono text-[10px] tracking-[0.18em] text-violet-neon/80 transition-colors duration-500 group-hover:text-gold-soft">
            {m.status === "RESOLVED" || m.status === "RECEIPT_GENERATED" ? "VIEW RECEIPT →" : "OPEN →"}
          </span>
        </div>
      </motion.div>
    </Link>
  );
}
