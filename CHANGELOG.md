# Changelog

All notable changes to Receipts. This project follows a sprint-based
history: each phase was an audit-first pass where weaknesses were
found, fixed and re-verified before the next phase began.

## [0.5.0] — 2026-12-06 · OPERATION OBSIDIAN (final completion)

### Added
- Complete open-source documentation tree (`docs/`): architecture,
  system design, Truth Engine, refund invariant, motion intelligence,
  wallet architecture, adapter layer, social engine, security,
  performance, accessibility, testing, deployment, judge demo guide,
  developer guide, known limitations.
- Mermaid diagrams across the documentation: overall architecture,
  system boundaries, component hierarchy, folder structure, Truth
  Engine state machine, receipt lifecycle, verification pipeline,
  settlement sequence, guard-evaluation flow, motion data flow,
  atmosphere states, wallet connect/recovery flows, adapter swap,
  data flow, storage architecture, social activity flow, judge demo
  flow, error recovery.
- Root `README.md`, `LICENSE` (MIT), `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md`, `CHANGELOG.md`.
- `typecheck`, `test`, `test:engine`, `test:adapter` npm scripts
  (`tsc --noEmit`, engine suite, adapter suite).

### Verified (evidence, not assumption)
- `tsc --noEmit` exit 0.
- Engine tests: all passed, including refund-invariant and
  tampered-receipt-rejection paths.
- Adapter tests: all passed, including a live devnet RPC probe
  (solana-core 4.5.0-rc.1) and typed error mapping.
- `next build` exit 0 — 16/16 routes, 103 kB shared first-load JS.
- Static sweep: zero TODO/FIXME/console.log/ts-ignore in shipped code.
- Timer hygiene sweep: every interval registered has a matching
  cleanup; no leaking listeners.

## [0.4.0] — 2026-12-05 · OPERATION GOD MODE (gold master)

### Fixed
- HIGH: creation commitment now auto-anchors for any market path
  (first visit, post-reset) so `VERIFY PROOF ON-CHAIN` passes on
  judge-realistic routes — identity layer verified end-to-end.
- HIGH: negotiation slider no longer submits phantom offers from
  bare Space/Enter/Tab — only value-changing keys schedule a settle.
- MED: removed double tab stops on link CTAs (decorative wrappers
  get explicit `tabIndex={-1}`).
- LOW: verdict chamber no longer claims a lock that has not happened;
  profile bio agrees with profile stats.

## [0.3.0] — 2026-12-04 · Motion Intelligence Engine

### Added
- `lib/motion-intel`: the intelligence layer that decides when, why,
  how and how much the interface moves. Rule One: movement emerges
  from state, never timers. Six awareness channels (state, context,
  emotion, attention, performance, user).
- One rAF loop for the whole system; CSS custom properties written
  epsilon-gated; canvas sleeps when hidden; auto-degrade below 45 fps;
  battery-aware; `MotionConfig reducedMotion="user"` for the whole tree.

## [0.2.0] — 2026-12-03 · Adapter + social layer

### Added
- Market adapter factory: `DemoAdapter ↔ PmAmmAdapter` behind one
  interface, config-driven, lazily imported (demo mode never loads
  the Solana SDK). UI unchanged across the swap.
- Typed adapter errors with human messages; five-stage commit UX.
- Social layer: living world (crowd, comments, reactions, evidence
  cards), activity toasts, share-image generation, receipt sharing
  as a self-contained URL artifact (guest receipts).

## [0.1.0] — 2026-12-02 · Truth Engine + OLED system

### Added
- Truth Engine: typed state machine `DRAFT → … → RECEIPT_GENERATED`,
  append-only audited history, negotiation with counters and seeded
  fallback, guard ledger, refund invariant, immutable receipts with
  recomputable proofs and tamper detection.
- OLED design system: true-black surfaces, glass primitives,
  edge-glow hairlines, gold reserved for truth, one 1.5 px icon
  family, tabular numerals, reduced-motion kill-switches.
- Full screen set: landing, create, arena, resolution chamber,
  receipt artifact, wall, discover, market, profile, 404, error,
  empty, guest receipt, wallet picker.
