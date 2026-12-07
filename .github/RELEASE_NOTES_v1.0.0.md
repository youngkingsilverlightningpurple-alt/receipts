# Receipts v1.0.0 — Gold Master

**Every argument leaves a receipt.**

Receipts turns disagreements into markets on Solana. Two people argue,
the argument becomes a market, both sides negotiate the odds, stakes
enter a commitment vault, and the Truth Engine — a state machine with
a named guard ledger — decides whether the market pays. The outcome
mints as an immutable, verifiable, shareable receipt.

> The refund invariant: **the protocol can fail to pay. It can never
> wrongfully pay.** If any guard fails, every stake returns to its
> owner in full. A refund is a success of the invariant, not an error
> state.

## What problem does it solve?

Internet arguments die one of two ways: everyone forgets, or everyone
remembers a version that never happened. Receipts makes the ending
undeniable — the disagreement, the odds, the evidence and the verdict
are frozen into a content-hashed artifact whose proof recomputes from
its content. Tamper with the receipt and verification breaks.

## How it works

1. **Two people disagree.** A market is forged from the argument.
2. **They negotiate the odds.** Real counters, real concessions, a
   hard cap of two counter-offers per side; if negotiation stalls, the
   seeded fallback is honest and recorded (`FALLBACK_SEEDED`).
3. **Stakes enter a commitment vault.** The five-stage commit runs
   with operation-accurate labels; the vault address shows before
   publish; the LOCKED line carries the transaction signature.
4. **The Truth Engine resolves it.** Evidence, challenges with bonds,
   quorum attestation — then four named guards. Only an all-guards-pass
   payout can mint; anything else refunds per-owner.
5. **A receipt mints.** Canonical JSON, deterministic proof, on-chain
   settlement facts, a 1200×630 share card. The artifact travels.

## Architecture in one paragraph

React 19 + Next 15 (App Router, static-first) render a UI that talks
only to two stores: the **Truth Engine** (`lib/engine`) — a pure,
typed state machine `DRAFT → CREATED → NEGOTIATING → LOCKED → LIVE →
RESOLVING → RESOLVED → RECEIPT_GENERATED`, illegal transitions throw —
and the **Social layer** (`lib/social`). A **Motion Intelligence
engine** (`lib/motion-intel`) observes state and one rAF loop writes
atmosphere as CSS custom properties; motion emerges from state, never
from timers. The **wallet layer** (`lib/wallet`) speaks the
injected-provider standard plus Wallet Standard v1 (Phantom, Solflare,
Backpack, Glow, Nightly, Coinbase, Trust, OKX + any standard wallet),
and the **adapter factory** (`lib/adapter`) swaps
`DemoAdapter ↔ PmAmmAdapter` behind one interface. Nothing in the UI
imports blockchain code. Five-minute version:
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Features

- **Truth Engine** — pure TypeScript FSM, append-only history, guard
  ledger, refund invariant enforced at every settlement path
- **Content-sealed receipts** — deterministic proof recomputes from
  receipt content; tamper detection; honesty note for the hash
- **Demo mode** — deterministic in-memory ledger, realistic
  counterparties, live odds drift; zero secrets, no wallet required
- **Devnet execution** — same UI, real chain: `pmamm` adapter behind
  one interface; refuses to run on a synthetic ledger by design
- **Negotiation protocol** — openings, capped counters, meet-point,
  seeded fallback; keyboard-first (arrow bursts commit one offer)
- **Living social layer** — crowd joins, evidence cards, challenges,
  discussion, activity toasts, share cards
- **Motion Intelligence** — one rAF loop, atmospheres from state,
  `prefers-reduced-motion` honored end to end
- **OLED design system** — true-black surfaces, gold reserved for
  truth and verified outcomes, six ink tiers, one radius, integer
  type scale, tabular numerals on every volatile number

## Screens

| Route | What it is |
|---|---|
| `/` | Landing — the live floor |
| `/create` | Forge a market from an argument |
| `/negotiate` | The Arena — odds negotiation |
| `/resolve` | Resolution chamber — evidence, guards, verdict |
| `/receipt` | The receipt artifact — verify, copy proof, share |
| `/wall` | The receipt wall — every settled argument |
| `/discover` | Find markets by heat, category, stake |
| `/market/[id]` | A living market — join, watch, discuss |
| `/profile/[handle]` | A trader's record |

## Verified at release (evidence, not assumption)

- `tsc --noEmit` exit 0; engine suite + adapter suite pass, including
  the live devnet RPC probe
- Production build exit 0, 16/16 routes, shared first-load JS 103 kB
- Full route sweep: 16 surfaces 200, unknown routes 404; zero console
  errors, zero page errors on desktop and mobile viewports
- Keyboard-only journey certified: focus → arrow burst → offer →
  meet-point → `Enter` → LOCKED → auto-commit → LIVE
- Dialog contract verified: `role="dialog"`, `aria-modal`, Escape
  closes, focus restored to trigger; skip link is the first Tab stop
- No horizontal overflow at 390×844 on every swept route
- Wallet path honest when no provider exists: typed failure, retry
  affordance, demo continues without one

## Demo

No install, no wallet: `bun install && bun run dev`, open
`http://localhost:3000`. The product boots in demo mode on a
deterministic in-memory ledger. The three-minute walkthrough lives in
[docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md).

## Documentation

Every subsystem is documented with diagrams in [docs/](docs/):
architecture, system design, Truth Engine, refund invariant, motion
intelligence, wallet architecture, adapter layer, social engine,
security, performance, accessibility, testing, deployment,
known limitations.

## Roadmap

- Mainnet-beta adapter behind the same interface (the guard ledger
  and refund invariant are adapter-agnostic)
- Signature-backed identity replacing the deterministic content-hash
  proof (already signature-shaped for a drop-in swap)
- Offline-first receipts via a service worker
- Receipt wall galleries as shareable collections

## Known limitations

Honest list in [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md):
the demo escrow keypair lives in `localStorage`; audit-grade
signatures are not implemented; sybil resistance is out of scope;
live-chain payouts **refuse by design** when the winner's identity
cannot be proved — the refund path is the honest settlement.

## License

[MIT](LICENSE) — see also [CONTRIBUTING.md](CONTRIBUTING.md) for the
house rules: evidence first, the layering is law, the refund
invariant outranks everything.
