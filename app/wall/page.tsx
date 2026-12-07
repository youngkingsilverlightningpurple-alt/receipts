"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import ReceiptCard from "@/components/ui/ReceiptCard";
import { EmptyState } from "@/components/social/Sheet";
import { EASE } from "@/lib/motion";
import { WALL, type WallReceipt } from "@/lib/data";
import { useMarket } from "@/lib/engine/store";
import { useSocial } from "@/lib/social/store";
import { RECEIPTS_MINTED_BASE } from "@/lib/social/world";

/* ── THE RECEIPT WALL ────────────────────────────────────────────────
   A museum, not a dashboard. The internet's memory — every verdict,
   kept, floating in the dark.

   Phase 2: the market in flight is a real wall entry — pending while
   the argument lives, settled the moment the engine mints a receipt.  */

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function dateLabel(ts: number): string {
  const d = new Date(ts);
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, "0")}`;
}

export default function WallPage() {
  const { market: m } = useMarket();
  const { world } = useSocial();

  const live: WallReceipt | null = m
    ? {
        no: m.no,
        topic: m.argument,
        a: {
          name: m.participants[0].name,
          handle: m.participants[0].handle,
          side: m.participants[0].side,
        },
        b: {
          name: m.participants[1].name,
          handle: m.participants[1].handle,
          side: m.participants[1].side,
        },
        status: m.receipt ? "resolved" : "pending",
        result: m.receipt
          ? m.receipt.outcome.kind === "PAYOUT"
            ? m.receipt.outcome.verdict
            : "Refunded — no wrongful payout"
          : undefined,
        winner: m.receipt
          ? m.receipt.outcome.kind === "PAYOUT"
            ? m.receipt.outcome.winner?.name
            : "Nobody"
          : undefined,
        loser: m.receipt?.outcome.loser?.name,
        confidence: m.finalOdds ?? m.seededOdds,
        date: dateLabel(m.creationTimestamp),
      }
    : null;

  const entries: WallReceipt[] = live
    ? [live, ...WALL.filter((w) => w.no !== live.no)]
    : WALL;

  // Same arithmetic as the feed's RECEIPTS MINTED counter — the two
  // surfaces can never disagree about how many receipts exist.
  const settled = RECEIPTS_MINTED_BASE + (world?.statsBase.receiptsToday ?? 3) + (m?.receipt ? 1 : 0);

  /* the filter chips are real — quiet, honest, functional */
  const FILTERS = ["All", "Resolved", "Pending", "Challenged"] as const;
  type Filter = (typeof FILTERS)[number];
  const [filter, setFilter] = useState<Filter>("All");
  const visible = filter === "All" ? entries : entries.filter((r) => r.status === filter.toLowerCase());

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: EASE }}
        className="text-center"
      >
        <p className="label-micro">The Gallery · Museum of Settled Arguments</p>
        <h1 className="mx-auto mt-4 font-display text-[clamp(2rem,6vw,3.4rem)] font-semibold tracking-[-0.02em] text-white">
          The Receipt Wall.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-white/55">
          Every verdict, kept. Who was right, forever on the record.
        </p>
      </motion.div>

      {/* filter chips — quiet, and real */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="mt-9 flex flex-wrap items-center justify-center gap-2"
        role="group"
        aria-label="Filter the wall"
      >
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={active}
              className={`rounded-full px-4 py-1.5 font-mono text-[10px] tracking-[0.22em] uppercase transition-all duration-500 ${
                active
                  ? "bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]"
                  : "bg-white/[0.03] text-white/50 hover:bg-white/[0.05] hover:text-white/75"
              }`}
            >
              {f}
            </button>
          );
        })}
      </motion.div>

      {/* the wall */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.35 } } }}
        className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4"
      >
        {visible.map((r) => (
          <motion.div
            key={r.no}
            variants={{
              hidden: { opacity: 0, y: 28, filter: "blur(6px)" },
              show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE } },
            }}
            className="break-inside-avoid"
          >
            <ReceiptCard
              r={r}
              href={
                live && r.no === live.no
                  ? live.status === "resolved"
                    ? "/receipt"
                    : "/negotiate"
                  : r.no === "0042"
                    ? "/receipt"
                    : null // archived receipts have no detail page — never a dead link
              }
            />
          </motion.div>
        ))}
      </motion.div>

      {/* an empty filter is answered honestly, never blank */}
      {visible.length === 0 && (
        <div className="mt-14">
          <EmptyState
            variant="receipts"
            title="Nothing under this roof yet."
            body="The floor decides what deserves memory — this shelf fills the moment an argument of this kind settles."
          />
        </div>
      )}

      {/* closing */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.9, ease: EASE }}
        className="mt-16 text-center"
      >
        <p className="font-display text-[clamp(1.3rem,3.5vw,1.9rem)] font-medium tracking-tight text-white/70">
          The internet's memory.
        </p>
        <p className="mt-3 font-mono text-[10px] tracking-[0.3em] text-white/50">
          {settled} RECEIPTS SETTLED · 0 WRONGFUL PAYOUTS · EVERY VERDICT SEALED &amp; AUDITED
        </p>
      </motion.div>
    </div>
  );
}
