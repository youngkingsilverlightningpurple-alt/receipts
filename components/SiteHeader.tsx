"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReceiptGlyph } from "./ui/ReceiptCard";
import ChainPills from "./ChainPills";

/* ── Site header ─────────────────────────────────────────────────────
   Quiet glass bar. The product speaks; chrome stays out of the way.
   Phase 3: wallet + network pills join the nav — same language.      */

const links = [
  { href: "/discover", label: "Discover" },
  { href: "/wall", label: "The Wall" },
  { href: "/negotiate", label: "The Arena" },
];

export default function SiteHeader() {
  const path = usePathname();
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-8"
        style={{
          background:
            "linear-gradient(180deg, rgba(5,5,5,0.72), rgba(5,5,5,0.28) 80%, transparent)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
        }}
      >
        <Link href="/" aria-label="Receipts — home" className="group flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-violet-neon transition-all duration-500 group-hover:text-gold-soft"
            style={{
              background: "linear-gradient(150deg, rgba(124,92,255,0.22), rgba(255,255,255,0.04))",
              boxShadow: "inset 0 0 0 1px rgba(167,139,250,0.4), 0 8px 24px -10px rgba(124,92,255,0.6)",
            }}
          >
            <ReceiptGlyph className="h-4.5 w-4.5" />
          </span>
          <span className="hidden font-display text-[17px] font-semibold tracking-tight text-white sm:inline">
            Receipts
          </span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-0.5 sm:gap-2">
          {links.map((l) => {
            const active = path === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`touch-target flex min-h-[36px] items-center whitespace-nowrap rounded-full px-2.5 py-2 font-mono text-[9px] tracking-[0.16em] uppercase transition-all duration-400 sm:px-3 sm:text-[10px] sm:tracking-[0.22em] lg:px-4 lg:tracking-[0.22em] ${
                  active
                    ? "bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]"
                    : "text-white/50 hover:bg-white/[0.05] hover:text-white/88"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
          <ChainPills />
          <Link
            href="/create"
            className="btn-primary-bg ml-2 hidden rounded-full px-5 py-2 font-mono text-[10px] tracking-[0.22em] uppercase text-white shadow-[0_0_0_1px_rgba(167,139,250,0.4),0_8px_26px_-8px_rgba(124,92,255,0.6)] transition-all duration-400 min-h-[36px] lg:block"
          >
            Create a Receipt
          </Link>
        </nav>
      </div>
    </header>
  );
}
