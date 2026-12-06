# Performance

Budgets, mechanisms, and the measured state of this build. Every
number here comes from the production build on this machine; nothing
is aspirational.

## Measured baseline (production build, 2026-12-06)

| Metric | Value |
|---|---|
| Shared first-load JS | **103 kB** (all routes) |
| Largest route | `/market/[id]` 283 kB (lazy adapter + web3 chunk — loads only when used) |
| Routes | 16/16 prerendered or dynamic as designed |
| `next build` | exit 0 |
| `tsc --noEmit` | exit 0 |

The demo adapter's design is itself a performance decision: demo mode
never loads `@solana/web3.js`; the SDK chunk loads only when the
pmamm adapter is selected.

## The performance contract of the Motion Intelligence Engine

The most expensive part of any OLED UI is what it does *every frame*.
The engine's contract:

1. **ONE rAF loop for the entire system** — breath, attention, FPS,
   CSS variables. No timers, no second loop, no per-component
   intervals driving visuals.
2. **Compositor-only writes.** The CSS variables animate
   `opacity`, `transform`, and *static* `box-shadow` with
   opacity-only breathing. The old pulse animated box-shadow — a
   paint property — on large backdrop-filtered cards every frame; it
   now lives on a static pseudo-element whose **opacity** breathes.
   Same visual language, a fraction of the paint cost.
3. **Epsilon-gated writes.** Each CSS variable write is skipped when
   the value changed less than its epsilon (0.003 for glow/fog, 0.05
   for the spotlight), and the whole write batch runs at ~30 fps —
   the DOM is not touched 60×/s for sub-perceptual deltas.
4. **Only variables with real consumers are written.** Breath depth,
   motion scale and link brightness are consumed by the canvas via a
   mutable ref, not CSS — writing them would be dead weight every
   frame.
5. **React re-renders only on discrete identity changes** —
   `useSyncExternalStore` with an equality gate; FPS is binned to
   deciles before comparison so a continuously-changing number never
   thrashes consumers.
6. **The room sleeps when unseen.** `document.hidden` → the loop
   early-returns (fps accounting continues cheaply), the canvas
   sleeps, the engine goes quiet.
7. **Auto-degrade.** Below 45 fps for >2 s, `perfScale` eases toward
   0.55 (particle density, glow) and recovers above 55 fps.
   Battery-aware: below 25% and discharging ⇒ 0.6 global scale.

## Canvas discipline

`AnimatedBackground` (the one canvas):

- DPR capped at 2 (no 3× phone renders);
- particle density follows the motion language and perf scale;
- the render loop stops when the tab hides;
- pointer/scroll listeners are `{ passive: true }`.

## React discipline

- `FeedCard` is `memo`ized — a feed of many cards re-renders only
  the card whose world entry actually changed.
- Both stores hydrate after first paint behind `hydrated` flags; no
  hydration mismatches, no fabricated server values.
- Route code is split by the App Router; the Solana SDK is a lazy
  chunk; `next/dynamic` covers the adapter.
- Timers: three world-tick intervals + per-toast timers, all with
  cleanup (OBSIDIAN sweep: every `setInterval` has a matching
  `clearInterval`; the battery poll clears on unmount).
- Event listeners in effects all have remove-return cleanup; the
  wallet layer's standard-wrapped listeners use a WeakMap so
  `removeListener` is real.

## Loading feel

- Fonts: `next/font` with `display: swap` (Inter, Space Grotesk,
  IBM Plex Mono) — no FOUT flash unstyled, no external font requests.
- Product surfaces (`/`, `/wall`, `/discover`, `/receipt`, manifest,
  robots, sitemap, OG image) are all prerendered and served as
  static — the app appears instantly.
- skeletons and staged assembly (`useReceiptAssembly`) communicate
  progress with intent, not spinners.

## What was removed in audits (evidence of the method)

- The box-shadow pulse (above) — the single largest paint offender.
- Per-frame CSS writes for variables without consumers.
- Phantom `tabindex=0` wrappers (framer-motion injection) — also an
  a11y fix, see [ACCESSIBILITY.md](ACCESSIBILITY.md).
- `will-change` is used only where compositing is real (breath
  layer), never sprayed.

## Verification you can run

```bash
bun run build          # shared JS table — compare 103 kB
bun run typecheck      # zero-cost correctness gate
bun run test           # engine + adapter suites
```

Then in a browser: DevTools → Performance — the only continuously
running work with the tab visible is the one rAF loop + one canvas;
with the tab hidden, both go silent.
