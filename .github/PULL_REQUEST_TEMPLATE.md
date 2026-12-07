<!--
Rule Zero applies: evidence before action.
State what you changed, then prove it. A PR that cannot verify
itself does not get merged.
-->

## What changed

<!-- One paragraph. The smallest correct fix beats the biggest clever one. -->

## Why

<!-- The problem, demonstrated: reproduction, screenshot, test, measurement. -->

## How it was verified

- [ ] `bun run typecheck` — tsc exits 0
- [ ] `bun run test` — engine + adapter suites pass
- [ ] `bun run build` — production build exits 0, 16/16 routes
- [ ] If motion changed: verified under `prefers-reduced-motion`
- [ ] If UI changed: verified keyboard-only and at 390 px viewport
- [ ] If settlement changed: added a failing-path test to `scripts/engine-test.ts`
- [ ] The refund invariant holds: nothing weakens a guard, fakes a
      settlement, or bypasses `transition()`

## Layering

<!-- Confirm the change crosses layers the right way: UI → stores → engine/adapter. -->
