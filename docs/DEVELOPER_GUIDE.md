# Developer Guide

How the repository is organized, the conventions that hold it
together, and how to extend it without breaking the architecture.

## Prerequisites

- Node 20+ (Next 15) — for dev/build/start.
- Bun ≥ 1 — for the test suites (runs `.ts` directly).
- No database, no external services.

## The three laws (from CONTRIBUTING.md, expanded)

1. **UI → stores → engine/adapter. Never sideways.**
   - `components/**` may import from `lib/engine/store`, `lib/social/store`,
     `lib/wallet/wallet`, `lib/motion-intel/engine` — nothing deeper.
   - `lib/engine/*` (except `store.tsx`) is pure domain code: no React,
     no `window`, no I/O.
   - No component ever imports `lib/adapter/*` or `@solana/web3.js`.
2. **Every state transition goes through `transition()`.** If you
   need a new edge in the lifecycle, add it to the `TRANSITIONS`
   table in `stateMachine.ts` and write the test that exercises it.
   Never set `market.status` directly.
3. **The motion engine observes; it never mutates.** New motion
   behavior = new *language* values or a new intent kind in
   `lib/motion-intel/presets.ts` — not a `setTimeout` in a component.

## Repo map (with the "why")

| Path | Why it exists |
|---|---|
| `app/` | Routes, metadata, static conventions. Pages compose components; no domain logic lives here. |
| `app/globals.css` | The design system's single source: tokens, glass tiers, edge glow, CTA inks, motion CSS bridge, reduced-motion kill-switches. |
| `components/social/` | The living-world UI: feed, toasts, sheets, discussion, evidence, icons, share. |
| `components/ui/` | Design-system primitives (GlassCard, GlowButton, ReceiptCard, StatusIndicator, …). |
| `components/motion-intel/` | BreathRoot (the breathing layer), MotionDebugPanel (dev-only). |
| `lib/engine/` | Truth. `stateMachine.ts` · `negotiation.ts` · `resolution.ts` · `receipt.ts` · `market.ts` · `hash.ts` · `scenarios.ts` · `types.ts` · `store.tsx` (the only stateful file). |
| `lib/social/` | The crowd world: `roster.ts` (people), `world.ts` (selectors), `store.tsx` (state), `shareImage.ts` (cards), `types.ts`. |
| `lib/motion-intel/` | `engine.tsx` (the one loop + contexts), `presets.ts` (emotions/atmospheres/intents), `types.ts`. |
| `lib/wallet/` | All wallet logic. The only file that imports provider APIs. |
| `lib/adapter/` | The chain boundary: `types.ts` (contract), `errors.ts` (typed failures), `config.ts`, `index.ts` (factory), `demo.ts`, `pmamm.ts`, `rpc.ts`. |
| `scripts/` | Integration suites (`engine-test.ts`, `phase3-test.mts`). |
| `docs/` | This tree. Must match the code; update both together. |

## Common changes, done the right way

### New screen
Create `app/<route>/page.tsx`, compose from `components/ui` +
`components/social` primitives, read the stores. Add the route to
`app/sitemap.ts` and (if it should be findable) the header nav. The
design system arrives automatically via `globals.css` primitives.

### New motion behavior
Ask: *what state change should cause it?* If the answer is "time
passing", stop — that is a timer, and timers are banned. Add the
emotion/atmosphere mapping in `presets.ts`, consume via
`useIntent()`.

### New engine fact that must be provable later
Add it to the receipt's canonical content in `receipt.ts` — and bump
content version only if the shape changed (`v` field), keeping
backward compatibility in `verifyReceipt`.

### New adapter operation
1. Add the method to `MarketAdapter` (`types.ts`) with full DTOs.
2. Implement in `demo.ts` **and** `pmamm.ts` — the interface is only
   honest if both sides obey it.
3. Typed errors only (`AdapterError` codes in `errors.ts`); add the
   human copy there, not at the call site.

### New wallet
If it injects a provider: add its global to `detectWallets()`. If it
is Wallet-Standard only: it already works — verify via the
`wallet-standard:app-registered` late-injection path.

## Conventions

- **Comments say why.** Every non-obvious decision in this codebase
  carries its reasoning in place. Match that bar.
- **Tokens over values.** Colors/radii/shadows come from
  `globals.css` tokens or the documented palette constants; a new
  hex value in a component needs a reason (the three existing inline
  hexes are the canonical gold/violet ink constants).
- **One icon family.** All icons live in `components/social/icons.tsx`
  (1.5 px stroke, hand-drawn, one radius language). No emoji, no icon
  packs, no duplicated SVGs.
- **Type the failure.** Any error crossing a layer becomes a typed
  code + human message + hint + retryable. `UNKNOWN` exists so that
  even the untyped case has a voice.
- **Honest displays.** Any number shown must be derivable from state
  (array lengths, computed odds) — never decorative.

## Workflow

```bash
bun run dev          # http://localhost:3000
bun run typecheck    # must exit 0 before every commit
bun run test         # engine + adapter suites
bun run build        # production gate
```

Debug motion: `?motion=1` (or the localStorage flag) opens the debug
panel. Debug storage: the versioned keys are listed in
[SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) — corrupting them intentionally
is a legitimate way to test recovery.

## Extension paths that are explicitly designed-for

- **Real signatures over receipts**: swap `hash.ts`'s
  `signatureLike` for ed25519 — the content shape is already
  signature-shaped.
- **A real resolver**: implement `resolution.ts`'s guard interface
  against an oracle/quorum service; `finalize()` unchanged.
- **More wallets**: detection is a table; the adaptation layer is
  generic.
- **Program-backed escrow**: replace the demo escrow keypair behind
  `MarketAdapter` — the UI and engine never knew it existed.
