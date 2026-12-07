# Contributing to Receipts

First: this repository passed a gold-master audit before going public.
Every folder and file was made to justify its existence. Please keep it
that way.

## The house rules

1. **Rule Zero — evidence first.** Never fix what you have not measured.
   Reproduce, verify, then change; after changing, re-verify. "It looks
   fine" is not evidence.
2. **The layering is law.** UI → stores → engine/adapter. React
   components never import blockchain code. The Motion Intelligence
   layer *observes* app state and never mutates it. If your change
   crosses a layer the wrong way, redesign the change, not the layers.
3. **The refund invariant outranks everything.** The protocol can fail
   to pay; it can never wrongfully pay. Any change that weakens a guard,
   fakes a settlement, or shortcuts the state machine will be rejected.
4. **No redesigns in small pull requests.** Visual language changes go
   through the design tokens in `app/globals.css` and the icon family in
   `components/social/icons.tsx` — one source of truth each.
5. **State transitions are typed.** Every market lifecycle change goes
   through `transition()` in `lib/engine/stateMachine.ts`. Illegal
   transitions throw; do not add a bypass.

## Before you open a pull request

```bash
bun run typecheck     # tsc --noEmit must exit 0
bun run test          # engine + adapter suites must pass
bun run build         # production build must exit 0
```

If your change touches motion, verify under **prefers-reduced-motion**.
If it touches UI, verify keyboard-only navigation and the 390 px mobile
viewport. If it touches settlement, add a failing-path test to
`scripts/engine-test.ts`.

## What makes a change acceptable

* A real problem, demonstrated (screenshot, reproduction, test).
* The smallest correct fix.
* Comments that say *why*, not *what*.
* New exports have a reason to exist; dead exports get deleted, not
  commented out.

## Commit style

Conventional commits, short, imperative, honest: `fix: negotiation
slider no longer submits offers on bare Space`, `docs: wallet
architecture diagram`, `perf: gate CSS var writes behind epsilon`.

## Where to ask

Open an issue with the reproduction and the evidence. Claims without
reproduction get questions, not merges.
