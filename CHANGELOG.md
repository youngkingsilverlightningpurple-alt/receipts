# Changelog

All notable changes to Receipts. This project follows a sprint-based
history: each phase was an audit-first pass where weaknesses were
found, fixed and re-verified before the next phase began.

## [1.0.0] — 2026-12-07 · Gold Master (first public release)

Release engineering, not features: the product was frozen, the
repository was audited for everything a first-time visitor could see,
and every change below was verified against the running pipeline.

### Found and fixed (with evidence)
- **`.env` was tracked in git.** It was ignored since RC-3, but it
  had been committed *before* the ignore rule and tracking survives
  ignore rules. Its only variable was a dead `DATABASE_URL`
  (`file:` URL pointing at a local sandbox path, zero references in
  the codebase). Untracked from the index; `.env.example` documents
  the five real variables.
- **`scripts/rc3_audit.py` was dead on every clone.** It hardcoded
  the original author's sandbox root, so `bun run audit:tokens`
  audited nothing for anyone else. Root is now derived from the
  script's own location; verified working from an unrelated working
  directory (73 files, 17,466 LOC).
- **Root `SECURITY.md` carried a broken link** (`../../issues` from
  the repository root resolves outside the repo, and GitHub has no
  reliable root-relative syntax for app routes — verified against
  github/markup#1502). The link became plain text; the sentence reads
  the same and nothing dangles.
- **`CONTRIBUTING.md` commit examples** said `Fix:` / `Docs:` while
  the actual history uses conventional commits (`fix:`, `docs:`,
  `chore:`). Examples now match reality.

### GitHub readiness
- New: issue templates (bug report, feature proposal) and a pull
  request template, written in the house voice — Rule Zero, the
  layering rules and the refund invariant are part of the forms.
- New: `.nvmrc` (Node 22) and `vercel.json` shipping the three safe
  hardening headers from `docs/DEPLOYMENT.md` (`X-Content-Type-Options`,
  `Referrer-Policy`, `Permissions-Policy`). CSP stays documented-only:
  its `connect-src` must name the RPC origin, and the origin is
  runtime-configurable — a static CSP could break custom RPC.
- `package.json` version promoted `0.1.0 → 1.0.0`.

### Judge experience package (launch rehearsal, FINAL ASCENSION)
- `WHY_RECEIPTS.md`: the timeless essay — why disagreement needs a
  trustworthy ending, and why negotiation, evidence, receipts,
  Solana, now.
- Judge package in `docs/`: the 90-second demo script, the timed
  180-second judge walkthrough, the architecture one pager, the
  printable judge cheat sheet, the ten-question judge FAQ, the
  15/30/60-second elevator pitches, and the deck narration
  (`docs/DECK.md`).
- Launch assets in `assets/`: GitHub social preview (1280×640),
  static OG preview (1200×630), README hero, feature comparison,
  architecture diagram, four route thumbnails from the running
  production build, and twelve rendered deck slides — one OLED
  visual language, gold reserved for truth and proof.
- README: hero image, production screenshot strip, judge-package
  documentation rows, and a "start here for judges" pointer.

### Verified (evidence, not assumption)
- `tsc --noEmit` exit 0; engine suite and adapter suite pass,
  including the live devnet RPC probe (`solana-core 4.5.0-rc.1`).
- Production build exit 0, 16/16 routes; bundle byte-identical to the
  pre-release baseline (shared first-load JS 103 kB, landing
  5.34 kB) — release changes touch zero product bytes.
- Full production-server route sweep, desktop and mobile, zero
  console errors, zero page errors (see the release report).
- Secret scan across all tracked files: no keys, no tokens, no
  mnemonics; the one pattern hit is the Solana placeholder-address
  convention (`VaultAddr111…`) in the adapter test suite.
- Zero duplicate files by content hash; zero TODO/FIXME/debug code
  in shipped sources.

## [0.9.0] — 2026-12-07 · RC-3 (god mode polish — the design system becomes law)

Rule Zero held: every claim below was measured on the running
production build before the change and re-measured after. Where
evidence contradicted the initial suspicion, the suspicion was
dropped — two candidate defects (a "wrapped" percent sign, "broken"
safe-area classes) were disproven at byte level and NOT "fixed".

### Design system — drift removed, scales become law
- Ink tiers consolidated: the codebase shipped **17** different
  `text-white/*` brightness tiers while the docs claimed a four-tier
  hierarchy. All 91 off-scale instances are now consolidated into
  exactly six documented tiers — `/88` headings and names, `/75`
  strong body and data, `/60` body, `/50` muted meta (the
  informational floor, 5.30:1 on obsidian, WCAG AA), `/35` faint
  icons, `/25` ghost glyphs — with the brand wordmark promoted to
  pure white. Nothing informational sits below `/50`; `/35` and `/25`
  never carry information. The scale is documented at the top of
  `app/globals.css` and enforced by the new audit script.
- Micro-label tracking consolidated: **10** ad-hoc tracking values
  (0.06–0.34 em) collapsed to three canonical ones — `0.16em` inline
  metadata, `0.22em` data labels and chips, `0.3em` kickers (170
  instances). The one display exception (the probability-line
  numeral at `0.12em`) is documented, not accidental. `label-micro`
  joins the `0.3em` tier and now sits exactly on the `/50` floor.
- Transition durations consolidated: one-offs (0.28 / 0.35 / 0.45 /
  0.55 / 0.75 / 0.85 s, `duration-1000`) normalized onto the canonical
  scale {0.3 0.4 0.5 0.6 0.7 0.8 0.9 1.1 1.4}; ambient loops keep the
  Motion Intelligence bases (1.2 / 1.6 / 2.2 s). 23 instances touched,
  motion feel preserved.
- Card radius unified: hero surfaces carved at `rounded-[30px]` while
  every other obsidian card used `rounded-[28px]` — and the receipt
  skeleton (`rounded-[22px]`) did not match the card it became
  (`rounded-[28px]`). One radius now: 28 px everywhere, skeletons
  included. `rounded-lg` outlier folded into `rounded-md`.

### Brand voice
- The Verdict Chamber's primary CTA said "The market is in
  negotiation" — a status sentence wearing a button. It now reads
  "Witness the negotiation", the same phrase and the same destination
  as the receipt artifact's CTA: one journey step, one sentence.

### Typography
- Three labels sat below the 9 px micro standard at `text-[8px]`
  (profile accuracy ring caption, market LEADING/challenge chips);
  all bumped to 9 px.
- Truth Engine orb gradient end-stop unified (`#4d33c8` → `#5a3fe0`),
  so the forge orb and the probability slider thumb now share one
  violet recipe.

### Repository — open-source hygiene
- `.gitignore` actually only covered two entries (the RC-0 record
  overstated it). It now covers toolchain output (`.next/`,
  `*.tsbuildinfo`), environment files (`.env` — previously one
  `git add .` away from being committed), logs, editor state, and
  workspace-local artifacts. `docs/RC2_REPORT.md` — which was never
  tracked — is now in the repository, and `package-lock.json` is
  untracked because Bun is the canonical toolchain (README documents
  `bun install`); npm installs keep their lockfile locally.
- `scripts/` reduced to the two documented test suites plus the new
  audit tool; three RC-2 report-generator scripts with hardcoded
  sandbox paths and a one-off migration script were removed.
- New: `scripts/rc3_audit.py` (`bun run audit:tokens`) — the static
  design-token inventory that makes the ink/tracking/radius/stroke
  scales verifiable, documented in `docs/TESTING.md`.

### Verified (evidence, not assumption)
- `tsc --noEmit` exit 0; production build exit 0 (16/16 routes);
  engine suite and adapter suite pass, including the live devnet
  probe.
- Bundle: shared first-load JS unchanged at 103 kB; every touched
  route shrank (landing 5.35→5.34 kB, create 5.25→5.23 kB,
  market 10.3→10.2 kB, receipt 10.1→10.0 kB, resolve 8.74→8.72 kB,
  profile 6.89→6.86 kB). Local paint timing: FCP ≈ 320 ms on `/`,
  transfer ≈ 15–16 KB per route (localhost measurement, no network
  latency — cited as relative, not field numbers).
- Route sweep and full walkthrough on the final build: zero console
  errors, zero page errors, desktop (1440×900) and mobile (390×844).
- Keyboard-only negotiation on the final build: 15× ArrowLeft / 10×
  ArrowRight, meet-point fires, "Lock it in" enables. Escape closes
  the reset sheet and restores focus to the trigger. Skip link is
  the first Tab stop. Slider ARIA labels intact.
- Screenshots: `download/RC3_before_after.png` (before/after
  composites for `/wall` and `/market/[id]`).
- Honest negative results, kept out of the changelog's "Fixed": the
  "44 %" percent-sign wrap was a screenshot-aliasing artifact (DOM
  measurement shows the glyph baseline-aligned beside the number);
  the "broken" `pb-[max(...)]` safe-area classes were a terminal-
  pipeline display artifact — byte-level inspection shows the source
  is correct. Both suspects were acquitted, not patched.

## [0.8.0] — 2026-12-07 · RC-2 (final elite pass — memorability, not correctness)

Hostile Demo-Day rehearsal: walk the product as a judge would, keep
what lands, destroy what leaks prototype energy. Rule Zero held —
every fix below was measured in the running build before and after.

### Fixed
- HIGH: identity system leaked. Two surfaces still rendered
  letter-in-circle monograms — `ReceiptCard` (landing floats + Wall)
  and `ParticipantBadge` (the Arena and the Verdict Chamber) drew
  `name.charAt(0)` marks, contradicting `docs/SOCIAL_ENGINE.md`'s
  "same handle → same face everywhere" and putting prototype-grade
  initials on the two screens judges see first. Both now render the
  canonical deterministic geometric seal from `social/Avatar.tsx`;
  Mara's seal is identical on her profile hero, in the arena, in the
  verdict chamber, on wall cards and landing floats.
- HIGH: seals escaped their boxes. Measured in the live DOM: 11
  avatars rendered 88–237 px wide where the spec is 24–48 px (the
  market-detail page showed a full-width mosaic of giant marks).
  Root cause: the Avatar root was `display:inline`, so the `h-6 w-6`
  utility classes never applied outside direct flex contexts and the
  inner SVG resolved `h-full w-full` against the containing block.
  Fix is structural, not cosmetic: the Avatar root is `inline-flex`
  and AvatarStack wrappers are `inline-flex`, so the mark can never
  outgrow its box in any parent. Post-fix measurement: 0 oversized
  seals across 127 measured marks on Discover and Market.

### Verified (evidence, not assumption)
- `tsc --noEmit` exit 0; production build exit 0 (16/16 routes);
  engine suite and adapter suite pass, including the live devnet probe.
- Full choreography driven in the browser on the production build:
  forge → negotiation → keyboard-only meet (arrows, ±10 tolerance) →
  LOCKED with TX signature → resolution console (challenge bond,
  evidence anchoring, quorum verification, GUARDS PASSED) → receipt
  minted → claimed → artifact page with signature, market/settlement
  addresses and honest "DEVELOPMENT · SIMULATED LEDGER" network row.
- Zero console errors and zero page errors on every visited route.
- Keyboard: meet-point lock activates from arrow keys alone; Escape
  closes the Reset Demo State sheet (focus trap code re-audited).
- Route sweep: 200 on all real surfaces including unknown market and
  unknown profile deep links (both land on branded, copy-complete
  empty states); honest 404 for everything else ("This page never
  left a receipt.").
- Mobile 390×844 re-walked after the identity fixes: hero scales,
  CTAs stack, journey chips wrap, nav condenses to glyph + links.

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
