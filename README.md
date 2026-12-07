<p align="center">
  <img src="app/icon.svg" width="72" alt="Receipts glyph" />
</p>

<h1 align="center">Receipts</h1>

<p align="center">
  <strong>Every argument leaves a receipt.</strong><br/>
  Turn disagreements into markets. Prove who was right.<br/>
  An argument becomes a market, the market settles on truth,
  and the truth mints an <em>immutable, verifiable, shareable receipt</em>.
</p>

<p align="center">
  Solana · Perps &amp; Prediction Markets hackathon build<br/>
  Bounty track: <strong>PREDICT / pm-AMM</strong>
</p>

<p align="center">
  <img src="assets/hero.png" alt="Receipts — disagreement becomes verifiable truth" width="880" />
</p>

---

## Why this exists

Internet arguments die one of two ways: everyone forgets, or everyone
remembers a version that never happened. Receipts makes the ending
undeniable.

1. **Two people disagree.** A market is forged from the argument itself.
2. **They negotiate the odds.** Real counters, real concessions — the
   opening position is honest, the lock is mutual.
3. **Stakes enter a commitment vault.** Locked is locked.
4. **The Truth Engine resolves it.** Named, inspectable guards decide
   whether the market pays — and one law dominates everything:

> **The refund invariant — the protocol can fail to pay.
> It can never wrongfully pay.**

If any guard fails, every stake returns to its owner in full. A refund
is a *success* of the invariant, not an error state.

5. **A receipt mints.** Canonical JSON content, a deterministic proof
   that recomputes against the content (tamper it and verification
   breaks), on-chain settlement facts, and a share card — the artifact
   travels, the internet remembers.

## Quickstart

```bash
# install (Bun recommended; npm/pnpm work too)
bun install

# run the demo (http://localhost:3000)
bun run dev

# production build
bun run build && bun run start

# typecheck
bun run typecheck

# tests — Truth Engine lifecycle + adapter/verification suite
bun run test          # requires Bun (runs .ts directly)
```

The product boots in **demo mode**: a deterministic in-memory ledger with
realistic counterparties, live odds drift, evidence, challenges and
settlement — no wallet required. Connecting a wallet or switching the
adapter to `pmamm` moves execution onto **Solana devnet** without a
single UI change. See [`docs/ADAPTER_LAYER.md`](docs/ADAPTER_LAYER.md).

## The screens

| Route | What it is |
|---|---|
| `/` | Landing — the live floor: hero receipt, feed, wall preview |
| `/create` | Forge a market from an argument |
| `/negotiate` | The Arena — odds negotiation with counters and fallback |
| `/resolve` | Resolution chamber — evidence, challenges, quorum, guards |
| `/receipt` | The receipt artifact — verify, copy proof, share |
| `/wall` | The receipt wall — every settled argument, museum-grade |
| `/discover` | Find markets by heat, category, stake |
| `/market/[id]` | A living market — join, watch, discuss |
| `/profile/[handle]` | A trader's record — receipts, streaks, positions |

<p align="center">
  <img src="assets/thumbs/arena.jpg" alt="The Arena — odds negotiation" width="420" />&nbsp;
  <img src="assets/thumbs/chamber.jpg" alt="The resolution chamber — guards and the refund invariant" width="420" />
</p>
<p align="center">
  <img src="assets/thumbs/receipt.jpg" alt="The receipt — verify proof on-chain" width="420" />&nbsp;
  <img src="assets/thumbs/wall.jpg" alt="The receipt wall" width="420" />
</p>

## Architecture in one paragraph

React 19 + Next 15 (App Router, static-first) render a UI that talks
**only** to two stores: the **Truth Engine** (`lib/engine`) — a pure,
typed state machine `DRAFT → CREATED → NEGOTIATING → LOCKED → LIVE →
RESOLVING → RESOLVED → RECEIPT_GENERATED` with illegal transitions
throwing, append-only history, and the guard ledger that enforces the
refund invariant — and the **Social layer** (`lib/social`) — the living
world of crowds, comments, evidence cards and toasts. A **Motion
Intelligence Engine** (`lib/motion-intel`) observes both stores and one
rAF loop writes atmosphere (breath, attention, emotion) as CSS
custom properties — motion emerges from state, never from timers. The
**Wallet layer** (`lib/wallet`) speaks the injected-provider standard
plus Wallet Standard v1 (Phantom, Solflare, Backpack, Glow, Nightly,
Coinbase, Trust, OKX + any standard wallet), and the **adapter factory**
(`lib/adapter`) swaps `DemoAdapter ↔ PmAmmAdapter` behind one interface.
Nothing in the UI imports blockchain code.

The five-minute version: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Documentation

Every subsystem is documented, with diagrams, in [`docs/`](docs/).
Judges: start with the [cheat sheet](docs/JUDGE_CHEAT_SHEET.md) and
the [FAQ](docs/JUDGE_FAQ.md) — or just run the demo and try to forge
a receipt.

| Document | Contents |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | System map, layering, boundaries, component hierarchy |
| [System Design](docs/SYSTEM_DESIGN.md) | Data flow, storage, adapter swap, state ownership |
| [Truth Engine](docs/TRUTH_ENGINE.md) | State machine, negotiation, receipt minting, verification |
| [Refund Invariant](docs/REFUND_INVARIANT.md) | The guards, settlement math, why refunds are success |
| [Motion Intelligence](docs/MOTION_INTELLIGENCE.md) | Rule One, atmospheres, intents, performance contract |
| [Wallet Architecture](docs/WALLET_ARCHITECTURE.md) | Detection, Wallet Standard, reconnect, recovery |
| [Adapter Layer](docs/ADAPTER_LAYER.md) | Demo ↔ pm-AMM, typed errors, verification pipeline |
| [Social Engine](docs/SOCIAL_ENGINE.md) | Crowd world, evidence cards, toasts, share images |
| [Security](docs/SECURITY.md) | Threat model, receipt integrity, demo key honesty |
| [Security Policy](SECURITY.md) | How to report a vulnerability, scope, the no-warranty model |
| [Performance](docs/PERFORMANCE.md) | Budgets, one-writer engine, canvas sleeping, bundle |
| [Accessibility](docs/ACCESSIBILITY.md) | Keyboard paths, ARIA, reduced motion, touch targets |
| [Testing](docs/TESTING.md) | Test suites, QA matrix, how to run everything |
| [Deployment](docs/DEPLOYMENT.md) | Env vars, static output, config switching |
| [Judge Demo](docs/DEMO_GUIDE.md) | The 3-minute walkthrough judges should take |
| [Judge Demo — timed](docs/JUDGE_DEMO_180S.md) | The official 180-second walkthrough: every click, page, sentence, emotion |
| [90-Second Demo Script](docs/DEMO_SCRIPT_90S.md) | A TED-style demo, every click timed |
| [Judge Cheat Sheet](docs/JUDGE_CHEAT_SHEET.md) | Everything a judge needs, one printable page |
| [Judge FAQ](docs/JUDGE_FAQ.md) | The ten hardest questions, each answered in under sixty seconds |
| [Elevator Pitches](docs/PITCH.md) | 15s · 30s · 60s — one spine, three lengths |
| [Architecture One Pager](docs/ARCHITECTURE_ONE_PAGER.md) | The protocol in twenty seconds |
| [Why Receipts](WHY_RECEIPTS.md) | The timeless essay — why this exists, why now |
| [Presentation Deck](docs/DECK.md) | Twelve slides, one idea each |
| [Developer Guide](docs/DEVELOPER_GUIDE.md) | Repo layout, conventions, how to extend safely |
| [Known Limitations](docs/KNOWN_LIMITATIONS.md) | Honest list of what this build does not do |
| [Contributing](CONTRIBUTING.md) | How to propose changes; the house rules |
| [Code of Conduct](CODE_OF_CONDUCT.md) | Community standards |
| [Changelog](CHANGELOG.md) | What changed, in order |

## Repository layout

```
app/                    # routes (App Router) + metadata/OG/manifest
components/             # UI primitives, social layer, motion surfaces
lib/engine/             # Truth Engine: state machine, negotiation,
                        # resolution guards, receipt minting (pure TS)
lib/social/             # the living world: roster, markets, store
lib/motion-intel/       # the intelligence layer: presets + one rAF loop
lib/wallet/             # injected-provider + Wallet Standard support
lib/adapter/            # DemoAdapter / PmAmmAdapter behind one interface
scripts/                # integration test suites (run with Bun)
docs/                   # this documentation tree
```

## Design language

OLED true-black (`#050505`), electric violet for the living market,
**gold reserved for truth and verified outcomes only**. One glass
primitive, one icon family (1.5 px stroke, hand-drawn), tabular
numerals on every volatile number, integer type scale. The room
breathes at the pace the engine decides — intense markets breathe
faster, a verdict chamber goes quiet, a receipt hall glows warm.

## The honest parts

This is a hackathon build and [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md)
says exactly where the edges are: the demo escrow keypair lives in
`localStorage`, offline-first needs a service worker, and live-chain
payouts **refuse by design** when the winner's identity cannot be
proved — the refund path is the honest settlement, not a gap.

## License

[MIT](LICENSE) — see also [Contributing](CONTRIBUTING.md).
