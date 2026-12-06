"use client";

/* ── Receipts · Social layer · the Live Argument Feed ────────────────
   A living stream, not a list. Cards appear, probabilities drift,
   crowds grow, the order breathes. Reorders are layout-animated so
   the eye can follow; new arguments materialize at the top.           */

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo } from "react";
import { EASE } from "@/lib/motion";
import { useMarket } from "@/lib/engine/store";
import { useSocial } from "@/lib/social/store";
import { RECEIPTS_MINTED_BASE } from "@/lib/social/world";
import { useMotionMemory } from "@/lib/motion-intel/engine";
import type { FeedMarket } from "@/lib/social/types";
import { heatOf, joinsOf } from "@/lib/social/world";
import { FeedCard, InFlightCard } from "./FeedCard";
import GlowButton from "@/components/ui/GlowButton";
import { IconArrowRight } from "./icons";

export type FeedSort = "trending" | "newest" | "ending" | "active" | "pools" | "friends";

export function sortMarkets(markets: FeedMarket[], sort: FeedSort, now: number, following: string[]): FeedMarket[] {
  const arr = [...markets];
  switch (sort) {
    case "newest":
      return arr.sort((a, b) => b.createdAt - a.createdAt);
    case "ending":
      return arr.sort((a, b) => {
        const al = a.status === "RESOLVED" ? Infinity : a.endsAt - now;
        const bl = b.status === "RESOLVED" ? Infinity : b.endsAt - now;
        return al - bl;
      });
    case "active":
      return arr.sort((a, b) => joinsOf(b) + b.discussion.length - (joinsOf(a) + a.discussion.length));
    case "pools":
      return arr.sort((a, b) => b.poolSOL - a.poolSOL);
    case "friends":
      return arr.sort((a, b) => {
        const fa = following.includes(a.creatorHandle) || following.includes(a.participants[0].handle) || following.includes(a.participants[1].handle) ? 1 : 0;
        const fb = following.includes(b.creatorHandle) || following.includes(b.participants[0].handle) || following.includes(b.participants[1].handle) ? 1 : 0;
        return fb - fa || heatOf(b, now) - heatOf(a, now);
      });
    case "trending":
    default:
      return arr.sort((a, b) => heatOf(b, now) - heatOf(a, now));
  }
}

/* ── the animated feed body ────────────────────────────────────────── */

export function FeedGrid({
  markets,
  now,
  columns = "sm:grid-cols-2",
}: {
  markets: FeedMarket[];
  now: number;
  columns?: string;
}) {
  return (
    <motion.div layout className={`grid grid-cols-1 gap-4 ${columns}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        {markets.map((m) => (
          <motion.div
            key={m.id}
            layout
            layoutId={`feed-${m.id}`}
            initial={{ opacity: 0, scale: 0.92, y: 24, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.94, filter: "blur(6px)", transition: { duration: 0.35 } }}
            transition={{ duration: 0.7, ease: EASE }}
          >
            <FeedCard m={m} now={now} />
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
  );
}

/* ── homepage feed: stats strip + in-flight bridge + top of the floor ── */

const COUNTERS = [
  { key: "live", label: "ARGUMENTS LIVE" },
  { key: "pool", label: "SOL IN POOLS" },
  { key: "people", label: "PARTICIPANTS TODAY" },
  { key: "receipts", label: "RECEIPTS MINTED" },
] as const;

function StatValue({ kind, world, now }: { kind: (typeof COUNTERS)[number]["key"]; world: NonNullable<ReturnType<typeof useSocial>["world"]>; now: number }) {
  const { market: engineMarket } = useMarket();
  let value = 0;
  if (kind === "live") value = world.markets.filter((m) => m.status !== "RESOLVED").length;
  if (kind === "pool") value = world.markets.reduce((s, m) => s + m.poolSOL, 0);
  if (kind === "people") value = world.statsBase.participantsToday;
  // the base floor + the world's own history + the live engine receipt
  if (kind === "receipts") value = RECEIPTS_MINTED_BASE + world.statsBase.receiptsToday + (engineMarket?.receipt ? 1 : 0);
  const display = kind === "pool" ? value.toFixed(1) : String(value);
  return (
    <span className="tnum font-display text-[clamp(1.4rem,3vw,1.9rem)] font-semibold tracking-tight text-white">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={display}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="inline-block"
        >
          {display}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function LiveFeedSection() {
  const { world, now, hydrated } = useSocial();
  const { market: engineMarket, hydrated: engineHydrated } = useMarket();

  /* Motion memory — the interface remembers. Returning this session,
     the floor does not perform its entrance again; it simply continues. */
  const [seen, markSeen] = useMotionMemory("landing-feed");
  useEffect(() => {
    markSeen();
  }, [markSeen]);

  const top = useMemo(() => {
    if (!world) return [];
    return sortMarkets(
      world.markets.filter((m) => m.status !== "RESOLVED"),
      "trending",
      now,
      world.following,
    ).slice(0, 6);
  }, [world, now]);

  const engineBridge =
    engineHydrated && engineMarket && engineMarket.status !== "DRAFT"
      ? {
          argument: engineMarket.argument,
          status: engineMarket.status,
          odds: engineMarket.finalOdds ?? engineMarket.seededOdds,
          poolSOL: engineMarket.participants.reduce((s, p) => s + p.stake, 0),
          participants: engineMarket.participants.map((p) => ({ name: p.name, handle: p.handle, side: p.side, stakeSOL: p.stake })),
          href: engineMarket.receipt ? "/receipt" : "/negotiate",
        }
      : null;

  return (
    <section className="mt-20">
      {/* section head */}
      <motion.div
        initial={seen ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8, ease: EASE }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="label-micro flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-neon opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-neon shadow-[0_0_10px_2px_rgba(167,139,250,0.7)]" />
            </span>
            THE FLOOR · LIVE ARGUMENT FEED
          </p>
          <h2 className="mt-3 font-display text-[clamp(1.7rem,4.5vw,2.6rem)] font-semibold tracking-[-0.02em] text-white">
            Happening right now.
          </h2>
        </div>
        <GlowButton href="/discover" variant="ghost" size="md">
          Enter the floor
          <IconArrowRight className="h-3.5 w-3.5" />
        </GlowButton>
      </motion.div>

      {/* live stats strip */}
      <motion.div
        initial={seen ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
        className="glass mt-8 grid grid-cols-2 gap-x-6 gap-y-5 rounded-3xl px-6 py-6 sm:grid-cols-4 sm:px-8"
      >
        {COUNTERS.map((c) => (
          <div key={c.key}>
            <div className="h-[1.9rem]">
              {world ? <StatValue kind={c.key} world={world} now={now} /> : <span className="font-display text-[1.5rem] text-white/20">—</span>}
            </div>
            <p className="label-micro mt-1.5 text-white/35">{c.label}</p>
          </div>
        ))}
      </motion.div>

      {/* the feed */}
      <div className="mt-8">
        {engineBridge && (
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={engineHydrated ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, ease: EASE }}
            className="mb-4"
          >
            <InFlightCard m={engineBridge} href={engineBridge.href} tag="IN FLIGHT" />
          </motion.div>
        )}
        {hydrated && world ? (
          <FeedGrid markets={top} now={now} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[240px] animate-pulse rounded-3xl bg-white/[0.025]" />
            ))}
          </div>
        )}
      </div>

      <motion.p
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1, delay: 0.2 }}
        className="mt-8 text-center font-mono text-[10px] tracking-[0.3em] text-white/30"
      >
        ODDS MOVE WHEN PEOPLE MOVE · THE FLOOR NEVER SLEEPS
      </motion.p>
    </section>
  );
}
