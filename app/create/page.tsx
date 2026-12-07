"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import GlassCard from "@/components/ui/GlassCard";
import GlowButton from "@/components/ui/GlowButton";
import ResolutionStamp from "@/components/ui/ResolutionStamp";
import { IconArrowRight, IconCheck } from "@/components/social/icons";
import { EASE } from "@/lib/motion";
import { DEMO } from "@/lib/data";
import { useMarket } from "@/lib/engine/store";
import { MAX_ARGUMENT_LENGTH } from "@/lib/engine/market";
import { QUARTERLY_SCENARIO } from "@/lib/engine/scenarios";

/* ── ARGUMENT CREATION ───────────────────────────────────────────────
   Not a form. A challenge, forged. The truth engine reads the
   argument, drafts the rules, mints the market, summons both sides.
   Phase 3: the forge mints the market via the ENGINE, then the MARKET
   ADAPTER anchors it — a real transaction when the pm-AMM adapter is
   configured, the simulated ledger otherwise. The screen is identical
   in demo mode; on a live chain the transaction stages appear in the
   same sequence language.                                           */

type Stage = "idle" | "reading" | "forged";

const EXAMPLES = [
  "Solana will flip Ethereum this year",
  QUARTERLY_SCENARIO.argument.replace(/\?$/, ""),
  "Bitcoin hits $150k before 2027",
  "Our goalkeeper saves this penalty",
];

export default function CreatePage() {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const { market, actions, chain } = useMarket();

  const forge = async (e?: FormEvent) => {
    e?.preventDefault();
    if (stage !== "idle") return;
    const trimmed = input.trim();
    if (!trimmed) {
      setError("The engine mints nothing from silence — name the disagreement.");
      return;
    }
    if (trimmed.length > MAX_ARGUMENT_LENGTH) {
      setError(`Keep the claim under ${MAX_ARGUMENT_LENGTH} characters — this one runs ${trimmed.length}.`);
      return;
    }
    setError(null);
    setStage("reading");
    // THE ENGINE MINTS · THE ADAPTER ANCHORS — resolves on success or
    // on a typed failure (local state stays valid either way).
    try {
      await actions.forge(trimmed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "The engine could not mint this argument — rephrase it and try again.",
      );
      setStage("idle");
      return;
    }
    window.setTimeout(() => setStage("forged"), 500);
  };

  const anchorSig = market?.chain?.signatures.create ?? null;
  const anchorFailed = chain.isLiveChain && chain.progress.error?.op === "create";
  const shortSig = (s: string) => `${s.slice(0, 8)}…${s.slice(-4)}`;

  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <motion.p
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="label-micro"
      >
        Step 01 — The Argument
      </motion.p>
      <motion.h1
        initial={{ opacity: 0, y: 22, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
        className="mt-4 font-display text-[clamp(1.8rem,5vw,2.9rem)] font-semibold tracking-[-0.02em] text-white"
      >
        What are you arguing about?
      </motion.h1>

      {/* ── The forge ── */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
        className="mt-10"
      >
        <GlassCard variant="edge" className="relative overflow-hidden p-6 sm:p-9">
          {/* engine orb */}
          <div className="flex items-center gap-4">
            <motion.span
              animate={
                stage === "reading"
                  ? { scale: [1, 1.15, 1], opacity: [0.85, 1, 0.85] }
                  : { scale: 1, opacity: 1 }
              }
              transition={
                stage === "reading"
                  ? { duration: 1.2, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0.6, ease: EASE }
              }
              className="relative grid h-11 w-11 place-items-center rounded-full"
              style={{
                background: "radial-gradient(circle at 32% 28%, #c9baff, #7c5cff 52%, #5a3fe0)",
                boxShadow:
                  "0 0 0 1px rgba(167,139,250,0.5), 0 0 30px 4px rgba(124,92,255,0.45)",
              }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white/90 shadow-[0_0_10px_2px_rgba(255,255,255,0.8)]" />
            </motion.span>
            <div>
              <p className="font-mono text-[10px] tracking-[0.3em] text-white/50">
                TRUTH ENGINE
              </p>
              <p className="font-display text-[14px] font-medium text-white/88">
                {stage === "idle"
                  ? "Listening."
                  : stage === "reading"
                  ? "Reading the argument…"
                  : "Market forged."}
              </p>
            </div>
          </div>

          <form onSubmit={forge} className="mt-7">
            <textarea
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(null);
              }}
              disabled={stage !== "idle"}
              rows={3}
              maxLength={MAX_ARGUMENT_LENGTH}
              aria-label="Your argument"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "forge-error" : undefined}
              placeholder={DEMO.argument}
              className="w-full resize-none rounded-2xl bg-white/[0.04] px-5 py-4 font-display text-[18px] leading-relaxed tracking-tight text-white placeholder:text-white/25 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] transition-all duration-500 focus:bg-white/[0.06] focus:shadow-[inset_0_0_0_1px_rgba(167,139,250,0.55)] focus:outline-none disabled:opacity-70 sm:text-[20px]"
            />
            {error && (
              <p
                id="forge-error"
                role="status"
                className="mt-3 font-mono text-[10px] tracking-[0.22em] text-danger-soft"
              >
                {error.toUpperCase()}
              </p>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((x) => (
                  <button
                    key={x}
                    type="button"
                    onClick={() => {
                      setInput(x);
                      if (error) setError(null);
                    }}
                    disabled={stage !== "idle"}
                    className="rounded-full bg-white/[0.045] px-3.5 py-1.5 font-mono text-[10px] tracking-wider text-white/50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] transition-all duration-400 hover:bg-white/[0.09] hover:text-white/88 disabled:opacity-50"
                  >
                    {x}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-4">
                {input.trim().length > 200 && (
                  <span
                    className={`tnum font-mono text-[10px] tracking-[0.22em] ${
                      input.trim().length > MAX_ARGUMENT_LENGTH - 40 ? "text-danger-soft/90" : "text-white/50"
                    }`}
                    aria-hidden
                  >
                    {MAX_ARGUMENT_LENGTH - input.trim().length} LEFT
                  </span>
                )}
                <GlowButton type="submit" onClick={() => forge()} disabled={stage !== "idle"}>
                  {stage === "idle" ? "Send it to the engine" : "Forging…"}
                </GlowButton>
              </div>
            </div>
          </form>

          {/* ── Engine sequence ── */}
          <AnimatePresence>
            {stage !== "idle" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-8"
              >
                <div className="rule-dashed pt-7">
                  <ol className="space-y-4 font-mono text-[12px]">
                    <SequenceRow
                      show
                      delay={0.15}
                      check
                    >
                      Argument detected.
                    </SequenceRow>
                    <SequenceRow show delay={0.7}>
                      Parsing claim · sourcing resolution rules
                    </SequenceRow>
                    {chain.isLiveChain && stage === "reading" && chain.progress.op === "create" && (
                      <SequenceRow show delay={0.95}>
                        {chain.progress.label ?? "Anchoring on-chain…"}
                        {chain.progress.signature ? ` · ${shortSig(chain.progress.signature)}` : ""}
                      </SequenceRow>
                    )}
                  </ol>

                  {/* resolution rule — drafted by the engine, not hardcoded */}
                  <AnimatePresence>
                    {stage === "forged" && (
                      <motion.div
                        initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.7, ease: EASE }}
                        className="mt-6 rounded-2xl bg-white/[0.035] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                      >
                        <p className="label-micro">Resolution Rules · Generated</p>
                        <p className="mt-3 text-[14px] leading-relaxed text-white/75">
                          {market?.rules ?? DEMO.resolutionRule}
                        </p>
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                          <span className="font-mono text-[11px] tracking-wider text-white/50">
                            Market minted ·{" "}
                            <span className="text-violet-neon">
                              <span className="whitespace-nowrap">RECEIPT Nº {market?.no ?? DEMO.no}</span>
                            </span>
                          </span>
                          <ResolutionStamp text="MARKET CREATED" tone="violet" delay={0.9} />
                        </div>

                        {/* ── Phase 3 · on-chain anchor fact (same language) ── */}
                        {chain.isLiveChain && (
                          <div className="mt-4 border-t border-dashed border-white/10 pt-4 font-mono text-[10px] tracking-[0.22em]">
                            {anchorFailed ? (
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <span className="text-danger-soft/90">
                                  ANCHOR PENDING · {chain.progress.error?.userMessage.toUpperCase()}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void actions.retryChain()}
                                  disabled={chain.busy}
                                  className="rounded-full bg-white/[0.06] px-3.5 py-1.5 text-[10px] tracking-[0.22em] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)] transition-all duration-300 hover:bg-white/[0.1] hover:text-white disabled:opacity-50"
                                >
                                  {chain.busy ? "ANCHORING…" : "RETRY ANCHOR"}
                                </button>
                              </div>
                            ) : anchorSig ? (
                              <span className="text-gold-soft/85">ANCHORED ON-CHAIN · {shortSig(anchorSig)}</span>
                            ) : (
                              <span className="text-white/50">ANCHORING…</span>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence>
                    {stage === "forged" && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.7, delay: 1.25, ease: EASE }}
                        className="mt-7 flex flex-wrap items-center justify-between gap-4"
                      >
                        <p className="font-display text-[15px] font-medium text-white/88">
                          {market
                            ? `${market.participants[0].name} and ${market.participants[1].name} summoned to the arena.`
                            : "Both sides summoned to the arena."}
                        </p>
                        <GlowButton href="/negotiate" variant="gold">
                          Enter the negotiation
                          <IconArrowRight className="h-3.5 w-3.5" />
                        </GlowButton>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </GlassCard>

        <p className="mt-6 text-center font-mono text-[10px] tracking-[0.3em] text-white/50">
          OR BROWSE{" "}
          <Link href="/wall" className="text-violet-neon/80 transition-colors hover:text-violet-neon">
            THE WALL
          </Link>{" "}
          — THE INTERNET'S MEMORY
        </p>
      </motion.div>
    </div>
  );
}

function SequenceRow({
  children,
  show,
  delay,
  check = false,
}: {
  children: React.ReactNode;
  show: boolean;
  delay: number;
  check?: boolean;
}) {
  return (
    <motion.li
      initial={{ opacity: 0, x: -10 }}
      animate={show ? { opacity: 1, x: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: EASE }}
      className="flex items-center gap-3 text-white/60"
    >
      <span
        className={`grid h-4 w-4 place-items-center rounded-full ${
          check
            ? "bg-violet-electric/25 text-violet-neon"
            : "bg-white/[0.07] text-white/50"
        }`}
      >
        <IconCheck className="h-2.5 w-2.5" />
      </span>
      {children}
    </motion.li>
  );
}
