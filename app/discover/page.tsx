"use client";

/* ── MARKET DISCOVERY ────────────────────────────────────────────────
   The floor's front door: search, sorts, categories — every state
   animated, every empty state art. Phase 4, requirement 2.            */

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import GlowButton from "@/components/ui/GlowButton";
import { FeedGrid, sortMarkets, type FeedSort } from "@/components/social/LiveFeed";
import { CategoryChips, SearchInput, SortTabs, type SortKey } from "@/components/social/FeedControls";
import { EmptyState } from "@/components/social/Sheet";
import { EASE } from "@/lib/motion";
import { useSocial } from "@/lib/social/store";
import { CATEGORIES, type Category } from "@/lib/social/types";

export default function DiscoverPage() {
  const { world, now, hydrated } = useSocial();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("trending");
  const [cat, setCat] = useState<Category | "All">("All");

  const counts = useMemo(() => {
    const c: Partial<Record<Category | "All", number>> = {};
    if (!world) return c;
    c.All = world.markets.length;
    for (const cat2 of CATEGORIES) c[cat2] = world.markets.filter((m) => m.category === cat2).length;
    return c;
  }, [world]);

  const results = useMemo(() => {
    if (!world) return [];
    const needle = q.trim().toLowerCase();
    let list = world.markets;
    if (cat !== "All") list = list.filter((m) => m.category === cat);
    if (needle) {
      list = list.filter((m) => {
        const hay = `${m.argument} ${m.category} ${m.creatorHandle} ${m.participants.map((p) => `${p.handle} ${p.name}`).join(" ")}`.toLowerCase();
        return hay.includes(needle);
      });
    }
    return sortMarkets(list, sort as FeedSort, now, world.following);
  }, [world, q, cat, sort, now]);

  const live = world?.markets.filter((m) => m.status === "LIVE").length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      {/* head */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: EASE }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="label-micro">The Floor · Discovery</p>
          <h1 className="mt-4 font-display text-[clamp(2rem,6vw,3.4rem)] font-semibold tracking-[-0.02em] text-white">
            Find your fight.
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/55">
            {live} markets live right now. Someone, somewhere, is about to be proven wrong.
          </p>
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="flex items-center gap-2.5 font-mono text-[10px] tracking-[0.24em] text-white/45"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-neon opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-neon shadow-[0_0_10px_2px_rgba(167,139,250,0.7)]" />
          </span>
          LIVE ODDS · LIVE CROWDS · LIVE RESOLUTIONS
        </motion.div>
      </motion.div>

      {/* controls */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
        className="mt-9 space-y-4"
      >
        <SearchInput value={q} onChange={setQ} />
        <SortTabs value={sort} onChange={setSort} />
        <CategoryChips value={cat} onChange={setCat} counts={counts} />
      </motion.div>

      {/* results */}
      <div className="mt-10">
        {hydrated && world ? (
          results.length > 0 ? (
            <FeedGrid markets={results} now={now} columns="sm:grid-cols-2 lg:grid-cols-3" />
          ) : (
            <EmptyState
              title="Nothing matches — yet."
              body="That argument isn't on the floor. Which means the first person to stake it gets the opening odds. That person could be you."
              action={
                <GlowButton href="/create" variant="primary" size="md">
                  Forge this argument
                </GlowButton>
              }
            />
          )
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-[240px] animate-pulse rounded-3xl bg-white/[0.025]" />
            ))}
          </div>
        )}
      </div>

      {/* closing line */}
      <motion.p
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1 }}
        className="mt-16 text-center font-mono text-[10px] tracking-[0.3em] text-white/30"
      >
        EVERY CATEGORY · EVERY ARGUMENT · EVERY VERDICT ON THE RECORD
      </motion.p>
    </div>
  );
}
