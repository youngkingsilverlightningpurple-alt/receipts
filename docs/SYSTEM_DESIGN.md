# System Design

Where every kind of state lives, how data flows, what is persisted and
what is ephemeral — the ownership map of the system.

## State ownership

| Kind of state | Owner | Persistence | Lifetime |
|---|---|---|---|
| Market lifecycle, participants, stakes, evidence, guards, receipt | Truth Engine store (`lib/engine/store.tsx`) | `localStorage` (`receipts.demo.v1`, counter `…counter.v1`) — validated on load, corrupt state discarded | Session + reload |
| The living world: roster, feed markets, crowd, comments, reactions, activity stream | Social store (`lib/social/store.tsx`) | `localStorage` (social world keys) | Session + reload |
| Wallet session | `WalletProvider` | last-wallet id (`receipts.wallet.v1`) only | Tab session |
| Motion state (emotion, atmosphere, breath, attention) | Motion Intelligence | memory key `receipts.motion.memory.v1` (seen-elements only) | Tab session |
| Adapter/network config | `resolveConfig()` | override key (storage-event synced across tabs) | Until changed |
| In-flight chain progress | Truth Engine store (runtime field) | never persisted | Until settle/confirm/fail |
| Toasts, sheet/dialog open state | components | never | Ephemeral |

Ownership rules:

1. Two stores, one each for truth and life. Components combine their
   reads; they never mirror state into `useState` copies that can
   drift.
2. Ephemeral UI state stays in the component that shows it.
3. Anything persisted has a *versioned* key and a validation path on
   load (the storage-corruption story: invalid → discard → re-seed).

## Data flow — a join, from click to chain

```mermaid
flowchart TD
    J["User joins a market<br/>Join sheet (market page)"]
    J --> SS["Social store<br/>joinMarket() — crowd grows, toast fires"]
    SS --> MF["FeedMarket updated<br/>odds drift re-weights"]
    MF --> FC["FeedCard re-renders<br/>meter animates from state change"]
    J2["Negotiation offer"] --> ES["Engine store<br/>submitOffer → agree → LOCKED"]
    ES --> CV["commitToVault() — five-stage chain progress"]
    CV --> AD["MarketAdapter"]
    AD -->|"demo"| DL["deterministic ledger<br/>signatures simulated, addresses real-shaped"]
    AD -->|"pmamm"| SDK["pm-AMM SDK → Solana RPC"]
    DL --> CS["chain state attached to market<br/>signatures on the timeline"]
    SDK --> CS
    CS --> TL["Timeline · LOCKED line carries the tx signature"]
```

The same shape holds for settlement: `finalize()` decides (guards),
the adapter executes, the receipt re-freezes with chain facts
(`attachReceiptChain`), and verification recomputes everything.

## The adapter swap (zero UI change)

```mermaid
flowchart LR
    CFG["Config pill / storage override"] --> RC["resolveConfig()<br/>adapter · network · rpcUrl · program"]
    RC --> GA["getAdapter()<br/>cache keyed by config"]
    GA -->|"demo"| DA["DemoAdapter<br/>lazy import — Solana SDK never loads"]
    GA -->|"pmamm"| PA["PmAmmAdapter<br/>lazy import — SDK chunk loads here"]
    DA --> I["MarketAdapter interface"]
    PA --> I
    I --> ENG["Truth Engine store"]
```

Facts that matter:

- `getAdapter()` caches per exact config; `resetAdapter()` drops the
  cache (used by the config switch, then a reload re-resolves).
- `pmamm` refuses to run on the synthetic development network with a
  typed error — the config surface explains, it never silently fakes.
- Because both adapters satisfy one interface, the UI cannot tell
  them apart — that is the test of the abstraction, and the reason
  the demo is honest about what it simulates.

## Storage architecture

```mermaid
flowchart TD
    subgraph LS["localStorage"]
      K1["receipts.demo.v1<br/>engine market (validated)"]
      K2["receipts.demo.counter.v1<br/>receipt number sequence"]
      K3["social world keys<br/>roster · markets · activity"]
      K4["receipts.wallet.v1<br/>last wallet id"]
      K5["config override key<br/>adapter · network · rpc"]
      K6["motion memory (session)<br/>seen-elements"]
    end
    LOAD["Page load"] --> V{"Validate keys<br/>status ∈ known set? shape ok?"}
    V -->|"yes"| RESTORE["restore state — room continues"]
    V -->|"no"| DISCARD["discard invalid · re-seed canonical<br/>storage-corruption recovery"]
    K1 --> V
    K3 --> V
    K4 --> V
    K5 --> V
```

Validation details:

- The engine store checks the persisted status against the known
  `VALID_STATUSES` set and the market's shape; anything invalid is
  discarded and the canonical market re-seeds **with its creation
  anchor** (verified live in the gold-master pass).
- The social store applies the same treatment to its world.
- Every access is try/caught — private-mode and disabled storage
  degrade to "the room forgets", never to a crash.

## In-flight chain progress (the five-stage commit)

The commit UX models the real sequence so each stage's label is
operation-accurate:

```mermaid
flowchart LR
    S0["IDLE"] --> S1["1 · CREATING VAULT<br/>vault address shown before publish"]
    S1 --> S2["2 · SEEDING STAKES"]
    S2 --> S3["3 · PUBLISHING MARKET"]
    S3 --> S4["4 · SETTLING"]
    S4 --> S5["5 · CONFIRMED<br/>VAULT SEEDED · MARKET LIVE"]
```

Failures at any stage surface as typed `ChainError`s with retry copy;
progress state is runtime-only so a reload mid-commit shows an honest
"pick up where you left off" path rather than a fake completed stage.

## Rendering model

- **Static-first**: every content route prerenders (`next build`
  reports them as `○`); `/market/[id]` and `/profile/[handle]` are
  dynamic because their ids are arbitrary.
- **Hydration honesty**: state stores hydrate *after* first paint
  (`hydrated` flags in both stores); pages gate on the flag rather
  than rendering fabricated server values, so no hydration mismatch
  is possible by construction.
- **One canvas** (`AnimatedBackground`) + one rAF loop (motion
  engine) — the only continuously-running visual systems, both
  sleeping when the tab is hidden.

## Error taxonomy (who explains what)

| Layer | Error type | Voice |
|---|---|---|
| Engine domain | `IllegalTransitionError` · `ResolutionError` · `ReceiptError` | throws; the store prevents them from ever reaching users |
| Adapter | `AdapterError` + `toAdapterError` mapping | typed code + human message + hint + retryable |
| Wallet | serialized `WalletIssue` | same vocabulary as adapter errors |
| Network | probe verdicts `ok/degraded/offline` | pill + inline notes, never a modal |
| Routes | `error.tsx` · `global-error.tsx` · `not-found.tsx` | honest recovery copy, retry affordances |

Every user-visible failure states (a) what happened, (b) what it means
for the user's state, (c) the next step. No stacks, no codes alone,
no dead ends.
