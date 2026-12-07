"use client";

/* ── Chain pills · wallet + network chrome ────────────────────────────
   Phase 3 requirement: wallet status and network status are always
   visible; the DemoAdapter ↔ PmAmmAdapter swap is a configuration
   switch, not a redesign. These pills use the locked header language —
   mono uppercase, glass insets, violet/gold accents — nothing more.

   The market UI never touches this file; these are pure chrome.      */

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useWallet, switchConfiguration } from "@/lib/wallet/wallet";
import { IconWallet } from "@/components/social/icons";

function short(addr: string): string {
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

export default function ChainPills() {
  const wallet = useWallet();
  const [open, setOpen] = useState<"wallet" | "config" | "pick" | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const configBtnRef = useRef<HTMLButtonElement | null>(null);
  const walletBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastOpenerRef = useRef<"config" | "wallet" | null>(null);

  // close on outside click — and on Escape, from anywhere
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  /* Focus discipline: an opened popover receives focus; a closed one
     hands it back to the pill that opened it — keyboard never strands. */
  useEffect(() => {
    if (!open) {
      const active = document.activeElement as HTMLElement | null;
      if (active && wrapRef.current?.contains(active) && active.closest("[data-popover]")) {
        (lastOpenerRef.current === "config" ? configBtnRef : walletBtnRef).current?.focus({ preventScroll: true });
      }
      return;
    }
    const raf = requestAnimationFrame(() => {
      const panel = wrapRef.current?.querySelector<HTMLElement>(`[data-popover="${open}"]`);
      panel?.querySelector<HTMLElement>("button, [href]")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const live = wallet.adapterId === "pmamm";
  const netDot =
    wallet.networkStatus === "offline"
      ? "bg-danger-soft shadow-[0_0_10px_2px_rgba(255,107,107,0.6)]"
      : live
      ? "bg-gold-soft shadow-[0_0_10px_2px_rgba(239,201,138,0.6)]"
      : "bg-violet-neon shadow-[0_0_10px_2px_rgba(167,139,250,0.7)]";

  /* Below sm the wallet pill is a constant-width glyph — every state
     rides the ring color, the words live in the popover. The header
     never reflows mid-session, and nothing on a 390px floor is ever
     pushed past the viewport edge. */
  const walletGlyphTone =
    wallet.status === "error"
      ? "text-danger-soft"
      : wallet.status === "connected"
      ? "text-gold-soft"
      : "text-white/75";
  const walletStateLabel =
    wallet.status === "connected"
      ? "Wallet connected — open wallet options"
      : wallet.status === "connecting"
      ? "Connecting wallet"
      : wallet.status === "error"
      ? "Wallet connection failed — retry"
      : "Connect wallet";

  return (
    <div ref={wrapRef} className="relative flex items-center gap-2">
      {/* ── Network + adapter pill ── */}
      <button
        ref={configBtnRef}
        type="button"
        onClick={() => {
          lastOpenerRef.current = "config";
          setOpen((o) => (o === "config" ? null : "config"));
        }}
        className="touch-target flex min-h-[34px] items-center gap-2 rounded-full bg-white/[0.05] px-3 py-2 font-mono text-[10px] tracking-[0.22em] text-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-all duration-400 hover:text-white"
        aria-label="Switch market adapter and network"
        aria-haspopup="dialog"
        aria-expanded={open === "config"}
        aria-controls="pill-config"
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${netDot}`} />
        {/* chrome breathes with viewport: dot-only below sm, adapter from sm,
            full network label from lg — the popover always carries the words */}
        <span className="hidden sm:inline">{live ? "PM-AMM" : "DEMO"}</span>
        <span className="hidden text-white/50 lg:inline">{wallet.networkLabel}</span>
      </button>

      {/* ── Wallet pill ── */}
      <button
        ref={walletBtnRef}
        type="button"
        onClick={() => {
          lastOpenerRef.current = "wallet";
          if (wallet.status === "connected") setOpen((o) => (o === "wallet" ? null : "wallet"));
          else if (wallet.detected.length > 1) setOpen((o) => (o === "pick" ? null : "pick"));
          else void wallet.actions.connect();
        }}
        className={`touch-target flex min-h-[34px] shrink-0 items-center rounded-full px-3 sm:px-3.5 py-2 font-mono text-[10px] tracking-[0.22em] transition-all duration-400 ${
          wallet.status === "connected"
            ? "bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(239,201,138,0.35)]"
            : wallet.status === "error"
            ? "bg-white/[0.05] text-danger-soft shadow-[inset_0_0_0_1px_rgba(255,107,107,0.35)]"
            : "bg-white/[0.05] text-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] hover:text-white"
        }`}
        aria-live="polite"
        aria-label={walletStateLabel}
        aria-haspopup={wallet.status === "connected" || wallet.detected.length > 1 ? "dialog" : undefined}
        aria-expanded={open === "wallet" || open === "pick"}
        aria-controls={open === "wallet" ? "pill-wallet" : open === "pick" ? "pill-pick" : undefined}
      >
        {/* glyph chrome — below sm this IS the button (constant width) */}
        <span className="sm:hidden" aria-hidden>
          <IconWallet className={`h-3.5 w-3.5 ${walletGlyphTone}`} />
        </span>
        <span className="hidden sm:inline lg:hidden">
          {wallet.status === "connecting"
            ? "CONNECTING…"
            : wallet.status === "connected"
            ? short(wallet.address ?? "")
            : wallet.status === "error"
            ? "RETRY"
            : wallet.status === "disconnecting"
            ? "…"
            : "CONNECT"}
        </span>
        <span className="hidden lg:inline">
          {wallet.status === "connecting"
            ? "CONNECTING…"
            : wallet.status === "connected"
            ? `${short(wallet.address ?? "")}${wallet.balanceSOL !== null ? ` · ${wallet.balanceSOL.toFixed(2)} SOL` : ""}`
            : wallet.status === "error"
            ? "WALLET — RETRY"
            : wallet.status === "disconnecting"
            ? "DISCONNECTING…"
            : "CONNECT WALLET"}
        </span>
      </button>

      {/* ── Popovers ── */}
      <AnimatePresence>
        {open === "pick" && wallet.status !== "connected" && (
          <motion.div
            initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            transition={{ duration: 0.4, ease: EASE }}
            role="dialog"
            id="pill-pick"
            data-popover="pick"
            aria-label="Choose a wallet"
            className="absolute right-0 top-12 z-[65] w-[280px] rounded-2xl bg-obsidian/95 p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_30px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          >
            <p className="font-mono text-[9px] tracking-[0.3em] text-white/50">CONNECT · CHOOSE A WALLET</p>
            <div className="mt-3 space-y-1.5">
              {wallet.detected.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    setOpen(null);
                    void wallet.actions.connect(w.id);
                  }}
                  className="flex w-full items-center justify-between rounded-xl bg-white/[0.035] px-3 py-2.5 text-left shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] transition-all duration-300 hover:bg-white/[0.07]"
                >
                  <span className="font-mono text-[10px] tracking-[0.22em] text-white/75">{w.name.toUpperCase()}</span>
                  <span aria-hidden className="font-mono text-[10px] tracking-[0.22em] text-violet-neon/70">→</span>
                </button>
              ))}
            </div>
            <p className="mt-3 font-mono text-[9px] leading-relaxed tracking-[0.16em] text-white/60">
              DETECTED FROM YOUR BROWSER · ANY WALLET-STANDARD PROVIDER WORKS.
            </p>
          </motion.div>
        )}

        {open === "config" && (
          <motion.div
            initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            transition={{ duration: 0.4, ease: EASE }}
            role="dialog"
            id="pill-config"
            data-popover="config"
            aria-label="Market layer configuration"
            className="absolute right-0 top-12 z-[65] w-[280px] rounded-2xl bg-obsidian/95 p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_30px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          >
            <p className="font-mono text-[9px] tracking-[0.3em] text-white/50">MARKET LAYER · CONFIGURATION</p>
            <div className="mt-3 space-y-1.5">
              {[
                { adapter: "demo" as const, network: "development" as const, label: "SIMULATED LEDGER", sub: "no wallet · no fees · instant" },
                { adapter: "pmamm" as const, network: "devnet" as const, label: "PM-AMM · DEVNET", sub: "real transactions · airdrop SOL" },
                { adapter: "pmamm" as const, network: "mainnet-beta" as const, label: "PM-AMM · MAINNET", sub: "real SOL · bring your own stakes" },
              ].map((opt) => {
                const active =
                  opt.adapter === "demo"
                    ? wallet.adapterId === "demo"
                    : wallet.adapterId === "pmamm" &&
                      wallet.networkLabel === (opt.network === "devnet" ? "DEVNET" : "MAINNET BETA");
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => switchConfiguration({ adapter: opt.adapter, network: opt.network })}
                    className={`w-full rounded-xl px-3 py-2.5 text-left transition-all duration-300 ${
                      active
                        ? "bg-violet-electric/15 shadow-[inset_0_0_0_1px_rgba(167,139,250,0.45)]"
                        : "bg-white/[0.035] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] hover:bg-white/[0.07]"
                    }`}
                  >
                    <span className={`font-mono text-[10px] tracking-[0.22em] ${active ? "text-violet-neon" : "text-white/75"}`}>
                      {opt.label}
                    </span>
                    <span className="block font-mono text-[9px] tracking-[0.22em] text-white/50">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 font-mono text-[9px] leading-relaxed tracking-[0.16em] text-white/60">
              SWAPPING RELOADS THE APP. THE UI NEVER CHANGES — ONLY THE ENGINE BELOW IT.
            </p>
          </motion.div>
        )}

        {open === "wallet" && wallet.status === "connected" && (
          <motion.div
            initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            transition={{ duration: 0.4, ease: EASE }}
            role="dialog"
            id="pill-wallet"
            data-popover="wallet"
            aria-label="Wallet details"
            className="absolute right-0 top-12 z-[65] w-[280px] rounded-2xl bg-obsidian/95 p-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_30px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          >
            <p className="font-mono text-[9px] tracking-[0.3em] text-white/50">{(wallet.walletName ?? "WALLET").toUpperCase()}</p>
            <p className="tnum mt-2 break-all font-mono text-[11px] leading-relaxed text-white/75">{wallet.address}</p>
            <p className="tnum mt-1 font-mono text-[10px] tracking-[0.22em] text-gold-soft/90">
              {wallet.balanceSOL !== null ? `${wallet.balanceSOL.toFixed(4)} SOL` : "BALANCE SYNCING…"}
            </p>
            <p className="mt-2 font-mono text-[9px] tracking-[0.22em] text-white/50">
              NETWORK · {wallet.networkLabel} · {wallet.networkStatus.toUpperCase()}
            </p>
            {wallet.networkLabel === "DEVNET" && (
              <button
                type="button"
                onClick={() => void wallet.actions.requestDevnetAirdrop()}
                className="mt-3 w-full rounded-xl bg-white/[0.045] px-3 py-2 font-mono text-[10px] tracking-[0.22em] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] transition-all duration-300 hover:bg-white/[0.08] hover:text-white"
              >
                REQUEST 1 DEVNET SOL
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOpen(null);
                void wallet.actions.disconnect();
              }}
              className="mt-2 w-full rounded-xl bg-white/[0.045] px-3 py-2 font-mono text-[10px] tracking-[0.22em] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] transition-all duration-300 hover:bg-white/[0.08] hover:text-danger-soft"
            >
              DISCONNECT
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Graceful issue toast — human text only. Also covers the
             provider-side disconnect: the pill resets to idle, but the
             reason still surfaces with one-tap reconnect. ── */}
      <AnimatePresence>
        {wallet.issue && (wallet.status === "error" || wallet.issue.code === "WALLET_DISCONNECTED") && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="absolute right-0 top-12 z-[65] w-[280px] rounded-2xl bg-obsidian/95 p-4 shadow-[inset_0_0_0_1px_rgba(255,107,107,0.3),0_30px_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          >
            <p className="font-mono text-[9px] tracking-[0.3em] text-danger-soft/80">WALLET</p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/75">{wallet.issue.userMessage}</p>
            {wallet.issue.hint && (
              <p className="mt-1.5 text-[11px] leading-relaxed text-white/60">{wallet.issue.hint}</p>
            )}
            <div className="mt-3 flex gap-2">
              {wallet.issue.retryable !== false && (
                <button
                  type="button"
                  onClick={() => void wallet.actions.retryLast()}
                  className="flex-1 rounded-xl bg-white/[0.06] px-3 py-2 font-mono text-[10px] tracking-[0.22em] text-white/75 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] hover:bg-white/[0.1]"
                >
                  RETRY
                </button>
              )}
              <button
                type="button"
                onClick={() => wallet.actions.clearIssue()}
                className="flex-1 rounded-xl bg-white/[0.03] px-3 py-2 font-mono text-[10px] tracking-[0.22em] text-white/50 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.07)] hover:text-white/75"
              >
                DISMISS
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
