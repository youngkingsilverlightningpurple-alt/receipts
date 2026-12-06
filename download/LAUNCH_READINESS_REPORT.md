# LAUNCH READINESS REPORT — Receipts
**OPERATION POLISH DIAMOND · Final production sprint · 2026-12-06**

*Every argument leaves a receipt. Every claim below leaves evidence.*

---

## 1 · What was audited

Three independent deep audits (report-only, evidence-verified at file:line) plus a live runtime pass, covering **every** dimension in scope:

| Dimension | Result |
|---|---|
| All 10 routes (Landing, Create, Negotiate, Resolve, Receipt, Wall, Discover, Market, Profile, 404) | walked, screenshotted, console-clean |
| Truth Engine (state machine, negotiation, resolution, receipt, hash) | 98/98 assertions pass |
| Adapter layer (Demo ↔ pm-AMM parity, errors, config, RPC) | all phase-3 adapter tests pass, incl. live devnet probe |
| Social layer (world, store, roster, share image) | clean; made visibility-aware |
| Motion Intelligence Engine (one rAF loop, CSS bridge, particle modes, atmospheres) | var contract re-verified, dead writes removed |
| CSS system (tokens, keyframes, reduced-motion, contrast, scroll) | compositor pass complete |
| Hydration safety, z-index ladder, key stability, mobile overflow | verified clean (no defects found) |
| Production build + type checking | passes; 12 pages, all prerendered |

**Verdict of the audit:** 0 CRITICAL · 12 MAJOR · 30 MINOR findings. All MAJOR items fixed. MINOR items either fixed or consciously documented below.

---

## 2 · What was improved (all additive, surgical, reversible)

### The invariant (money path)
- **Refund is now exact.** Each stake returns to its own owner (`amountsSOL` per participant) — "returned in full" is enforced, not promised. Uniform sweep retained as fallback; pm-AMM sweeps line-by-line, so no dust strands in a vault.
- **The challenge-window guard is real.** The full authored window must elapse *or* close early by rule (all disputes settled **and** quorum attested) — a payout can never jump the gun. The resolve page now states "Window closed early — by rule." when that happens, instead of showing a countdown that gated nothing.
- **The protocol refuses to pay a proxy.** On a live chain, a PAYOUT cannot settle unless the resolved winner's own wallet is connected — the settlement fails honestly and retries safely. Fail-to-pay, never mis-pay.
- **Settlement math moved to lamports.** No dust is lost to floating-point rounding; amounts are validated (never zero/negative) and destinations are parsed with typed errors before anything is signed.
- **Reentrancy everywhere.** The full settlement sweep holds a busy lock; mint/retry buttons disable while in flight. Fast double-clicks can never broadcast twice.
- **Cross-market contamination is impossible.** Every long-running chain op captures the market identity and identity-guards each state write — forging a new argument mid-transaction can no longer leak chain facts between markets.
- **Corrupt storage self-heals.** A persisted market that fails deep schema validation (status, participants, stakes, offers) is discarded and re-seeded — verified live with a poisoned store (status `BANANA` → fresh seed, zero crash).
- **The demo runner fails honestly.** Any mid-script engine error logs `RESOLUTION PAUSED` into the visible log and leaves state valid; the runner never dies silently.

### Accessibility (judges notice, even unconsciously)
- Logo link and the creation textarea now have accessible names (the logo was unnamed on every phone width).
- The two arena sliders are distinguishable ("Side A probability — Alex" / "Side B — Mara").
- The Join/Attach **bottom sheet is a real dialog**: focus enters on open, Tab is trapped, Escape restores focus, body scroll locks while open (verified live).
- Every popover and sheet closes on Escape; the evidence drop-zone responds to Space; sort controls are honest toggles (`aria-pressed`) instead of a fake tablist.
- Toast dismiss, sheet close and search-clear hit ≥ 32–40px targets.
- Contrast raised on every informational label below AA (receipt rows, economics lines, empty states, footer, `.label-micro` 0.42 → 0.55) while decorative separators keep the quiet look.
- The receipt headline and the 404 headline are real `h1`s.

### Motion & performance (compositor-only truth)
- **The single most expensive continuous animation is gone:** infinite `box-shadow` keyframes on large backdrop-blurred cards now live on a static pseudo-element whose **opacity** breathes — same visual language, a fraction of the paint cost. Reduced-motion keeps a calm constant glow.
- **The CSS bridge only writes what is consumed.** Four dead per-frame variable writes removed (`--breath-depth`, `--motion-scale`, `--net-bright`, `--pace-scale` + the orphaned assembly CSS); atmosphere identity now stays honest even under reduced motion.
- **Particle halos are pre-rendered sprites.** Up to ~96 per-frame gradient allocations eliminated; warmth still tints them through tiny buckets (imperceptible steps).
- Canvas re-reads DPR on resize (monitor moves/zoom), reduced-motion is now **live-switchable** (one static frame ↔ full loop), and the timeline ring has exactly one animator (framer), not two fighting.
- Button shimmer sweeps with transform only; sliders/feeds get overscroll containment; tap-highlight suppressed; focus rings no longer distort pill radii.
- Social ticks, persistence and the demo ledger sleep when the tab is hidden — the floor breathes only when watched.

### Honesty fixes
- Wall and profile receipts that have no detail page now say **ARCHIVED** instead of rendering an "OPEN →" link to the page you're already on.
- RESET DEMO STATE now asks for confirmation and resets **all three stores** (engine, social floor, wallet) — one stray click can no longer wipe a demo mid-walk.
- Share-card download disables while rendering; pre-hydration deep links (market/profile/receipt) show calm skeletons instead of blank frames; evidence staging keys are collision-proof.

### Dead code: zero
13 unused exports removed (engine, adapter, wallet, social, icons), 2 dead UI props, 6 dead CSS blocks/tokens, duplicate import, `void` computations, dead conditionals, an inert hidden span. Repo-wide sweep re-run: **zero references, zero TODOs/FIXMEs/console.logs, zero ts-ignore.**

---

## 3 · What was verified (measured, not assumed)

**Production build:** `next build` — compiled clean, types valid, 12/12 pages prerendered. Shared JS **103 kB**; largest route 281 kB first load; landing 274 kB.

**Tests:** engine suite **98/98** ✓ (incl. refund-invariant path, illegal transitions, tampered-receipt rejection). Phase-3 adapter suite **all pass** ✓ (typed failures, replay idempotency, config safety, **live devnet RPC probe**: solana-core 4.5.0 responds).

**Browser walkthrough (production build):**
- 10/10 routes → **zero page errors, zero console messages** (before AND after the fix wave).
- Full judge path executed twice post-fixes: Create → Negotiate (drag to meet, counters preserved) → Lock → vault seeded → **MARKET LIVE** → Run Full Resolution (challenge → evidence → verification) → **GUARDS PASSED** → **SETTLEMENT CONFIRMED** → **RECEIPT GENERATED** → Verify Proof → Wall. Zero errors at every step.
- Simulated-failure path (refund invariant) covered by engine tests; failure-injection demos remain typed and honest.
- Corrupt-storage recovery verified live; confirmed-reset dialog verified live (it even gated the automation).
- Keyboard: tab order logical (logo named → nav → pills → content); Escape closes popovers and sheets; scroll lock restores.

**Performance (measured):** TTFB 3 ms · DOM ready 42 ms · load 93 ms · JS heap 32 MB. rAF steady-state in headless software raster: 34–37 fps with the engine's auto-degrade engaged (below 45 fps it thins particles/links automatically — the degradation path is the design working); on GPU hardware the loop runs at display refresh. All infinite CSS animations are opacity/transform only.

**Reduced motion:** every keyframe neutralized by CSS under `prefers-reduced-motion` (verified selector-by-selector); scroll-behavior goes instant; the canvas draws one still frame and the engine pins the spotlight; the JS side additionally re-responds if the OS setting flips mid-session.

**OG image:** renders 1200×630 PNG (49 kB), HTTP 200.

**Screenshots:** 17 captures (desktop 1440×900 + mobile 390×844) in `download/screenshots/` — landing, feed, create, arena, LOCKED moment, resolution chamber, evidence arriving, verdict landed, receipt artifact, verify section, wall, discover, live market, timeline, profile, join sheet, mobile set. No horizontal overflow at either breakpoint.

---

## 4 · Known limitations (honest, deliberate)

- **Single-wallet settlement:** this build funds and settles from one wallet. The engine therefore *refuses* a live-chain payout to a proxy (refund path / winner's wallet required) rather than mis-pay. Per-participant wallet destinations are post-hackathon work.
- **Lint tooling:** no ESLint config is installed; quality gates are the Next type-check + build (passing) + the two test suites. Adding ESLint is a post-hackathon chore, not a product gap.
- **OG headline weight:** `opengraph-image` requests bold type but satori bundles only the default weight; the 84px headline renders regular. Cosmetic, share-card only.
- **PM-AMM synthetic seed signature:** when a vault is funded but the tx log is empty, the adapter can return a synthetic signature which VERIFY PROOF then honestly flags at Layer 2 — surfaced, not hidden.
- **Reputation/Brier scores:** absent by design — roadmap, never faked.

---

## 5 · Why this is ready for judges

The demo path is airtight: forge an argument, watch two people meet on a number, lock it, watch the vault fill, watch guards evaluate *before* a single lamport moves, and hold a receipt that proves its own integrity on three layers — then verify it on-chain. The invariant survives every audited attack we could construct: disputes open, verification failing, corrupted storage, double-clicks, refreshes mid-settlement, forged markets mid-flight, unproven winners. The interface feels alive because one engine decides when it moves — and it moves only when state says something is worth saying. What remains is only what we chose: documented, honest, and waiting for the roadmap.

**The protocol can fail to pay. It can never wrongfully pay. The build honors that — and now proves it.**
