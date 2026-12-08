"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import ConvergenceBurst from "@/components/ui/ConvergenceBurst";
import ResolutionStamp from "@/components/ui/ResolutionStamp";
import GlowButton from "@/components/ui/GlowButton";
import ShareReceipt from "@/components/social/ShareReceipt";
import { ReceiptGlyph } from "@/components/social/icons";
import { EASE } from "@/lib/motion";
import { useMarket } from "@/lib/engine/store";
import { verifyReceipt } from "@/lib/engine/receipt";
import { useReceiptAssembly } from "@/lib/motion-intel/engine";
import { shortProof } from "@/lib/engine/hash";

/* ── THE RECEIPT ─────────────────────────────────────────────────────
   The product. An Apple-grade product card, a luxury certificate,
   a collectible artifact. Losers are honored, never humiliated.

   Phase 3: the receipt now carries the ON-CHAIN FACTS — signature,
   explorer link, market address, settlement address, network, and
   confirmation time — as extra rows in the same design language.
   VERIFY PROOF checks all three layers: content hash, on-chain
   transaction, market identity. Failures explain themselves and
   never crash.                                                       */

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function stampFmt(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCDate())} ${d.getUTCFullYear()} · ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

const row = (k: string, v: React.ReactNode) => (
  <div className="flex items-baseline justify-between gap-6">
    <span className="font-mono text-[10px] tracking-[0.3em] text-white/50">{k}</span>
    <span className="min-w-0 text-right font-mono text-[12px] leading-relaxed text-white/75">
      {v}
    </span>
  </div>
);

const item = (children: React.ReactNode) => (
  <motion.div
    variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}
  >
    {children}
  </motion.div>
);

/* ── Shared receipts · the artifact travels inside the link ──────────
   A share link carries a compact copy of the receipt itself. Whoever
   opens it sees THE receipt — no server, no database, no local state
   required. Parsed defensively; garbage renders the honest empty path. */

interface SharedReceipt {
  no: string;
  arg: string;
  v: string;
  k: "PAYOUT" | "REFUND";
  w: string | null;
  l: string | null;
  p: string | null;
  ppl: string;
  odds: number;
  proof: string;
  net: string;
  t: string;
  ev: number;
}

function parseSharedReceipt(raw: string | null): SharedReceipt | null {
  if (!raw || raw.length > 4000) return null;
  try {
    const o = JSON.parse(raw) as Partial<SharedReceipt>;
    if (
      typeof o.no !== "string" ||
      typeof o.arg !== "string" ||
      typeof o.v !== "string" ||
      (o.k !== "PAYOUT" && o.k !== "REFUND")
    ) {
      return null;
    }
    return {
      no: o.no,
      arg: o.arg,
      v: o.v,
      k: o.k,
      w: typeof o.w === "string" ? o.w : null,
      l: typeof o.l === "string" ? o.l : null,
      p: typeof o.p === "string" ? o.p : null,
      ppl: typeof o.ppl === "string" ? o.ppl : "",
      odds: typeof o.odds === "number" && Number.isFinite(o.odds) ? o.odds : 50,
      proof: typeof o.proof === "string" ? o.proof : "—",
      net: typeof o.net === "string" ? o.net : "SOLANA",
      t: typeof o.t === "string" ? o.t : "",
      ev: typeof o.ev === "number" && Number.isFinite(o.ev) ? o.ev : 0,
    };
  } catch {
    return null;
  }
}

export default function ReceiptPage() {
  const { market: m, hydrated, chain, actions } = useMarket();

  /* The receipt never simply appears — it ASSEMBLES. Proof, evidence,
     verdict, hash, signatures, timeline: one by one, each section
     acknowledging the previous. Pacing emerges from the emotional
     language (pride), never from arbitrary timers. */
  const { visible: stage, spec, stageMs } = useReceiptAssembly(5);

  const receipt = m?.receipt ?? null;
  const rc = receipt?.chain ?? null;
  const proofCheck = chain.proof.result;

  /* Tamper evidence, demonstrated live. The FORGE A COPY affordance
     alters one field of the receipt content — flipping the verdict —
     and keeps the original proof, exactly like a forger would. The
     engine then recomputes the proof from the altered content and the
     mismatch is mathematical, not theatrical. Nothing is mocked. */
  const [forged, setForged] = useState<{ proof: string; expected: string } | null>(null);

  const forge = () => {
    if (!receipt) return;
    try {
      const o = JSON.parse(receipt.content) as {
        resolution?: { kind?: string; winnerId?: string | null };
        participants?: Array<{ id?: string }>;
      };
      const res = o.resolution;
      if (res) {
        if (res.kind === "PAYOUT") {
          res.kind = "REFUND";
          res.winnerId = null;
        } else {
          res.kind = "PAYOUT";
          res.winnerId = o.participants?.[0]?.id ?? null;
        }
      }
      const altered = JSON.stringify(o);
      const check = verifyReceipt({ ...receipt, content: altered });
      if (!check.ok) setForged({ proof: receipt.proof, expected: check.expected });
    } catch {
      setForged(null);
    }
  };

  // a receipt that arrived inside a share link, if any
  const [shared, setShared] = useState<SharedReceipt | null>(null);

  const networkLabel = rc
    ? rc.network === "development"
      ? "DEVELOPMENT · SIMULATED LEDGER"
      : `${rc.network.replace("mainnet-beta", "MAINNET BETA").toUpperCase()} · ${rc.adapter === "pmamm" ? "PM-AMM" : "ADAPTER"}`
    : null;
  const short = (s: string) => `${s.slice(0, 8)}…${s.slice(-4)}`;

  // absolute share link — client-only so hydration stays exact
  const [shareOrigin, setShareOrigin] = useState("");
  useEffect(() => {
    setShareOrigin(window.location.origin + "/receipt");
    /* A shared link arrives with its receipt on board (?r=…). The link
       is the explicit intent — it outranks whatever local engine state
       this browser happens to hold. */
    const params = new URLSearchParams(window.location.search);
    setShared(parseSharedReceipt(params.get("r")));
  }, []);

  /* ── The guest view: a receipt that traveled to this browser ── */
  if (shared) {
    const guestPayout = shared.k === "PAYOUT";
    return (
      <div className="relative mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="text-center"
        >
          <p className="label-micro">The Artifact · SHARED COPY</p>
        </motion.div>

        <div className="relative mt-10">
          <ConvergenceBurst active tone={guestPayout ? "gold" : "violet"} className="z-0" />
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.94, rotate: -1.2, filter: "blur(14px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, rotate: -0.6, filter: "blur(0px)" }}
            transition={{ duration: 1.1, ease: EASE }}
            className="receipt-cut relative z-10 mx-auto w-full max-w-[440px] rounded-t-[22px]"
            style={{
              background:
                "linear-gradient(168deg, rgba(24,24,30,0.92) 0%, rgba(12,12,15,0.94) 48%, rgba(17,17,22,0.92) 100%)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderBottom: "none",
              backdropFilter: "blur(26px)",
              boxShadow:
                "0 60px 120px -40px rgba(0,0,0,0.95), 0 0 70px -18px rgba(124,92,255,0.28), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
          >
            <div className="px-7 pb-14 pt-8 sm:px-9">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5">
                  <ReceiptGlyph className="h-5 w-5 text-violet-neon" />
                  <span className="font-mono text-[11px] tracking-[0.3em] text-white/60">
                    <span className="whitespace-nowrap">RECEIPT Nº {shared.no}</span>
                  </span>
                </span>
                <span className="font-mono text-[9px] tracking-[0.3em] text-white/50">
                  TRUTH ENGINE · SOLANA
                </span>
              </div>

              <div className="rule-dashed mt-5" />

              <h1 className="mt-6 font-display text-[20px] font-medium leading-snug tracking-tight text-white sm:text-[22px]">
                “{shared.arg}”
              </h1>

              <div className="mt-7 space-y-3.5">
                {shared.ppl && item(row("PARTICIPANTS", <span className="uppercase">{shared.ppl}</span>))}
                {item(row("LOCKED AT", <span className="text-violet-neon">YES {Math.round(shared.odds)}% · NO {100 - Math.round(shared.odds)}%</span>))}
                {item(row("EVIDENCE", <span>{shared.ev} SNAPSHOTS ON THE RECORD</span>))}
                {shared.t && item(row("TIMESTAMP", <span className="tnum">{shared.t}</span>))}
                {item(row("NETWORK", <span className={guestPayout ? "text-gold-soft/90" : "text-white/60"}>{shared.net}</span>))}
                {item(row("PROOF", <span className="text-violet-neon/90">{shared.proof}</span>))}
              </div>

              <div className="rule-dashed mt-7 pt-7">
                <p className="font-mono text-[10px] tracking-[0.3em] text-white/50">
                  {guestPayout ? "FINAL OUTCOME" : "FINAL DISPOSITION"}
                </p>
                <p
                  className={`mt-3 font-display text-[clamp(1.35rem,4.2vw,1.75rem)] font-semibold tracking-tight ${guestPayout ? "text-gold-soft" : "text-white"}`}
                  style={{
                    textShadow: guestPayout
                      ? "0 0 34px rgba(239,201,138,0.35)"
                      : "0 0 34px rgba(124,92,255,0.4)",
                  }}
                >
                  {guestPayout ? shared.v : "Refunded — no wrongful payout."}
                </p>
                {!guestPayout && shared.v && (
                  <p className="mt-2 font-mono text-[10px] tracking-[0.22em] text-white/50">{shared.v.toUpperCase()}</p>
                )}
              </div>

              <p className="mt-8 text-center font-mono text-[9px] leading-relaxed tracking-[0.22em] text-white/50">
                THIS COPY TRAVELED INSIDE THE LINK ITSELF · NO SERVER, NO DATABASE —
                THE PROOF HASH IS THE ARTIFACT
              </p>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.9, ease: EASE }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <GlowButton href="/wall" variant="primary" size="lg">
            Read the Wall
          </GlowButton>
          <GlowButton href="/create" variant="ghost" size="lg">
            Forge your own argument
          </GlowButton>
        </motion.div>
      </div>
    );
  }

  if (hydrated && !receipt) {
    // No receipt yet — the engine refuses to render a fake one.
    const cta = m && (m.status === "CREATED" || m.status === "DRAFT" || m.status === "NEGOTIATING" || m.status === "LOCKED")
      ? { href: "/negotiate", label: "Witness the negotiation" }
      : { href: "/resolve", label: "Take it to the resolution" };
    return (
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="glass-deep edge-glow rounded-[28px] p-10 text-center"
        >
          <p className="label-micro">The Artifact</p>
          <p className="mx-auto mt-5 max-w-[24ch] font-display text-[clamp(1.5rem,4vw,2.2rem)] font-semibold tracking-tight text-white">
            The receipt mints when truth settles.
          </p>
          <p className="mx-auto mt-4 max-w-md text-[14px] leading-relaxed text-white/60">
            {m
              ? `This market is ${m.status}. The receipt is generated only from a settled resolution — never sooner.`
              : "No market in flight. Forge an argument first."}
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <GlowButton href={cta.href} variant="primary" size="lg">
              {cta.label}
            </GlowButton>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32" aria-hidden>
        <div className="mx-auto h-[520px] max-w-[440px] animate-pulse rounded-[28px] bg-white/[0.025]" />
      </div>
    ); // pre-hydration skeleton — the artifact never pops in blank
  }

  const isPayout = receipt.outcome.kind === "PAYOUT";
  const [p0, p1] = receipt.participants;
  const modeLabel = receipt.finalOdds.mode === "FALLBACK_SEEDED" ? "SEEDED BY ENGINE" : "NEGOTIATED";

  return (
    <div className="relative mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="text-center"
      >
        <p className="label-micro">The Artifact · Screenshot-worthy by design</p>
      </motion.div>

      {/* ── The receipt object ── */}
      <div className="relative mt-10">
        <ConvergenceBurst active tone={isPayout ? "gold" : "violet"} className="z-0" />

        {/* stacked sheet behind — depth */}
        <motion.div
          initial={{ opacity: 0, y: 26, rotate: 2.4 }}
          animate={{ opacity: 1, y: 10, rotate: 2.4 }}
          transition={{ duration: 1, delay: 0.55, ease: EASE }}
          className="absolute inset-x-6 top-4 h-[86%] rounded-[28px]"
          style={{
            background: "rgba(255,255,255,0.028)",
            border: "1px solid rgba(255,255,255,0.06)",
            backdropFilter: "blur(10px)",
          }}
          aria-hidden
        />

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.94, rotate: -1.2, filter: "blur(14px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: -0.6, filter: "blur(0px)" }}
          transition={{ duration: 1.1, ease: EASE }}
          className="receipt-cut relative z-10 mx-auto w-full max-w-[440px] rounded-t-[22px]"
          style={{
            background:
              "linear-gradient(168deg, rgba(24,24,30,0.92) 0%, rgba(12,12,15,0.94) 48%, rgba(17,17,22,0.92) 100%)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderBottom: "none",
            backdropFilter: "blur(26px)",
            boxShadow: isPayout
              ? "0 60px 120px -40px rgba(0,0,0,0.95), 0 0 70px -18px rgba(124,92,255,0.22), inset 0 1px 0 rgba(255,255,255,0.08)"
              : "0 60px 120px -40px rgba(0,0,0,0.95), 0 0 70px -18px rgba(124,92,255,0.35), inset 0 1px 0 rgba(255,255,255,0.08)",
          }}
        >
          <div className="px-7 pb-14 pt-8 sm:px-9">
            {/* header — stage 1 */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={stage >= 1 ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: stageMs / 1000 * 0.3, ease: EASE }}
              className="flex items-center justify-between"
            >
              <span className="flex items-center gap-2.5">
                <ReceiptGlyph className="h-5 w-5 text-violet-neon" />
                <span className="font-mono text-[11px] tracking-[0.3em] text-white/60">
                  <span className="whitespace-nowrap">RECEIPT Nº {receipt.no}</span>
                </span>
              </span>
              <span className="font-mono text-[9px] tracking-[0.3em] text-white/50">
                TRUTH ENGINE · SOLANA
              </span>
            </motion.div>

            <motion.div
              initial={{ scaleX: 0 }}
              animate={stage >= 1 ? { scaleX: 1 } : {}}
              transition={{ duration: 0.9, delay: stageMs / 1000 * 0.6, ease: EASE }}
              className="rule-dashed mt-5 origin-left"
            />

            {/* argument — stage 2 — the receipt's headline */}
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={stage >= 2 ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, ease: EASE }}
              className="mt-6 font-display text-[20px] font-medium leading-snug tracking-tight text-white sm:text-[22px]"
            >
              “{receipt.argument}”
            </motion.h1>

            {/* metadata rows — stage 3, the proof acknowledges the claim */}
            <motion.div
              initial="hidden"
              animate={stage >= 3 ? "show" : "hidden"}
              variants={{ show: { transition: { staggerChildren: spec.stagger } } }}
              className="mt-7 space-y-3.5"
            >
              {item(row("PARTICIPANTS", <>{p0.name.toUpperCase()} · {p0.handle.toUpperCase()} <span className="text-white/35">vs</span> {p1.name.toUpperCase()} · {p1.handle.toUpperCase()}</>))}
              {item(row("INITIAL BELIEF", <span>YES {receipt.initialOdds.yes}% <span className="text-white/35">·</span> NO {receipt.initialOdds.no}%</span>))}
              {item(row("LOCKED AT", <span className="text-violet-neon">{receipt.finalOdds.yes}% · {modeLabel}</span>))}
              {item(row("STAKES", <span>{p0.stakeSOL.toFixed(2)} SOL EACH · COMMITMENT VAULT SEEDED</span>))}
              {item(row("EVIDENCE", <span>{receipt.evidence.count} SNAPSHOTS · {receipt.evidence.sources.join(" · ").toUpperCase() || "GENERIC SOURCES"}{m ? ` · QUORUM ${m.quorum.attested}/${m.quorum.required}` : ""}</span>))}
              {item(row("TIMESTAMP", <span className="tnum">{stampFmt(receipt.timestamp)}</span>))}
              {item(row("RESOLUTION", <span>{receipt.resolutionMethod.replace(/_/g, " ")}</span>))}
              {item(row("PROOF", <span className="text-violet-neon/90">{shortProof(receipt.proof)}</span>))}
              {/* ── Phase 3 · on-chain facts — same row language ── */}
              {rc && item(row("NETWORK", <span className={rc.network === "development" ? "text-white/60" : "text-gold-soft/90"}>{networkLabel}</span>))}
              {rc && item(row("SIGNATURE", <span className="tnum">
                {short(rc.transactionSignature)}
                {rc.explorerUrl && (
                  <>
                    {" · "}
                    <a
                      href={rc.explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-violet-neon/85 underline-offset-4 transition-colors hover:text-violet-neon hover:underline"
                    >
                      EXPLORER ↗
                    </a>
                  </>
                )}
              </span>))}
              {rc && item(row("MARKET ADDRESS", <span className="tnum">{short(rc.marketAddress)}</span>))}
              {rc?.settlementAddress && item(row("SETTLEMENT", <span className="tnum">{short(rc.settlementAddress)}</span>))}
              {rc && item(row("CONFIRMED", <span className="tnum">{stampFmt(new Date(rc.confirmationTime).toISOString())}</span>))}
              {rc && item(row("PROOF ID", <span className="tnum text-white/60">{rc.proofIdentifier}</span>))}
            </motion.div>

            {/* outcome — stage 4, the verdict lands with confidence */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={stage >= 4 ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, ease: EASE }}
              className="rule-dashed mt-7 pt-7"
            >
              <p className="font-mono text-[10px] tracking-[0.3em] text-white/50">
                {isPayout ? "FINAL OUTCOME" : "FINAL DISPOSITION"}
              </p>
              <p
                className={`mt-3 font-display text-[clamp(1.35rem,4.2vw,1.75rem)] font-semibold tracking-tight ${isPayout ? "text-gold-soft" : "text-white"}`}
                style={{
                  textShadow: isPayout
                    ? "0 0 34px rgba(239,201,138,0.35)"
                    : "0 0 34px rgba(124,92,255,0.4)",
                }}
              >
                {isPayout ? receipt.outcome.verdict : "Refunded — no wrongful payout."}
              </p>

              {isPayout && receipt.outcome.winner && receipt.outcome.loser ? (
                <>
                  {/* winner */}
                  <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-gold-soft/[0.06] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(239,201,138,0.28)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.3em] text-gold-soft/70">WINNER</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-gold-soft">
                        {receipt.outcome.winner.name} <span className="text-white/50">· {receipt.outcome.winner.handle}</span>
                      </p>
                    </div>
                    <p className="tnum font-mono text-[13px] text-gold-soft/90">
                      +{receipt.outcome.winner.payout}
                    </p>
                  </div>

                  {/* loser — honored, never humiliated */}
                  <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl bg-white/[0.03] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.3em] text-white/50">PAID THE TRUTH TAX</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-white/75">
                        {receipt.outcome.loser.name} <span className="text-white/35">· {receipt.outcome.loser.handle}</span>
                      </p>
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.22em] text-white/50">
                      RESPECT EARNED.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  {/* refund — the invariant, on the record */}
                  <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-violet-electric/[0.08] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(167,139,250,0.35)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.3em] text-violet-neon/80">SETTLEMENT</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-white/88">
                        None — the protocol declined to pay
                      </p>
                    </div>
                    <p className="font-mono text-[10px] tracking-[0.22em] text-violet-neon/80">
                      INVARIANT HELD
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl bg-white/[0.03] px-4 py-3.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.3em] text-white/50">BOTH PARTICIPANTS</p>
                      <p className="mt-1 font-display text-[15px] font-medium text-white/75">
                        {p0.name} & {p1.name}
                      </p>
                    </div>
                    <p className="tnum font-mono text-[10px] tracking-[0.22em] text-white/50">
                      {p0.stakeSOL.toFixed(2)} SOL EACH · RETURNED
                    </p>
                  </div>
                </>
              )}

              {/* stamp */}
              <div className="mt-7 flex items-center justify-between">
                {isPayout ? (
                  <ResolutionStamp text="VERIFIED" tone="gold" delay={2.0} />
                ) : (
                  <ResolutionStamp text="REFUNDED" tone="violet" delay={2.0} />
                )}
                <span className="font-mono text-[9px] tracking-[0.3em] text-white/50">
                  IMMUTABLE · PERMANENT
                </span>
              </div>

              {/* verify proof — three layers: hash + on-chain tx + market identity */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void actions.verifyProof()}
                  disabled={chain.proof.checking}
                  className="rounded-full bg-white/[0.05] px-4 py-2 font-mono text-[10px] tracking-[0.22em] text-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-all duration-400 hover:bg-white/[0.09] hover:text-white disabled:opacity-60"
                >
                  {chain.proof.checking ? "VERIFYING…" : proofCheck ? "RE-VERIFY" : rc && rc.network !== "development" ? "VERIFY PROOF ON-CHAIN" : "VERIFY PROOF"}
                </button>
                <div className="text-right">
                  {proofCheck && (
                    <span
                      className={`font-mono text-[10px] tracking-[0.22em] ${proofCheck.ok ? "text-gold-soft/90" : "text-danger-soft"}`}
                    >
                      {proofCheck.ok ? "PROOF VERIFIED · HASH + CHAIN + IDENTITY" : "VERIFICATION FAILED"}
                    </span>
                  )}
                  {proofCheck && (
                    <div className="mt-1.5 space-y-0.5 font-mono text-[9px] leading-relaxed tracking-[0.16em]">
                      <p className={proofCheck.receiptHashOk ? "text-white/50" : "text-danger-soft/80"}>
                        {proofCheck.receiptHashOk ? "✓ HASH MATCHES CONTENT" : "✗ HASH MISMATCH — RECEIPT TAMPERED"}
                      </p>
                      <p className={proofCheck.txOk ? "text-white/50" : "text-danger-soft/80"}>
                        {proofCheck.txOk
                          ? rc?.network === "development"
                            ? "✓ SETTLEMENT SEALED · SIMULATED LEDGER"
                            : "✓ SETTLEMENT TRANSACTION ON-CHAIN"
                          : "✗ SETTLEMENT TRANSACTION UNCONFIRMED"}
                      </p>
                      <p className={proofCheck.marketOk ? "text-white/50" : "text-danger-soft/80"}>
                        {proofCheck.marketOk ? "✓ MARKET IDENTITY MATCHED" : "✗ MARKET IDENTITY UNMATCHED"}
                      </p>
                      {!proofCheck.ok &&
                        proofCheck.reasons.slice(0, 3).map((r, i) => (
                          <p key={i} className="text-danger-soft/70">{r}</p>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* tamper evidence — forge a copy, watch the proof break */}
              <div className="mt-4 rounded-xl bg-white/[0.02] p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-mono text-[9px] tracking-[0.3em] text-white/50">
                    TAMPER EVIDENCE · ALTER THE CONTENT, THE PROOF BREAKS
                  </p>
                  <button
                    type="button"
                    onClick={forged ? () => setForged(null) : forge}
                    className="rounded-full bg-white/[0.05] px-4 py-2 font-mono text-[10px] tracking-[0.22em] text-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-all duration-400 hover:bg-white/[0.09] hover:text-white"
                  >
                    {forged ? "RESTORE ORIGINAL" : "FORGE A COPY"}
                  </button>
                </div>
                {forged && (
                  <div className="tnum mt-3 space-y-1 font-mono text-[9px] leading-relaxed tracking-[0.16em]">
                    <p className="text-white/60">
                      A FORGER FLIPPED THE VERDICT · PAYOUT ⇄ REFUND · ONE FIELD ALTERED
                    </p>
                    <p className="text-white/50">
                      COMMITTED {short(forged.proof)} · RECOMPUTED {short(forged.expected)}
                    </p>
                    <p className="text-danger-soft">✗ HASH MISMATCH — RECEIPT TAMPERED</p>
                  </div>
                )}
              </div>

              {/* barcode — the last mark of permanence */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={stage >= 4 ? { opacity: 1 } : {}}
                transition={{ duration: 0.8, delay: stageMs / 1000 * 1.2 }}
                className="mt-7 flex h-10 items-stretch gap-[3px] overflow-hidden"
                aria-hidden
              >
                {[3, 1, 2, 1, 4, 2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 1, 2, 4, 1, 3, 2, 1, 2, 3, 4, 1, 2, 1, 3, 2].map((wd, i) => (
                  <span
                    key={i}
                    className="rounded-[1px]"
                    style={{
                      width: wd,
                      background: `rgba(255,255,255,${0.14 + (i % 5) * 0.09})`,
                    }}
                  />
                ))}
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* ── Share row — stage 5, pride made shareable ── */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={stage >= 5 ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8, ease: EASE }}
        className="relative z-10 mt-10"
      >
        {/* ── Phase 4 · receipt sharing — social currency, additive only ── */}
        <ShareReceipt
          data={{
            no: receipt.no,
            argument: receipt.argument,
            verdict: isPayout ? receipt.outcome.verdict : "Refunded — no wrongful payout.",
            kind: isPayout ? "PAYOUT" : "REFUND",
            winner: isPayout ? receipt.outcome.winner?.name ?? null : null,
            loser: isPayout ? receipt.outcome.loser?.name ?? null : null,
            payout: isPayout ? receipt.outcome.winner?.payout ?? null : null,
            participantsLine: `${p0.name} ${p0.handle} vs ${p1.name} ${p1.handle}`,
            lockedOdds: receipt.finalOdds.yes,
            proofShort: shortProof(receipt.proof),
            networkLabel: rc
              ? rc.network === "development"
                ? "DEVELOPMENT · SIMULATED LEDGER"
                : `${rc.network.toUpperCase()} · SOLANA`
              : "TRUTH ENGINE · SOLANA",
            timestampLabel: stampFmt(receipt.timestamp),
            evidenceCount: receipt.evidence.count,
          }}
          shareUrlBase={shareOrigin}
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 2.55, ease: EASE }}
        className="relative z-10 mt-10 flex flex-col items-center gap-4"
      >
        <div className="flex flex-wrap items-center justify-center gap-4">
          <GlowButton href="/wall" variant={isPayout ? "gold" : "primary"} size="lg">
            Add it to the Wall
          </GlowButton>
          <GlowButton href="/create" variant="ghost" size="lg">
            Forge a new argument
          </GlowButton>
        </div>
        <p className="text-center font-mono text-[10px] tracking-[0.3em] text-white/50">
          RECEIPTS ARE PERMANENT. ARGUMENTS ARE NOT.
        </p>
      </motion.div>
    </div>
  );
}
