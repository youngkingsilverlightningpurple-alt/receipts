"use client";

/* ── PROFILE SYSTEM ──────────────────────────────────────────────────
   Every user gets a beautiful identity: avatar, wallet, statistics,
   markets won and lost, accuracy, profit, receipts, streak, followers,
   favorite categories. No tables — everything card-based, premium,
   collectible. Phase 4, requirement 3.                                */

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import { motion } from "framer-motion";
import GlowButton from "@/components/ui/GlowButton";
import ReceiptCard from "@/components/ui/ReceiptCard";
import { Avatar, AvatarStack } from "@/components/social/Avatar";
import { EmptyState } from "@/components/social/Sheet";
import { IconCrown, IconShieldCheck, IconSpark, IconTrophy, IconUsers, IconWallet, IconFlame } from "@/components/social/icons";
import { EASE } from "@/lib/motion";
import { useSocial } from "@/lib/social/store";
import { ROSTER, profileFor } from "@/lib/social/roster";
import { compact, dateBadgeOf, fmtSOL } from "@/lib/social/world";
import { WALL, type WallReceipt } from "@/lib/data";
import type { FeedMarket } from "@/lib/social/types";

/* ── accuracy ring ─────────────────────────────────────────────────── */

function AccuracyRing({ pct, size = 116 }: { pct: number; size?: number }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#accGrad)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - pct / 100) }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: EASE }}
        />
        <defs>
          <linearGradient id="accGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="60%" stopColor="#7c5cff" />
            <stop offset="100%" stopColor="#efc98a" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-center">
        <span className="tnum block font-display text-[26px] font-semibold leading-none text-white">{pct}%</span>
        <span className="mt-1 block font-mono text-[9px] tracking-[0.3em] text-white/50">ACCURACY</span>
      </span>
    </span>
  );
}

/* ── small building blocks ─────────────────────────────────────────── */

function StatCard({
  label,
  value,
  sub,
  tone = "quiet",
  delay = 0,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "quiet" | "gold" | "violet";
  delay?: number;
}) {
  const accent = tone === "gold" ? "rgba(239,201,138,0.3)" : tone === "violet" ? "rgba(167,139,250,0.3)" : "rgba(255,255,255,0.08)";
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay, ease: EASE }}
      className="rounded-2xl px-5 py-4"
      style={{
        background: tone === "quiet" ? "rgba(255,255,255,0.03)" : `linear-gradient(160deg, rgba(${tone === "gold" ? "239,201,138" : "124,92,255"},0.07), rgba(255,255,255,0.015) 70%)`,
        boxShadow: `inset 0 0 0 1px ${accent}`,
      }}
    >
      <p className="label-micro text-white/50">{label}</p>
      <p className={`tnum mt-2 font-display text-[24px] font-semibold tracking-tight ${tone === "gold" ? "text-gold-soft" : tone === "violet" ? "text-violet-neon" : "text-white"}`}>
        {value}
      </p>
      {sub && <p className="mt-1 font-mono text-[9px] tracking-[0.16em] text-white/50">{sub.toUpperCase()}</p>}
    </motion.div>
  );
}

function Badge({ kind }: { kind: string }) {
  const map: Record<string, { label: string; icon: (p: { className?: string }) => React.ReactElement; gold: boolean }> = {
    FOUNDER: { label: "FOUNDER", icon: IconCrown, gold: true },
    VERIFIER: { label: "VERIFIER", icon: IconShieldCheck, gold: false },
    WHALE: { label: "WHALE", icon: IconWallet, gold: true },
    STREAK: { label: `STREAK`, icon: IconFlame, gold: false },
    EARLY: { label: "EARLY", icon: IconSpark, gold: false },
    QUORUM: { label: "QUORUM", icon: IconTrophy, gold: false },
  };
  const cfg = map[kind] ?? { label: kind, icon: IconSpark, gold: false };
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[9px] tracking-[0.22em] ${
        cfg.gold ? "bg-gold-soft/[0.09] text-gold-soft/90" : "bg-violet-electric/[0.12] text-violet-neon/90"
      }`}
      style={{ boxShadow: `inset 0 0 0 1px ${cfg.gold ? "rgba(239,201,138,0.3)" : "rgba(167,139,250,0.3)"}` }}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

/* ── the page ──────────────────────────────────────────────────────── */

export default function ProfilePage() {
  const { world, hydrated, toggleFollow } = useSocial();

  const raw = useHandle();
  const profile = profileFor(raw);

  const involved = useMemo<FeedMarket[]>(() => {
    if (!world || !profile) return [];
    return world.markets.filter(
      (m) =>
        m.creatorHandle === profile.handle ||
        m.participants.some((p) => p.handle === profile.handle) ||
        m.crowd.some((c) => c.handle === profile.handle),
    );
  }, [world, profile]);

  const receipts: WallReceipt[] = useMemo(() => {
    if (!profile) return [];
    const out: WallReceipt[] = [];
    for (const m of involved) {
      if (m.status === "RESOLVED" && m.resolved) {
        out.push({
          no: m.resolved.receiptNo ?? m.id,
          topic: m.argument,
          a: { name: m.participants[0].name, handle: m.participants[0].handle, side: m.participants[0].side },
          b: { name: m.participants[1].name, handle: m.participants[1].handle, side: m.participants[1].handle },
          status: "resolved",
          result: m.resolved.verdict,
          winner: m.resolved.winnerName ?? undefined,
          loser: m.resolved.loserName ?? undefined,
          confidence: m.resolved.confidence,
          date: dateBadgeOf(m.resolved.at),
        });
      }
    }
    // plus the canonical wall receipts this person appears in
    for (const w of WALL) {
      if ((w.a.handle === profile.handle || w.b.handle === profile.handle) && !out.some((o) => o.no === w.no)) {
        out.push(w);
      }
    }
    return out.sort((a, b) => (a.no < b.no ? 1 : -1));
  }, [profile, involved]);

  const liveNow = involved.filter((m) => m.status !== "RESOLVED");

  if (!hydrated)
    return (
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36" aria-hidden>
        <div className="h-[280px] animate-pulse rounded-[28px] bg-white/[0.025]" />
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[110px] animate-pulse rounded-2xl bg-white/[0.02]" />
          ))}
        </div>
      </div>
  );

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-32 sm:px-8">
        <EmptyState
          title="No one argues under that name."
          body="This handle hasn't staked a claim on the floor yet. The regulars are one click away — pick a fight with any of them."
          variant="quiet"
          action={
            <GlowButton href="/discover" variant="primary" size="md">
              Meet the floor
            </GlowButton>
          }
        />
      </div>
    );
  }

  const totalMarkets = profile.wins + profile.losses;
  const accuracy = totalMarkets > 0 ? Math.round((profile.wins / totalMarkets) * 100) : 0;
  const isFollowing = world?.following.includes(profile.handle) ?? false;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-8 sm:pt-36">
      {/* ── identity header ── */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASE }}
        className="glass-deep edge-glow relative overflow-hidden rounded-[28px] px-6 py-8 sm:px-10"
      >
        <span
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{ background: "radial-gradient(50% 60% at 24% 0%, rgba(124,92,255,0.14), transparent 70%)" }}
        />
        <div className="relative flex flex-col gap-7 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-5">
            <Avatar handle={profile.handle} name={profile.name} size="hero" glow />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-[clamp(1.6rem,4.5vw,2.3rem)] font-semibold tracking-tight text-white">
                  {profile.name}
                </h1>
                <span className="flex flex-wrap items-center gap-1.5">
                  {profile.badges.map((b) => (
                    <Badge key={b} kind={b} />
                  ))}
                </span>
              </div>
              <p className="mt-1 font-mono text-[12px] tracking-[0.16em] text-violet-neon/85">{profile.handle}</p>
              <p className="mt-3 max-w-md text-[14px] leading-relaxed text-white/60">{profile.bio}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] tracking-[0.16em] text-white/50">
                <span className="flex items-center gap-2">
                  <IconWallet className="h-3.5 w-3.5 text-white/35" />
                  {profile.wallet.toUpperCase()}
                </span>
                <span className="flex items-center gap-2">
                  <IconUsers className="h-3.5 w-3.5 text-white/35" />
                  <span>
                    <span className="tnum">{compact(profile.followers)}</span> FOLLOWERS ·{" "}
                    <span className="tnum">{compact(profile.following)}</span> FOLLOWING
                  </span>
                </span>
                <span>JOINED {profile.joinedLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-3 sm:items-end">
            <GlowButton
              onClick={() => toggleFollow(profile.handle)}
              variant={isFollowing ? "ghost" : "primary"}
              size="md"
            >
              {isFollowing ? "Following — tap to unfollow" : `Follow ${profile.name}`}
            </GlowButton>
            <GlowButton href="/create" variant="ghost" size="md">
              Challenge them
            </GlowButton>
          </div>
        </div>
      </motion.div>

      {/* ── stats band ── */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease: EASE }} className="glass col-span-2 flex items-center justify-between gap-4 rounded-2xl px-5 py-4 lg:col-span-2">
          <div>
            <p className="label-micro text-white/50">Markets created</p>
            <p className="tnum mt-2 font-display text-[24px] font-semibold text-white">{profile.marketsCreated}</p>
            <p className="mt-1 font-mono text-[9px] tracking-[0.16em] text-white/50">{liveNow.length} LIVE RIGHT NOW</p>
          </div>
          <AccuracyRing pct={accuracy} />
        </motion.div>
        <StatCard label="Won" value={String(profile.wins)} sub={`${totalMarkets} SETTLED`} tone="violet" delay={0.05} />
        <StatCard label="Lost" value={String(profile.losses)} sub="TRUTH TAX PAID" delay={0.1} />
        <StatCard
          label="Profit"
          value={`${profile.profitSOL >= 0 ? "+" : ""}${fmtSOL(profile.profitSOL)} SOL`}
          sub={profile.profitSOL >= 0 ? "IN THE GREEN" : "PAYING DUES"}
          tone={profile.profitSOL >= 0 ? "gold" : "quiet"}
          delay={0.15}
        />
        <StatCard label="Receipts minted" value={String(profile.receiptsMinted)} sub="PERMANENT RECORD" tone="gold" delay={0.2} />
        <StatCard label="Streak" value={`${profile.streak} ${profile.streak === 1 ? "WIN" : "WINS"}`} sub={profile.streak >= 3 ? "ON FIRE" : "BUILDING"} delay={0.25} />
        <StatCard label="Reputation" value={`${profile.reputation}/100`} sub="QUORUM SCORE" delay={0.3} />
      </div>

      {/* ── favorite categories ── */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.7, ease: EASE }}
        className="glass mt-8 rounded-3xl px-6 py-6 sm:px-8"
      >
        <p className="label-micro">Favorite arenas</p>
        <div className="mt-5 space-y-3.5">
          {profile.favoriteCategories.map((cat, i) => {
            const pct = [72, 44, 26][i] ?? 18;
            return (
              <div key={cat} className="flex items-center gap-4">
                <span className="w-24 font-mono text-[10px] tracking-[0.22em] text-white/60">{cat.toUpperCase()}</span>
                <span className="relative h-[6px] flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.span
                    initial={{ width: 0 }}
                    whileInView={{ width: `${pct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.1, delay: i * 0.12, ease: EASE }}
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      background: i === 0 ? "linear-gradient(90deg, rgba(124,92,255,0.4), rgba(167,139,250,0.95))" : "linear-gradient(90deg, rgba(239,201,138,0.25), rgba(239,201,138,0.8))",
                      boxShadow: "0 0 12px rgba(124,92,255,0.35)",
                    }}
                  />
                </span>
                <span className="tnum w-10 text-right font-mono text-[10px] text-white/50">{pct}%</span>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* ── currently live ── */}
      {liveNow.length > 0 && (
        <section className="mt-12">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="label-micro">In the arena</p>
              <h2 className="mt-2.5 font-display text-[clamp(1.3rem,3.4vw,1.9rem)] font-semibold tracking-[-0.02em] text-white">
                Live arguments {profile.name} is standing behind.
              </h2>
            </div>
          </div>
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            variants={{ show: { transition: { staggerChildren: 0.08 } } }}
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {liveNow.slice(0, 3).map((m) => (
              <motion.div
                key={m.id}
                variants={{ hidden: { opacity: 0, y: 22 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }}
              >
                <Link href={`/market/${m.id}`} className="group block rounded-3xl">
                  <div className="glass rounded-3xl p-5 transition-all duration-500 group-hover:-translate-y-1">
                    <p className="flex items-center justify-between font-mono text-[9px] tracking-[0.22em]">
                      <span className="text-white/50">{m.category.toUpperCase()}</span>
                      <span className={m.status === "LIVE" ? "text-violet-neon/90" : "text-gold-soft/80"}>
                        {m.status === "LIVE" ? "LIVE" : "NEGOTIATING"}
                      </span>
                    </p>
                    <p className="mt-3 line-clamp-2 font-display text-[15px] font-medium leading-snug tracking-tight text-white/88">“{m.argument}”</p>
                    <div className="rule-dashed mt-3.5 flex items-center justify-between pt-3">
                      <AvatarStack people={m.participants.map((p) => ({ handle: p.handle, name: p.name }))} size="xs" />
                      <span className="tnum font-mono text-[10px] text-white/50">{fmtSOL(m.poolSOL)} SOL</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      {/* ── receipts wall ── */}
      <section className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="label-micro">The collection</p>
            <h2 className="mt-2.5 font-display text-[clamp(1.3rem,3.4vw,1.9rem)] font-semibold tracking-[-0.02em] text-white">
              {profile.name}'s receipts.
            </h2>
          </div>
          <span className="font-mono text-[10px] tracking-[0.22em] text-white/50">
            {receipts.length} ON THE WALL · COLLECTIBLE
          </span>
        </div>
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-40px" }}
          variants={{ show: { transition: { staggerChildren: 0.06 } } }}
          className="mt-7 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4"
        >
          {receipts.map((r) => (
            <motion.div
              key={r.no}
              variants={{ hidden: { opacity: 0, y: 24, filter: "blur(6px)" }, show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.6, ease: EASE } } }}
              className="break-inside-avoid"
            >
              <ReceiptCard r={r} href={r.no === "0042" ? "/receipt" : null} />
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── the rest of the floor ── */}
      <section className="mt-16">
        <p className="label-micro">The regulars</p>
        <h2 className="mt-2.5 font-display text-[clamp(1.3rem,3.4vw,1.9rem)] font-semibold tracking-[-0.02em] text-white">
          Who else holds receipts.
        </h2>
        <div className="mt-6 flex flex-wrap gap-3">
          {ROSTER.filter((p) => p.handle !== profile.handle)
            .slice(0, 8)
            .map((p) => (
              <Link
                key={p.handle}
                href={`/profile/${p.handle.replace("@", "")}`}
                className="group flex items-center gap-3 rounded-2xl bg-white/[0.03] px-4 py-2.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition-all duration-500 hover:-translate-y-0.5 hover:bg-white/[0.06]"
              >
                <Avatar handle={p.handle} name={p.name} size="sm" />
                <span className="leading-tight">
                  <span className="block font-display text-[13px] font-medium text-white/88">{p.name}</span>
                  <span className="block font-mono text-[9px] text-white/50">REP {p.reputation} · {compact(p.followers)} FOLLOWERS</span>
                </span>
              </Link>
            ))}
        </div>
      </section>
    </div>
  );
}

function useHandle(): string {
  const params = useParams();
  const handle = params.handle;
  return (Array.isArray(handle) ? handle[0] : handle) ?? "";
}
