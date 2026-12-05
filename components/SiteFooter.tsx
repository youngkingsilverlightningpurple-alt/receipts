"use client";

import Link from "next/link";
import { ReceiptGlyph } from "./ui/ReceiptCard";
import { useMarket } from "@/lib/engine/store";

export default function SiteFooter() {
  const { actions } = useMarket();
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
        <p className="font-display text-[15px] font-medium tracking-tight text-white/70">
          Every argument leaves a receipt.
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2" aria-label="Footer">
          {[
            { href: "/discover", label: "DISCOVER" },
            { href: "/wall", label: "THE WALL" },
            { href: "/profile/marabuilds", label: "PROFILES" },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="font-mono text-[9px] tracking-[0.3em] text-white/35 transition-colors duration-500 hover:text-violet-neon/80"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="label-micro">
          Receipts · Truth Engine v0.2 · Built on Solana · pm-AMM
        </p>
        <button
          type="button"
          onClick={() => actions.reset()}
          className="font-mono text-[9px] tracking-[0.3em] text-white/25 transition-colors duration-500 hover:text-violet-neon/70"
        >
          RESET DEMO STATE
        </button>
      </div>
    </footer>
  );
}
