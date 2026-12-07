"use client";

/* ── MARKET PAGE — the complete product page ─────────────────────────
   Hero, probability, pool, participants, cinematic timeline, evidence,
   discussion, receipts, resolution, related markets. Every section
   built in the existing design language; nothing redesigned.          */

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import GlowButton from "@/components/ui/GlowButton";
import { Avatar, AvatarStack } from "@/components/social/Avatar";
import { FeedGrid } from "@/components/social/LiveFeed";
import { ActivityPulse, CountdownChip, ProbabilityMeter, RollNumber } from "@/components/social/LiveNumbers";
import ArgumentTimeline from "@/components/social/ArgumentTimeline";
import EvidenceBoard from "@/components/social/EvidenceBoard";
import Discussion from "@/components/social/Discussion";
import { BottomSheet, EmptyState } from "@/components/social/Sheet";
import { ActivityTicker } from "@/components/social/ActivityToasts";
import { IconCrown, IconFlame, IconPlus, IconShieldCheck, IconSpark, IconTrophy, IconUsers, IconWallet } from "@/components/social/icons";
import { EASE } from "@/lib/motion";
import { useSocial } from "@/lib/social/store";
import { profileFor } from "@/lib/social/roster";
import { fmtSOL, joinsOf, timelineOf, topSupporterOf } from "@/lib/social/world";

const CATEGORY_LABEL = (c: string) => c.toUpperCase();

export default function MarketPage() {
  const { world, now, hydrated, joinMarket } = useSocial();
  const raw = useParams();
  const marketId = typeof raw.id === "string" ? raw.id : "";
  const [joinOpen, setJoinOpen] = useState(false);

  const m = useMemo(() => (world && marketId ? world.markets.find((x) => x.id === marketId) ?? null : null), [world, marketId]);

  if (!hydrated)
    return (
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36" aria-hidden>
        <div className="h-[300px] animate-pulse rounded-[28px] bg-white/[0.025]" />
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[220px] animate-pulse rounded-3xl bg-white/[0.02]" />
          ))}
        </div>
      </div>
  );

  if (!m) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-32 sm:px-8">
        <EmptyState
          title="This market isn't on the floor."
          body="It may have been forged in a private arena, or the link lost an argument with reality. The live floor is one click away."
          variant="quiet"
          action={
            <GlowButton href="/discover" variant="primary" size="md">
              Back to the floor
            </GlowButton>
          }
        />
      </div>
    );
  }

  const creator = profileFor(m.creatorHandle);
  const top = topSupporterOf(m);
  const settled = m.status === "RESOLVED";
  const negotiating = m.status === "NEGOTIATING";
  const largestPrincipal = m.participants.reduce((a, b) => (b.stakeSOL > a.stakeSOL ? b : a));
  const related = world!.markets.filter((x) => x.id !== m.id && x.category === m.category).slice(0, 3);
  const discussionTotal = m.discussion.reduce((s, t) => s + 1 + t.replies.length, 0);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-8 sm:pt-36">
      {/* ── HERO ── */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASE }}
        className="glass-deep edge-glow relative overflow-hidden rounded-[28px] px-6 py-7 sm:px-10 sm:py-9"
      >
        {/* ambient state glow — violet while live, gold when settled */}
        <span
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background: settled
              ? "radial-gradient(55% 55% at 50% 0%, rgba(239,201,138,0.09), transparent 70%)"
              : "radial-gradient(55% 55% at 50% 0%, rgba(124,92,255,0.12), transparent 70%)",
          }}
        />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-white/[0.06] px-2.5 py-1 font-mono text-[9px] tracking-[0.3em] text-white/50">
                {CATEGORY_LABEL(m.category)}
              </span>
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[9px] tracking-[0.22em] uppercase ${
                  settled
                    ? "bg-gold-soft/[0.08] text-gold-soft/90"
                    : negotiating
                      ? "bg-gold-soft/[0.06] text-gold-soft/80"
                      : "bg-violet-electric/[0.12] text-violet-neon"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${settled ? "bg-gold-soft" : negotiating ? "bg-gold-soft" : "bg-violet-neon"} shadow-[0_0_8px_2px_rgba(167,139,250,0.45)]`} />
                {settled ? "SETTLED" : negotiating ? "NEGOTIATING" : "LIVE"}
              </span>
              {!negotiating && !settled && <ActivityPulse hot />}
            </div>
            <div className="flex items-center gap-3">
              <ActivityTicker />
              {settled && m.resolved && (
                <span className="tnum font-mono text-[10px] tracking-[0.22em] text-gold-soft/80">
                  RECEIPT Nº {m.resolved.receiptNo}
                </span>
              )}
            </div>
          </div>

          <h1 className="mt-5 max-w-3xl font-display text-[clamp(1.6rem,4.6vw,2.6rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-white">
            <span className="text-violet-neon">“</span>
            {m.argument}
            <span className="text-violet-neon">”</span>
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10px] tracking-[0.16em] text-white/50">
            <span>
              FORGED BY{" "}
              <Link href={`/profile/${m.creatorHandle.replace("@", "")}`} className="text-violet-neon/85 transition-colors hover:text-violet-neon">
                {m.creatorHandle}
              </Link>
            </span>
            {creator && (
              <>
                <span className="text-white/25">·</span>
                <span className="flex items-center gap-1.5">
                  <IconShieldCheck className="h-3 w-3 text-gold-soft/80" />
                  REPUTATION {creator.reputation}
                </span>
                {creator.badges.includes("FOUNDER") && (
                  <span className="flex items-center gap-1.5 text-gold-soft/80">
                    <IconCrown className="h-3 w-3" />
                    FOUNDER BADGE
                  </span>
                )}
              </>
            )}
          </div>

          {/* principals */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {m.participants.map((p, i) => {
              const prof = profileFor(p.handle);
              const leading = settled ? m.resolved?.winnerHandle === p.handle : p.side === "YES" ? m.yesProb >= 50 : m.yesProb < 50;
              return (
                <Link
                  key={p.handle}
                  href={`/profile/${p.handle.replace("@", "")}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition-all duration-500 hover:bg-white/[0.06]"
                  style={{
                    background: leading
                      ? "linear-gradient(160deg, rgba(239,201,138,0.07), rgba(255,255,255,0.02))"
                      : "rgba(255,255,255,0.03)",
                    boxShadow: leading
                      ? "inset 0 0 0 1px rgba(239,201,138,0.35)"
                      : "inset 0 0 0 1px rgba(255,255,255,0.08)",
                  }}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar handle={p.handle} name={p.name} size="lg" glow={leading} />
                    <span className="min-w-0 leading-tight">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-display text-[15px] font-medium text-white/88">{p.name}</span>
                        {leading && !settled && (
                          <span className="flex items-center gap-1 rounded-md bg-gold-soft/10 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.22em] text-gold-soft/90">
                            <IconFlame className="h-2.5 w-2.5" />
                            LEADING
                          </span>
                        )}
                        {settled && m.resolved?.winnerHandle === p.handle && (
                          <span className="flex items-center gap-1 rounded-md bg-gold-soft/15 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.22em] text-gold-soft">
                            <IconTrophy className="h-2.5 w-2.5" />
                            WAS RIGHT
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[10px] text-white/50">
                        {p.handle}
                        {prof ? ` · REP ${prof.reputation}` : ""}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right leading-tight">
                    <span className={`block rounded-md px-2 py-0.5 font-mono text-[9px] tracking-[0.22em] ${p.side === "YES" ? "bg-violet-electric/15 text-violet-neon" : "bg-white/[0.07] text-white/50"}`}>
                      {p.side}
                    </span>
                    <span className="tnum mt-1 block font-mono text-[11px] text-white/75">{fmtSOL(p.stakeSOL)} SOL</span>
                  </span>
                </Link>
              );
            })}
          </div>

          {/* the living probability */}
          <div className="mt-7 rounded-2xl px-5 py-5 sm:px-6" style={{ background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="label-micro">{settled ? "FINAL PROBABILITY" : negotiating ? "ODDS FORMING" : "LIVE PROBABILITY"}</p>
                <p className="mt-1.5 font-display text-[clamp(2.2rem,6vw,3.4rem)] font-semibold leading-none tracking-tight text-white">
                  <RollNumber value={Math.round(m.yesProb)} className="text-white" />
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-7 gap-y-3 pb-1.5">
                <div>
                  <p className="label-micro">POOL</p>
                  <p className="tnum mt-1.5 font-display text-[19px] font-semibold text-white">
                    {fmtSOL(m.poolSOL)} <span className="font-mono text-[10px] font-normal text-white/50">SOL</span>
                  </p>
                </div>
                <div>
                  <p className="label-micro">PARTICIPANTS</p>
                  <p className="tnum mt-1.5 flex items-center gap-2 font-display text-[19px] font-semibold text-white">
                    {joinsOf(m)}
                    <span className="ml-1"><AvatarStack people={m.crowd.slice(0, 4)} max={4} size="xs" /></span>
                  </p>
                </div>
                <div>
                  <p className="label-micro">{settled ? "SETTLED" : "ENDS IN"}</p>
                  <p className="mt-2"><CountdownChip endsAt={m.endsAt} now={now} resolved={settled} /></p>
                </div>
              </div>
            </div>
            <div className="mt-4">
              <ProbabilityMeter yesProb={m.yesProb} height={8} showLabels={!settled} negotiating={negotiating} />
            </div>
          </div>

          {/* social proof strip */}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 font-mono text-[10px] tracking-[0.16em] text-white/50">
            {top && (
              <span className="flex items-center gap-2">
                <IconSpark className="h-3.5 w-3.5 text-gold-soft/80" />
                TOP SUPPORTER {top.handle} · {fmtSOL(top.stakeSOL)} SOL
              </span>
            )}
            <span className="flex items-center gap-2">
              <IconWallet className="h-3.5 w-3.5 text-white/35" />
              LARGEST STAKE {fmtSOL(largestPrincipal.stakeSOL)} SOL
            </span>
            <span className="flex items-center gap-2">
              <IconUsers className="h-3.5 w-3.5 text-white/35" />
              {discussionTotal} COMMENTS
            </span>
            {m.evidence.length > 0 && (
              <span className="flex items-center gap-2 text-gold-soft/75">
                <IconShieldCheck className="h-3.5 w-3.5" />
                {m.evidence.filter((e) => e.verified).length}/{m.evidence.length} EVIDENCE VERIFIED
              </span>
            )}
            {settled && m.resolved && (
              <span className="flex items-center gap-2 text-gold-soft/80">
                <IconTrophy className="h-3.5 w-3.5" />
                RESOLUTION CONFIDENCE {m.resolved.confidence}%
              </span>
            )}
          </div>

          {/* actions */}
          {!settled && (
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <GlowButton
                onClick={() => setJoinOpen(true)}
                variant={negotiating ? "gold" : "primary"}
                size="md"
              >
                <IconPlus className="h-4 w-4" />
                {negotiating ? "Join the negotiation" : "Enter the pool"}
              </GlowButton>
              <span className="font-mono text-[9px] tracking-[0.22em] text-white/50">
                COMMITMENT VAULT · STAKES LOCK ON ENTRY
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── RESOLUTION — when truth landed ── */}
      {settled && m.resolved && (
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: EASE }}
          className="mt-8"
        >
          <div
            className="relative overflow-hidden rounded-[28px] px-6 py-7 sm:px-9"
            style={{
              background:
                m.resolved.kind === "PAYOUT"
                  ? "linear-gradient(160deg, rgba(239,201,138,0.09), rgba(255,255,255,0.015) 60%)"
                  : "linear-gradient(160deg, rgba(124,92,255,0.1), rgba(255,255,255,0.015) 60%)",
              border: m.resolved.kind === "PAYOUT" ? "1px solid rgba(239,201,138,0.3)" : "1px solid rgba(167,139,250,0.35)",
            }}
          >
            <p className="font-mono text-[10px] tracking-[0.3em] text-white/50">
              {m.resolved.kind === "PAYOUT" ? "RESOLUTION — PAID THE TRUTH TAX" : "RESOLUTION — REFUND INVARIANT HELD"}
            </p>
            <p
              className={`mt-3 max-w-2xl font-display text-[clamp(1.3rem,3.6vw,1.9rem)] font-semibold tracking-tight ${m.resolved.kind === "PAYOUT" ? "text-gold-soft" : "text-white"}`}
              style={{ textShadow: m.resolved.kind === "PAYOUT" ? "0 0 34px rgba(239,201,138,0.3)" : "0 0 34px rgba(124,92,255,0.35)" }}
            >
              {m.resolved.verdict}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3">
              {m.resolved.winnerHandle && (
                <Link href={`/profile/${m.resolved.winnerHandle.replace("@", "")}`} className="flex items-center gap-3 rounded-2xl bg-gold-soft/[0.08] px-4 py-2.5 shadow-[inset_0_0_0_1px_rgba(239,201,138,0.3)] transition-transform duration-500 hover:-translate-y-0.5">
                  <Avatar handle={m.resolved.winnerHandle} name={m.resolved.winnerName ?? ""} size="sm" />
                  <span className="leading-tight">
                    <span className="block font-mono text-[9px] tracking-[0.22em] text-gold-soft/70">WINNER</span>
                    <span className="block font-display text-[14px] font-medium text-gold-soft">
                      {m.resolved.winnerName} · {m.resolved.payoutLabel}
                    </span>
                  </span>
                </Link>
              )}
              {m.resolved.loserHandle && (
                <Link href={`/profile/${m.resolved.loserHandle.replace("@", "")}`} className="flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-transform duration-500 hover:-translate-y-0.5">
                  <Avatar handle={m.resolved.loserHandle} name={m.resolved.loserName ?? ""} size="sm" />
                  <span className="leading-tight">
                    <span className="block font-mono text-[9px] tracking-[0.22em] text-white/50">PAID THE TRUTH TAX</span>
                    <span className="block font-display text-[14px] font-medium text-white/75">
                      {m.resolved.loserName} · RESPECT EARNED
                    </span>
                  </span>
                </Link>
              )}
              <span className="font-mono text-[9px] tracking-[0.22em] text-white/50">
                {m.resolved.method.replace(/_/g, " ")} · RECEIPT Nº {m.resolved.receiptNo}
              </span>
            </div>
          </div>
        </motion.section>
      )}

      {/* ── TIMELINE ── */}
      <section className="mt-12">
        <SectionHead kicker="The full story" title="Every argument, moment by moment." />
        <div className="mt-7">
          <ArgumentTimeline nodes={timelineOf(m, now)} />
        </div>
      </section>

      {/* ── EVIDENCE ── */}
      <section className="mt-14">
        <SectionHead
          kicker="The record"
          title="Evidence, on the record."
          note={m.evidence.length > 0 ? `${m.evidence.length} entries · sources archived` : undefined}
        />
        <div className="mt-7">
          <EvidenceBoard marketId={m.id} cards={m.evidence} />
        </div>
      </section>

      {/* ── DISCUSSION ── */}
      <section className="mt-14">
        <SectionHead kicker="The debate" title={`${discussionTotal} voices in the arena.`} />
        <div className="mt-7">
          <Discussion marketId={m.id} threads={m.discussion} evidence={m.evidence} />
        </div>
      </section>

      {/* ── RELATED ── */}
      {related.length > 0 && (
        <section className="mt-16">
          <SectionHead kicker="Same arena" title={`More ${m.category.toLowerCase()} fights.`} />
          <div className="mt-7">
            <FeedGrid markets={related} now={now} columns="sm:grid-cols-2 lg:grid-cols-3" />
          </div>
        </section>
      )}

      {/* CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: EASE }}
        className="mt-16 text-center"
      >
        <p className="font-display text-[clamp(1.3rem,3.5vw,1.9rem)] font-medium tracking-tight text-white/75">
          Have a position? The floor is open.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-4">
          <GlowButton href="/create" variant="primary" size="lg">
            Forge your argument
          </GlowButton>
          <GlowButton href="/discover" variant="ghost" size="lg">
            Back to discovery
          </GlowButton>
        </div>
      </motion.div>

      {/* join sheet */}
      <JoinSheet
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        yesProb={m.yesProb}
        poolSOL={m.poolSOL}
        argument={m.argument}
        onJoin={(side) => {
          setJoinOpen(false);
          joinMarket(m.id, side);
        }}
      />
    </div>
  );
}

function SectionHead({ kicker, title, note }: { kicker: string; title: string; note?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease: EASE }}
      className="flex flex-wrap items-baseline justify-between gap-3"
    >
      <div>
        <p className="label-micro">{kicker}</p>
        <h2 className="mt-2.5 font-display text-[clamp(1.35rem,3.6vw,2rem)] font-semibold tracking-[-0.02em] text-white">
          {title}
        </h2>
      </div>
      {note && <span className="font-mono text-[10px] tracking-[0.22em] text-white/50">{note.toUpperCase()}</span>}
    </motion.div>
  );
}

function JoinSheet({
  open,
  onClose,
  onJoin,
  yesProb,
  poolSOL,
  argument,
}: {
  open: boolean;
  onClose: () => void;
  onJoin: (side: "YES" | "NO") => void;
  yesProb: number;
  poolSOL: number;
  argument: string;
}) {
  const [side, setSide] = useState<"YES" | "NO">("YES");
  return (
    <BottomSheet open={open} onClose={onClose} title="Enter the pool">
      <p className="font-display text-[16px] font-medium leading-snug tracking-tight text-white/88">
        “{argument}”
      </p>
      <div className="mt-4 flex items-center gap-5 font-mono text-[10px] tracking-[0.16em] text-white/50">
        <span>POOL {fmtSOL(poolSOL)} SOL</span>
        <span>YES {Math.round(yesProb)}%</span>
        <span>NO {100 - Math.round(yesProb)}%</span>
      </div>

      {/* side picker */}
      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Choose a side">
        {(["YES", "NO"] as const).map((s) => {
          const active = side === s;
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSide(s)}
              className={`rounded-2xl px-4 py-5 text-center transition-all duration-400 ${
                active
                  ? s === "YES"
                    ? "bg-violet-electric/20 shadow-[inset_0_0_0_1px_rgba(167,139,250,0.55)]"
                    : "bg-white/[0.08] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.25)]"
                  : "bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.05]"
              }`}
            >
              <span className={`font-display text-[22px] font-semibold ${active ? (s === "YES" ? "text-violet-neon" : "text-white") : "text-white/50"}`}>
                {s}
              </span>
              <span className="mt-1 block font-mono text-[9px] tracking-[0.22em] text-white/50">
                {s === "YES" ? `${Math.round(yesProb)}% TODAY` : `${100 - Math.round(yesProb)}% TODAY`}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-2xl bg-white/[0.02] px-4 py-3.5" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07)" }}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 font-mono text-[10px] tracking-[0.22em] text-white/50">
          <span>DEMO STAKE</span>
          <span className="tnum text-white/75">0.10 SOL</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 font-mono text-[10px] tracking-[0.22em] text-white/50">
          <span>SETTLEMENT</span>
          <span className="text-right text-white/75">COMMITMENT VAULT · REFUND INVARIANT</span>
        </div>
      </div>

      <div className="mt-5">
        <GlowButton onClick={() => onJoin(side)} variant={side === "YES" ? "primary" : "ghost"} size="lg" className="w-full">
          Stake 0.10 SOL on {side}
        </GlowButton>
        <p className="mt-3 text-center font-mono text-[9px] tracking-[0.22em] text-white/50">
          DEMO POOL · NO REAL FUNDS MOVE
        </p>
      </div>
    </BottomSheet>
  );
}
