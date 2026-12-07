# Testing

Receipts ships with two runnable integration suites that test the
*domain*, not the DOM: the Truth Engine lifecycle and the adapter
boundary. Plus a manual destructive-QA matrix that has been walked on
the production build.

## The suites

### 1 · Truth Engine (`scripts/engine-test.ts`)

Exercises every lifecycle path end to end, purely in domain code:

| Path | What it proves |
|---|---|
| A | negotiated agreement → payout receipt (canonical scenario) |
| B | negotiated agreement → payout receipt (quarterly scenario) |
| C | stalled negotiation → SEEDED FALLBACK → payout receipt |
| D | **verification failure → REFUND invariant — no wrongful payment** |
| E | guard ledger explicit; illegal transitions throw |
| F | receipt integrity: verification passes; tampering breaks the proof |
| G | custom argument, no verdict proposal → refund invariant holds; refund receipt mints and verifies |

Run: `bun run test:engine`. Current status: **ALL PASSED** — including
"tampered receipt FAILS verification" and "stakes returned in full".

### 2 · Adapter (`scripts/phase3-test.mts`)

Covers the chain boundary:

| Section | What it proves |
|---|---|
| H | receipt chain sealing — the proof commits to on-chain facts (content v2) |
| I | config rules — pmamm cannot run on development; demo default holds |
| J | PmAmmAdapter typed failures — wallet rejection, RPC failure, blockhash expiry, insufficient balance map to typed, human errors |
| K | **live RPC probe** — devnet reachable from this build (solana-core 4.5.0-rc.1); blockhash pipeline works |

Run: `bun run test:adapter`. Current status: **ALL PASSED**.

### 3 · Type + build gates

```bash
bun run typecheck   # tsc --noEmit — exit 0
bun run build       # next build — exit 0, 16/16 routes
```

### 4 · Design-token audit (`scripts/rc3_audit.py`)

A static sweep of `app/`, `components/` and `lib/` that extracts every
text-opacity tier, micro-label tracking value, transition duration,
radius, raw color and icon stroke width, then prints the inventory as
JSON. It is the regression guard behind the RC-3 ink system: if a
future change introduces a ninth opacity tier or an off-scale radius,
this script makes it impossible to miss.

```bash
bun run audit:tokens   # requires python3; read-only, exits 0
```

Expected invariants after RC-3 (documented in `app/globals.css`):

- `text-white` opacity tiers: exactly {25, 35, 50, 60, 75, 88} — the
  informational floor is /50; /35 and /25 never carry information.
- `tracking-[…em]` micro-label values: exactly {0.16, 0.22, 0.3} plus
  the one documented display exception (`0.12` on the probability-line
  numeral).
- `strokeWidth` inside `components/social/icons.tsx`: 50 × 1.5 with the
  five documented exceptions (3 × 1.3 inner detail, 2 × 1.4 brand glyph).
- Obsidian cards carve at one radius: `rounded-[28px]`, skeletons
  included.

## How to run everything

```bash
bun install
bun run test          # engine + adapter suites
bun run typecheck
bun run build
bun run audit:tokens  # design-system inventory (optional, python3)
```

Bun runs the `.ts` suites directly. (Node ≥ 22 can run them after
`npx tsc` compilation, but Bun is the supported runner.)

## The destructive-QA matrix (manual, walked on production build)

Every failure below was performed **on the production build** and
must recover gracefully. The gold-master + obsidian passes walked
these:

| Attack | Expected behavior | Verified |
|---|---|---|
| Spam-click CTAs / buttons | no double submits; pressed states acknowledge; ledger unchanged | yes |
| Rapid navigation across all routes | no console errors, no hydration warnings, motion language follows route | yes |
| Corrupt localStorage (invalid JSON / unknown status) | state discarded, canonical market re-seeded **with creation anchor** | yes |
| Reset demo state (footer) then full flow | verification still passes end-to-end | yes |
| Disconnect wallet mid-session | market on screen untouched; pill resets; one-tap reconnect offered | yes |
| Reject signature request | typed issue with human copy + retry; no wedge | yes |
| Settlement interrupted (reload mid-commit) | honest recovery path; no fake completed stage; `attachReceiptChain` completes later | yes |
| Offline (RPC down) | probe verdict `offline`; typed errors; demo keeps running | yes |
| Throttled CPU / network | engine auto-degrades below 45 fps; surfaces stay responsive | yes |
| Multiple tabs | config pill changes sync via storage events; no state fights | yes |
| Keyboard-only full flow | complete reachability; Escape everywhere; no traps | yes |
| Touch-only (coarse pointer) | 44 px targets; tap feedback | yes |
| Reduced motion | stillness mode, no broken frozen states | code-level (see note) |
| Guest receipt URL (shared artifact) | renders exact shared receipt, zero errors; malformed → honest state | yes |
| First visit straight to the arena | auto-anchored creation commitment; verification passes | yes |

Note on reduced-motion: verified in shipped code (CSS kill-switch +
`MotionConfig reducedMotion="user"` + engine stillness mode). The OS
media query itself was verified against full-page screenshot passes
taken during development, not in flaky snapshot tests; this sandbox's
CLI cannot emulate the OS media query live. Listed honestly in
[KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md).

## What the tests deliberately do NOT cover

- Pixel-perfect layout regression — verified manually via full-page
  screenshot passes during development, not in flaky snapshot tests.
- Browser-matrix automation — the destructive matrix is manual for
  hackathon scope; the suites cover the deterministic domain where
  automation pays.
- On-chain happy-path execution on mainnet — devnet is probed live;
  mainnet costs money and changes nothing in the code path.

## Adding tests

New domain behavior → extend `scripts/engine-test.ts` (pure
functions, no React needed). New adapter behavior → extend
`scripts/phase3-test.mts`. A settlement change without a
failing-path test will be rejected in review
([CONTRIBUTING.md](../CONTRIBUTING.md)).
