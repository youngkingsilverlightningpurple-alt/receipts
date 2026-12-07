"use client";

/* ── Receipts · Social layer · feed controls ─────────────────────────
   Search, sort tabs, category chips. The discovery vocabulary — same
   pill language as the header nav and the Wall filters.               */

import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { IconSearch, IconClose } from "./icons";
import type { Category } from "@/lib/social/types";
import { CATEGORIES } from "@/lib/social/types";

export function SearchInput({
  value,
  onChange,
  placeholder = "Search arguments, people, categories…",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="group relative flex h-12 w-full items-center rounded-2xl px-4 transition-all duration-500 focus-within:bg-white/[0.07] bg-white/[0.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] hover:shadow-[inset_0_0_0_1px_rgba(167,139,250,0.35)]">
      <IconSearch className="h-4 w-4 shrink-0 text-white/50 transition-colors duration-300 group-focus-within:text-violet-neon" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent px-3 font-sans text-[14px] text-white placeholder:text-white/25 focus:outline-none"
        aria-label="Search the floor"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="-mr-1.5 grid h-9 w-9 place-items-center rounded-full text-white/50 transition-colors duration-300 hover:text-white"
          aria-label="Clear search"
        >
          <IconClose className="h-3.5 w-3.5" />
        </button>
      )}
    </label>
  );
}

export const SORTS = [
  { key: "trending", label: "Trending" },
  { key: "newest", label: "Newest" },
  { key: "ending", label: "Ending Soon" },
  { key: "active", label: "Most Active" },
  { key: "pools", label: "Biggest Pools" },
  { key: "friends", label: "Friends" },
] as const;

export type SortKey = (typeof SORTS)[number]["key"];

export function SortTabs({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) {
  return (
    /* these are filters, not tabs — aria-pressed speaks the truth */
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sort markets">
      {SORTS.map((s) => {
        const active = s.key === value;
        return (
          <button
            key={s.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(s.key)}
            className="relative rounded-full px-4 py-2 font-mono text-[10px] tracking-[0.22em] uppercase transition-all duration-400"
          >
            {active && (
              <motion.span
                layoutId="sort-pill"
                transition={{ duration: 0.5, ease: EASE }}
                className="absolute inset-0 rounded-full bg-white/[0.08] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]"
              />
            )}
            <span className={`relative ${active ? "text-white" : "text-white/50 hover:text-white/75"}`}>{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function CategoryChips({
  value,
  onChange,
  counts,
}: {
  value: Category | "All";
  onChange: (v: Category | "All") => void;
  counts?: Partial<Record<Category | "All", number>>;
}) {
  const items: Array<Category | "All"> = ["All", ...CATEGORIES];
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
      {items.map((c) => {
        const active = c === value;
        const count = counts?.[c];
        return (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            aria-pressed={active}
            className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[10px] tracking-[0.22em] uppercase transition-all duration-400 ${
              active
                ? "bg-violet-electric/20 text-violet-neon shadow-[inset_0_0_0_1px_rgba(167,139,250,0.45)]"
                : "bg-white/[0.03] text-white/50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] hover:text-white/75"
            }`}
          >
            {c === "All" ? "All" : c}
            {count !== undefined && <span className="tnum text-[9px] opacity-60">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
