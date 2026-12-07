"use client";

/* ── Receipts · Social layer · the Evidence experience ───────────────
   Evidence gets its own UX: preview cards with verification badges,
   source glyphs, deterministic anchors — and a drag-and-drop attach
   flow with a beautiful anchoring choreography. Nothing here touches
   the engine; the Truth Engine keeps its own evidence ledger.         */

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useRef, useState } from "react";
import { EASE } from "@/lib/motion";
import { useMotionIntel } from "@/lib/motion-intel/engine";
import { BottomSheet } from "./Sheet";
import { EvidenceGlyph, IconAnchor, IconPlus, IconShieldCheck, IconLink } from "./icons";
import { useSocial } from "@/lib/social/store";
import { stampOf } from "@/lib/social/world";
import type { EvidenceCard, EvidenceKind } from "@/lib/social/types";

function kindFromFile(name: string, type: string): EvidenceKind {
  if (type.startsWith("image/")) return "screenshot";
  if (/\.(png|jpe?g|webp|gif)$/i.test(name)) return "screenshot";
  if (/\.(pdf|txt|md|docx?)$/i.test(name)) return "doc";
  return "link";
}

function kindFromUrl(url: string): EvidenceKind {
  const u = url.toLowerCase();
  if (u.includes("x.com") || u.includes("twitter.com")) return "tweet";
  if (u.includes("coingecko") || u.includes("explorer") || u.includes("defillama")) return "chart";
  if (u.includes("docs.") || u.endsWith(".pdf")) return "doc";
  return "link";
}

/* ── one evidence card ─────────────────────────────────────────────── */

function EvidenceCardView({ card }: { card: EvidenceCard }) {
  const { snap } = useMotionIntel();
  const snapReduced = snap.reducedMotion;
  return (
    <motion.div
      id={`ev-${card.id}`}
      layout
      initial={{ opacity: 0, scale: 0.94, y: 16, filter: "blur(6px)" }}
      animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.6, ease: EASE }}
      className="group relative overflow-hidden rounded-2xl p-4"
      style={{
        background: "linear-gradient(160deg, rgba(255,255,255,0.045), rgba(255,255,255,0.012) 60%)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 20px 45px -22px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.06)",
      }}
    >
      {/* verification flash — brief gold bloom when freshly anchored;
            a stillness preference sees the verified badge, not theater */}
      {card.verified && !snapReduced && (
        <motion.span
          initial={{ opacity: 0.9, scale: 0.6 }}
          animate={{ opacity: 0, scale: 1.4 }}
          transition={{ duration: 1.6, ease: EASE }}
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{ background: "radial-gradient(60% 60% at 50% 40%, rgba(239,201,138,0.14), transparent)" }}
          aria-hidden
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
          style={{ background: "rgba(255,255,255,0.05)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.1)" }}
        >
          <EvidenceGlyph kind={card.kind} className="h-4 w-4 text-violet-neon/85" />
        </span>
        <AnimatePresence>
          {card.verified ? (
            <motion.span
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className="flex items-center gap-1.5 rounded-full bg-gold-soft/[0.08] px-2.5 py-1 font-mono text-[9px] tracking-[0.22em] text-gold-soft/90"
            >
              <IconShieldCheck className="h-3 w-3" />
              VERIFIED &amp; ARCHIVED
            </motion.span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] tracking-[0.22em] text-white/50">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-neon" />
              PENDING
            </span>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-3 font-display text-[14px] font-medium leading-snug tracking-tight text-white/88">
        {card.title}
      </p>
      <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-white/60">{card.detail}</p>

      <div className="rule-dashed mt-3.5 space-y-1.5 pt-3 font-mono text-[9px] tracking-[0.16em]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-white/50">{card.source.toUpperCase()}</span>
          <span className="tnum text-white/50">{stampOf(card.time)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-violet-neon/70">
            <IconAnchor className="h-3 w-3" />
            ANCHOR
          </span>
          <span className="tnum text-white/50">{card.anchor}</span>
        </div>
      </div>
    </motion.div>
  );
}

/* ── the attach sheet — drag, drop, anchor ─────────────────────────── */

function AttachSheet({
  open,
  onClose,
  onAttach,
}: {
  open: boolean;
  onClose: () => void;
  onAttach: (card: { kind: EvidenceKind; title: string; detail: string; source: string }) => void;
}) {
  const [over, setOver] = useState(false);
  const [staging, setStaging] = useState<Array<{ id: string; kind: EvidenceKind; title: string; detail: string; source: string; stage: "hashing" | "anchoring" | "done" }>>([]);
  const [url, setUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  /* The anchoring choreography's cadence comes from the room's motion
     language (the converge intent), never from arbitrary hardcoded
     timers — an intense room hashes visibly faster, a calm room slower. */
  const { intent, snap } = useMotionIntel();
  const converge = intent("converge");
  const stageMs = Math.max(420, Math.round(converge.duration * 1000 * 0.55));
  const anchorMs = stageMs * 2;
  const settleMs = stageMs * 3;

  const addStaged = useCallback((kind: EvidenceKind, title: string, detail: string, source: string) => {
    // every staged item carries its own id — same-titled files never collide
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    if (snap.reducedMotion) {
      // stillness: no theater — the record simply gains the entry
      onAttach({ kind, title, detail, source });
      return;
    }
    setStaging((s) => [...s, { id, kind, title, detail, source, stage: "hashing" }]);
    window.setTimeout(() => {
      setStaging((s) => s.map((x) => (x.id === id ? { ...x, stage: "anchoring" } : x)));
    }, stageMs);
    window.setTimeout(() => {
      setStaging((s) => s.map((x) => (x.id === id ? { ...x, stage: "done" } : x)));
    }, anchorMs);
    window.setTimeout(() => {
      onAttach({ kind, title, detail, source });
      setStaging((s) => s.filter((x) => x.id !== id));
    }, settleMs);
    // pacing derives from the current motion language, not the clock
  }, [onAttach, stageMs, anchorMs, settleMs, snap.reducedMotion]);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return;
      Array.from(files)
        .slice(0, 3)
        .forEach((f) => {
          addStaged(kindFromFile(f.name, f.type), f.name.replace(/\.[^.]+$/, "").slice(0, 48) || "Screenshot", `Attached from device · ${Math.round(f.size / 1024)} KB · hashed and anchored to the debate`, "Device upload");
        });
    },
    [addStaged],
  );

  const submitUrl = () => {
    const u = url.trim();
    if (!u.startsWith("http")) return;
    let host = "Web";
    try {
      host = new URL(u).hostname.replace("www.", "");
    } catch {
      /* keep default */
    }
    addStaged(kindFromUrl(u), `Link evidence — ${host}`, u, host);
    setUrl("");
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Attach evidence">
      {/* drop zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`relative grid cursor-pointer place-items-center rounded-2xl border border-dashed px-6 py-10 text-center transition-all duration-500 ${
          over ? "border-violet-neon/70 bg-violet-electric/[0.1]" : "border-white/20 bg-white/[0.02] hover:border-violet-neon/40"
        }`}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault(); // Space must not scroll the sheet
            inputRef.current?.click();
          }
        }}
        aria-label="Drop evidence files here"
      >
        <motion.div
          animate={over ? { scale: 1.08, y: -4 } : { scale: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="flex flex-col items-center"
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: "rgba(124,92,255,0.12)", boxShadow: "inset 0 0 0 1px rgba(167,139,250,0.35)" }}>
            <IconPlus className="h-5 w-5 text-violet-neon" />
          </span>
          <p className="mt-3 font-display text-[15px] font-medium text-white/88">
            {over ? "Release to anchor" : "Drop screenshots, documents, anything true"}
          </p>
          <p className="mt-1.5 font-mono text-[9px] tracking-[0.22em] text-white/50">
            IMAGES · TWEETS · LINKS · DOCUMENTS · PDFS
          </p>
        </motion.div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.txt,.md,.doc,.docx"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {/* or paste a link */}
      <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-white/[0.03] px-3.5 py-2.5" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}>
        <IconLink className="h-4 w-4 shrink-0 text-white/35" />
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitUrl();
          }}
          placeholder="Paste a link — a post, a chart, a source…"
          className="min-w-0 flex-1 bg-transparent font-sans text-[13px] text-white placeholder:text-white/25 focus:outline-none"
          aria-label="Paste evidence link"
        />
        <button
          type="button"
          onClick={submitUrl}
          disabled={!url.trim().startsWith("http")}
          className="shrink-0 rounded-full bg-white/[0.07] px-3.5 py-1.5 font-mono text-[10px] tracking-[0.22em] text-white/75 transition-all duration-300 hover:bg-white/[0.12] hover:text-white disabled:opacity-40"
        >
          ANCHOR
        </button>
      </div>

      {/* staging choreography */}
      <AnimatePresence>
        {staging.map((s) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, filter: "blur(4px)" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mt-3 flex items-center gap-3 rounded-xl px-4 py-3"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <EvidenceGlyph kind={s.kind} className="h-4 w-4 text-violet-neon/80" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] text-white/88">{s.title}</span>
              <span className="block font-mono text-[9px] tracking-[0.22em] text-white/50">
                {s.stage === "hashing" ? "HASHING CONTENT…" : s.stage === "anchoring" ? "ANCHORING PROOF…" : "VERIFIED — ADDING TO THE RECORD"}
              </span>
            </span>
            <span className="relative h-1 w-16 overflow-hidden rounded-full bg-white/10">
              <motion.span
                className="absolute inset-y-0 left-0 rounded-full bg-violet-neon"
                initial={{ width: "8%" }}
                animate={{ width: s.stage === "hashing" ? "30%" : s.stage === "anchoring" ? "72%" : "100%" }}
                transition={{ duration: 0.8, ease: EASE }}
              />
            </span>
          </motion.div>
        ))}
      </AnimatePresence>

      <p className="mt-4 text-center font-mono text-[9px] leading-relaxed tracking-[0.22em] text-white/50">
        EVIDENCE IS ANCHORED, NEVER EDITED · FALSE CLAIMS COST BONDS
      </p>
    </BottomSheet>
  );
}

/* ── the board ─────────────────────────────────────────────────────── */

export default function EvidenceBoard({
  marketId,
  cards,
}: {
  marketId: string;
  cards: EvidenceCard[];
}) {
  const { attachEvidence } = useSocial();
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {cards.map((c) => (
            <EvidenceCardView key={c.id} card={c} />
          ))}
        </AnimatePresence>
      </div>

      <motion.button
        type="button"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.985 }}
        transition={{ duration: 0.4, ease: EASE }}
        onClick={() => setOpen(true)}
        className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-dashed border-white/15 px-5 py-4 font-mono text-[10px] tracking-[0.22em] text-white/50 transition-all duration-500 hover:border-violet-neon/50 hover:bg-violet-electric/[0.06] hover:text-violet-neon"
      >
        <IconPlus className="h-4 w-4" />
        ATTACH EVIDENCE — DROP IT ON THE RECORD
      </motion.button>

      <AttachSheet
        open={open}
        onClose={() => setOpen(false)}
        onAttach={(c) => attachEvidence(marketId, c)}
      />
    </div>
  );
}
