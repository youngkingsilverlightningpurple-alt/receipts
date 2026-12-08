"use client";

import Link from "next/link";
import { useState } from "react";
import { ReceiptGlyph } from "./ui/ReceiptCard";
import { BottomSheet } from "./social/Sheet";
import GlowButton from "./ui/GlowButton";
import { useMarket } from "@/lib/engine/store";
import { useSocial } from "@/lib/social/store";
import { useWallet } from "@/lib/wallet/wallet";

export default function SiteFooter() {
  const { actions } = useMarket();
  const { resetSocial } = useSocial();
  const { actions: walletActions } = useWallet();
  const [confirming, setConfirming] = useState(false);

  const wipe = () => {
    actions.reset();
    resetSocial();
    void walletActions.disconnect();
    setConfirming(false);
  };

  return (
    <footer className="relative z-10 mt-28 border-t border-white/[0.06]">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-5 py-12 text-center sm:px-8">
        <span className="grid h-10 w-10 place-items-center rounded-xl text-violet-neon/70"
          style={{
            background: "rgba(255,255,255,0.03)",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)",
          }}
        >
          <ReceiptGlyph className="h-5 w-5" />
        </span>
        <p className="font-display text-[15px] font-medium tracking-tight text-white/75">
          Every argument leaves a receipt.
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2" aria-label="Footer">
          {[
            { href: "/discover", label: "DISCOVER" },
            { href: "/wall", label: "THE WALL" },
            { href: "/profile/marabuilds", label: "PROFILES" },
            { href: "/create", label: "CREATE A RECEIPT" },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="touch-target flex items-center font-mono text-[9px] tracking-[0.3em] text-white/50 transition-colors duration-500 hover:text-violet-neon/80"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="label-micro">
          Receipts · Truth Engine v1.0.0 · Built on Solana · pm-AMM
        </p>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="touch-target flex items-center font-mono text-[9px] tracking-[0.3em] text-white/50 transition-colors duration-500 hover:text-violet-neon/70"
        >
          RESET DEMO STATE
        </button>
      </div>

      {/* The room's own confirm — never an OS dialog. What it says is what happens. */}
      <BottomSheet open={confirming} onClose={() => setConfirming(false)} title="Reset demo state">
        <p className="text-[14px] leading-relaxed text-white/75">
          This clears the engine market, the social floor and the wallet session from this browser.
          Every receipt on the Wall is re-seeded; anything you forged goes back to the very first page.
        </p>
        <p className="mt-3 font-mono text-[10px] tracking-[0.22em] text-white/50">
          NO CHAIN STATE IS TOUCHED · THIS CANNOT BE UNDONE
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <GlowButton variant="ghost" size="md" onClick={() => setConfirming(false)}>
            Keep my state
          </GlowButton>
          <button
            type="button"
            onClick={wipe}
            className="inline-flex h-11 items-center justify-center gap-2.5 rounded-full bg-white/[0.04] px-6 font-sans text-[14px] font-medium tracking-tight text-danger-soft shadow-[inset_0_0_0_1px_rgba(255,107,107,0.35)] transition-all duration-500 hover:bg-white/[0.08] hover:shadow-[inset_0_0_0_1px_rgba(255,107,107,0.6)]"
          >
            Reset everything
          </button>
        </div>
      </BottomSheet>
    </footer>
  );
}
