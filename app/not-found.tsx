import GlowButton from "@/components/ui/GlowButton";

/* ── 404 · the world never breaks ────────────────────────────────────
   A wrong URL is a dead end everywhere else on the internet. Here it
   is simply an argument that never happened. Same dark, same glass,
   same voice — the room absorbs the mistake.                           */

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 pb-16 pt-40 sm:px-8">
      <div className="glass-deep edge-glow rounded-[28px] p-10 text-center sm:p-14">
        <p className="label-micro">404 · Off the record</p>
        <h1 className="mx-auto mt-5 max-w-[26ch] font-display text-[clamp(1.5rem,4vw,2.2rem)] font-semibold tracking-tight text-white">
          This page never left a receipt.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[13.5px] leading-relaxed text-white/55">
          The argument you&rsquo;re looking for isn&rsquo;t on the floor — but every
          verdict ever reached is, kept permanently on the Wall.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <GlowButton href="/" variant="primary" size="lg">
            Back to the floor
          </GlowButton>
          <GlowButton href="/wall" variant="ghost" size="lg">
            Read the Wall
          </GlowButton>
        </div>
        <p className="mt-8 font-mono text-[9.5px] tracking-[0.3em] text-white/45">
          EVERY ARGUMENT LEAVES A RECEIPT · EVEN THE MISSING ONES LEAVE A LESSON
        </p>
      </div>
    </div>
  );
}
