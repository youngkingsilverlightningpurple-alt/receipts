import { ReceiptGlyph } from "./ui/ReceiptCard";

export default function SiteFooter() {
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
        <p className="label-micro">
          Receipts · Truth Engine v0.1 · Built on Solana · pm-AMM
        </p>
      </div>
    </footer>
  );
}
