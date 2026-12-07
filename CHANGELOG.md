# Changelog

All notable changes to Receipts. This project follows a sprint-based
history: each phase was an audit-first pass where weaknesses were
found, fixed and re-verified before the next phase began.

## [0.7.0] — 2026-12-06 · RC-1 (hostile review + visual perfection pass)

Panel-perspective review (Stripe/Vercel-grade engineering, Apple-grade
interface review, protocol research, accessibility, security). Rule
Zero held: every change below was reproduced, verified, fixed,
rebuilt and retested.

### Fixed
- HIGH: a blank or whitespace-only argument minted a market — the
  store silently substituted the canonical scenario for empty input.
  The engine now rejects blank and >280-character claims with a typed
  `MarketError` (tested in the engine suite §G0); the create form
  surfaces an honest inline error, shows a live character counter
  near the cap, and hard-caps the textarea. Nothing mints from
  silence.
- HIGH: profile meta row ("3.4K FOLLOWERS · 188 FOLLOWING") overflowed
  the card on mobile (flex children cannot wrap); text now wraps
  naturally. The Markets-created card now spans both mobile columns so
  the accuracy ring never clips the neighboring stat.
- LOW: hero eyebrow claimed "LIVE ON SOLANA" in a build whose default
  adapter is a simulated ledger — now "BUILT ON SOLANA".

### Claims softened (wording now true in demo *and* live modes)
- Wall strip: "EVERY VERDICT ON-CHAIN" → "EVERY VERDICT SEALED & AUDITED".
- Evidence badge: "VERIFIED ON-CHAIN" → "VERIFIED & ARCHIVED" (the
  engine guard's own language); submission stage "ANCHORING ON-CHAIN…"
  → "ANCHORING PROOF…".
- Timeline node "Immutable · permanent · on-chain" → "proof-sealed";
  evidence toast "verified on-chain" → "added to the record".
- Receipt verify button and settlement layer line are network-aware:
  on-chain wording appears only when the receipt is actually anchored
  on devnet/mainnet; the simulated ledger says so.
- Custom-market resolution rule: "archived on-chain" → "archived and
  verifiable".

### Typography & contrast (measured, not guessed)
- WCAG math against `#050505`: white/45 = 4.46:1 (fails AA by a
  hair), white/40 = 3.71:1. All informational text raised to a
  /50 floor (5.30:1); reading copy and helper sentences to /55-/60
  (6.3-7.3:1); future-stage labels, captions, guard details, footer
  and toast metadata included. Pure decoration (separators, handles'
  icons, placeholder hints) intentionally stays quiet. Hierarchy
  remains four tiers: 88 / 75 / 60 / 50.

### Visual system
- **Avatar system rewritten**: letter-in-circle monograms replaced by
  deterministic geometric identity seals — a mirrored 4×4 grid of
  quarter-discs, discs and dots derived from the handle's hash (2
  bits primitive + 2 bits orientation per cell, whole-seal rotation),
  tinted by the locked OLED tone family with woven per-cell depth.
  Same handle always wears the same mark, server and client render
  identical output (pure hash math — hydration-safe), and no two
  participants of a market look alike.

### Documentation
- Root `SECURITY.md` (GitHub security-policy convention) + README row.
- `docs/SECURITY.md`: new "Replay, double settlement and expiry"
  matrix (cites adapter-suite sections §D/§E/§J) and a security-model
  diagram mapping each threat to its defense.
- `docs/REFUND_INVARIANT.md`: challenge-protocol sequence diagram
  (bond → open → upheld/dismissed → window guard).
- `docs/DEPLOYMENT.md`: build-and-deploy pipeline diagram (counts
  match the build output: 7 static content routes, 2 dynamic).
- Docs now carry 27 Mermaid diagrams across 10 files; zero broken
  relative links across README and `docs/`.

### Verified (evidence, not assumption)
- `tsc --noEmit` exit 0; production build exit 0; engine suite (now
  with §G0 input-guard tests) and adapter suite all pass, including
  the live devnet probe.
- Route sweep: 200 on all real surfaces (static + dynamic), honest
  404 elsewhere.
- Browser matrix: empty input, whitespace-only, emoji and RTL
  arguments (RTL renders and mints cleanly), corrupt `localStorage`
  (re-seeds, zero errors), malformed guest-receipt link (honest empty
  state), offline load and recovery, Reset Demo State (reseeds 44
  receipts), full forge → mint path after the new guards.
- Mobile walkthrough at 390×844 verified after the layout fixes.
- Measured: FCP ≈ 272 ms, CLS = 0.0076, shared first-load JS 103 kB,
  fonts `display: swap` with latin subsets, zero bitmap payloads,
  zero `dangerouslySetInnerHTML`.
- Wallet layer re-audited: 8 named injected providers + generic
  `window.solana` fallback + Wallet-Standard registration event with
  real listener cleanup — no provider is privileged.

### Note on a false alarm worth keeping
A production "GLITCH · CONTAINED" screen on `/profile/[handle]` was
diagnosed (via an instrumented rebuild) as a stale-server artifact of
this workspace: `next start` had failed with `EADDRINUSE`, leaving a
pre-rebuild process serving old chunk manifests. The product was
correct on a clean process; the incident is recorded because the
error boundary handled it exactly as designed.

## [0.6.0] — 2026-12-06 · RC-0 (release-candidate zero)

Release-manager pass: review from every stakeholder perspective
(hackathon judge, Solana protocol engineer, senior frontend,
accessibility, open-source maintainer, first-time visitor); fix only
verified issues; no new features.

### Fixed
- HIGH: the git repository shipped its entire `.next/` build output
  (254 files), a machine-specific `.env`, `dev.log`,
  `tsconfig.tsbuildinfo` and workspace debris (`download/`,
  `tool-results/`). Untracked all of it; the repo goes from 492 to
  ~110 tracked files of source, tests and documentation.
- LOW: sandbox-only session scripts (`lockdown-*.py/.html`,
  `verify-docs.py`) and a byte-identical duplicate of the adapter test
  (`scripts/phase3-test.ts`) removed — `scripts/` now contains exactly
  the two documented suites.
- LOW: `.env.example` added documenting every `NEXT_PUBLIC` variable
  the code reads (`SITE_URL`, `RECEIPTS_ADAPTER`, `RECEIPTS_NETWORK`,
  `SOLANA_RPC_URL`, `DEMO_FAILURES`); no secrets required for demo.
- LOW: `docs/TESTING.md` referenced screenshot evidence by
  workspace-local paths; wording now describes the verification without
  depending on paths absent from a fresh clone.

### Verified (evidence, not assumption)
- `tsc --noEmit` exit 0; `next build` exit 0 (16/16 routes); engine +
  adapter suites pass, including the live devnet probe.
- Every route and static surface probed over HTTP: 200 on real routes
  (including dynamic `/market/[id]`, `/profile/[handle]`), honest 404
  elsewhere.
- Full judge path driven in a real browser (create → forge → negotiate
  → meet → lock), wallet picker without any installed wallet (graceful
  "no wallet detected" state), zero console errors or page errors on
  all nine routes.
- Listener hygiene re-audited per file: every registration has a
  matching teardown (the one apparent imbalance in `pmamm.ts` is two
  exclusive branches assigning one guarded handle).
- A11y spot-verified in code: skip link, global `:focus-visible`,
  `role="dialog"` + `aria-modal` + Escape on every overlay,
  `aria-expanded` triggers, `aria-live="polite"` toasts, tabular
  numerals, reduced-motion kill-switches.
- Markdown link integrity: 0 broken relative links across README and
  `docs/`; 24 Mermaid diagrams across 9 documents.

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
