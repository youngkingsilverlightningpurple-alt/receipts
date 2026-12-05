"use client";

/* ── Receipts · Social layer · Discussion ────────────────────────────
   Elegant debate, not Reddit. Threaded replies with hairline rails,
   quoted evidence, quiet reactions, pinned quorum notes. Motion stays
   out of the way of reading.                                          */

import { motion } from "framer-motion";
import { useState } from "react";
import { EASE } from "@/lib/motion";
import { Avatar } from "./Avatar";
import { IconAnchor, IconFlame, IconPin, IconSend, IconShieldCheck, IconSpark } from "./icons";
import { useSocial } from "@/lib/social/store";
import { relTime } from "@/lib/social/world";
import type { DiscussionThread, EvidenceCard, ReactionKind } from "@/lib/social/types";

function ReactionPills({
  counts,
  onReact,
  compact = false,
}: {
  counts: Record<ReactionKind, number>;
  onReact: (k: ReactionKind) => void;
  compact?: boolean;
}) {
  const items: Array<{ k: ReactionKind; label: string; icon: (p: { className?: string }) => React.ReactElement; tint: string }> = [
    { k: "insight", label: "Insight", icon: IconSpark, tint: "text-violet-neon" },
    { k: "shield", label: "Verified vibe", icon: IconShieldCheck, tint: "text-gold-soft" },
    { k: "flame", label: "Heated", icon: IconFlame, tint: "text-danger-soft" },
  ];
  return (
    <div className="flex items-center gap-2">
      {items.map(({ k, label, icon: Icon, tint }) => (
        <button
          key={k}
          type="button"
          onClick={() => onReact(k)}
          title={label}
          aria-label={`${label} — ${counts[k]}`}
          className="group flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[9.5px] tracking-[0.12em] text-white/40 transition-all duration-300 hover:bg-white/[0.05] hover:text-white/80"
          style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.07)" }}
        >
          <Icon className={`h-3 w-3 transition-colors duration-300 ${counts[k] > 4 ? tint : ""}`} />
          <span className="tnum">{counts[k]}</span>
        </button>
      ))}
      {!compact && counts.insight + counts.shield + counts.flame > 12 && (
        <span className="font-mono text-[8.5px] tracking-[0.2em] text-white/25">HOT THREAD</span>
      )}
    </div>
  );
}

function EvidenceQuote({ card, onClick }: { card: EvidenceCard; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-2.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-all duration-300 hover:bg-white/[0.05]"
      style={{
        background: "rgba(124,92,255,0.06)",
        boxShadow: "inset 0 0 0 1px rgba(124,92,255,0.22)",
      }}
    >
      <IconAnchor className="h-3.5 w-3.5 shrink-0 text-violet-neon/80" />
      <span className="min-w-0 flex-1 truncate font-mono text-[10px] tracking-[0.06em] text-white/60">
        QUOTED EVIDENCE · {card.title}
      </span>
      <span className="shrink-0 font-mono text-[9px] tracking-[0.14em] text-violet-neon/70">VIEW ↓</span>
    </button>
  );
}

function ThreadCard({
  t,
  evidence,
  onReact,
  onQuoteClick,
  depth = 0,
}: {
  t: DiscussionThread;
  evidence: EvidenceCard[];
  onReact: (threadId: string, k: ReactionKind, isReply?: boolean, replyId?: string) => void;
  onQuoteClick: (evId: string) => void;
  depth?: number;
}) {
  const quoted = t.quotesEvidence ? evidence.find((e) => e.id === t.quotesEvidence) ?? null : null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.55, ease: EASE }}
      className={depth > 0 ? "sm:ml-7" : ""}
    >
      <div
        className="relative rounded-2xl px-4 py-3.5 sm:px-5"
        style={{
          background: t.mod
            ? "linear-gradient(160deg, rgba(239,201,138,0.07), rgba(239,201,138,0.02) 70%)"
            : depth > 0
              ? "rgba(255,255,255,0.02)"
              : "linear-gradient(160deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01) 60%)",
          border: t.mod
            ? "1px solid rgba(239,201,138,0.28)"
            : depth > 0
              ? "1px solid rgba(255,255,255,0.05)"
              : "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {t.pinned && (
          <p className="mb-2.5 flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.26em] text-gold-soft/80">
            <IconPin className="h-3 w-3" />
            {t.mod ? "PINNED · QUORUM NOTE" : "PINNED"}
          </p>
        )}
        <div className="flex items-start justify-between gap-3">
          <span className="flex min-w-0 items-center gap-2.5">
            <Avatar handle={t.handle} name={t.name} size="sm" />
            <span className="min-w-0 leading-tight">
              <span className="flex items-center gap-2">
                <span className="truncate font-display text-[13px] font-medium text-white/85">{t.name}</span>
                <span className="truncate font-mono text-[9.5px] text-white/40">{t.handle}</span>
              </span>
            </span>
          </span>
          <span className="shrink-0 font-mono text-[9px] tracking-[0.14em] text-white/30">{relTime(t.time, Date.now())}</span>
        </div>

        <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/70">{t.body}</p>

        {quoted && <EvidenceQuote card={quoted} onClick={() => onQuoteClick(quoted.id)} />}

        <div className="mt-3 flex items-center justify-between gap-3">
          <ReactionPills counts={t.reactions} onReact={(k) => onReact(t.id, k)} />
          <span className="font-mono text-[8.5px] tracking-[0.2em] text-white/25">
            {t.replies.length > 0 ? `${t.replies.length} REPL${t.replies.length > 1 ? "IES" : "Y"}` : ""}
          </span>
        </div>

        {/* replies — hairline rail, indented */}
        {t.replies.length > 0 && (
          <div className="mt-3 space-y-2.5 sm:ml-2 sm:border-l sm:border-white/[0.07] sm:pl-3">
            {t.replies.map((r) => {
              const rq = r.quotesEvidence ? evidence.find((e) => e.id === r.quotesEvidence) ?? null : null;
              return (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, ease: EASE }}
                  className="rounded-xl px-3.5 py-3"
                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <Avatar handle={r.handle} name={r.name} size="xs" />
                      <span className="truncate font-display text-[12px] font-medium text-white/80">{r.name}</span>
                      <span className="truncate font-mono text-[9px] text-white/40">{r.handle}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[9px] text-white/30">{relTime(r.time, Date.now())}</span>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-white/65">{r.body}</p>
                  {rq && <EvidenceQuote card={rq} onClick={() => onQuoteClick(rq.id)} />}
                  <div className="mt-2.5">
                    <ReactionPills counts={r.reactions} onReact={(k) => onReact(t.id, k, true, r.id)} compact />
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function Discussion({
  marketId,
  threads,
  evidence,
}: {
  marketId: string;
  threads: DiscussionThread[];
  evidence: EvidenceCard[];
}) {
  const { postComment, react } = useSocial();
  const [draft, setDraft] = useState("");
  const [quote, setQuote] = useState<string | null>(null);

  const pinned = threads.filter((t) => t.pinned);
  const rest = threads.filter((t) => !t.pinned);

  const scrollToEvidence = (evId: string) => {
    const el = document.getElementById(`ev-${evId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.dataset.flash = "1";
      window.setTimeout(() => delete el.dataset.flash, 1600);
    }
  };

  const submit = () => {
    if (!draft.trim()) return;
    postComment(marketId, draft, quote);
    setDraft("");
    setQuote(null);
  };

  const onThreadReact = (threadId: string, k: ReactionKind, isReply?: boolean, replyId?: string) =>
    react(marketId, threadId, k, isReply, replyId);

  return (
    <div className="space-y-3">
      {pinned.map((t) => (
        <ThreadCard key={t.id} t={t} evidence={evidence} onReact={onThreadReact} onQuoteClick={scrollToEvidence} />
      ))}
      {rest.map((t) => (
        <ThreadCard key={t.id} t={t} evidence={evidence} onReact={onThreadReact} onQuoteClick={scrollToEvidence} />
      ))}

      {/* composer */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: EASE }}
        className="rounded-2xl px-4 py-3.5"
        style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.09)",
        }}
      >
        <div className="flex items-center gap-3">
          <Avatar handle="@you" name="You" size="sm" glow />
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            placeholder="Add to the debate — receipts are watching…"
            className="min-w-0 flex-1 bg-transparent font-sans text-[13.5px] text-white placeholder:text-white/30 focus:outline-none"
            aria-label="Add a comment"
          />
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            disabled={!draft.trim()}
            onClick={submit}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white transition-all duration-300 disabled:opacity-40"
            style={{
              background: "linear-gradient(160deg, #8f6dff, #7c5cff 55%, #6040e8)",
              boxShadow: "0 0 0 1px rgba(167,139,250,0.4), 0 8px 24px -8px rgba(124,92,255,0.6)",
            }}
            aria-label="Post comment"
          >
            <IconSend className="h-4 w-4" />
          </motion.button>
        </div>
        {quote && (
          <div className="mt-2.5 flex items-center justify-between rounded-lg bg-violet-electric/[0.08] px-3 py-1.5">
            <span className="font-mono text-[9px] tracking-[0.18em] text-violet-neon/80">
              QUOTING EVIDENCE · {evidence.find((e) => e.id === quote)?.title ?? ""}
            </span>
            <button type="button" onClick={() => setQuote(null)} className="font-mono text-[9px] tracking-[0.18em] text-white/40 hover:text-white">
              REMOVE
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
