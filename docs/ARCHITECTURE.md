# Architecture

Read this in five minutes and you know how Receipts is built, why the
layers are ordered the way they are, and where every kind of state
lives.

## The one-paragraph version

Receipts is a static-first Next.js 15 (App Router) application whose
UI renders from two reactive stores: the **Truth Engine** (a pure,
typed market lifecycle state machine) and the **Social layer** (the
living world of crowds, comments, evidence and toasts). A **Motion
Intelligence Engine** observes both stores and expresses what it
"feels" through CSS custom properties written by a single
requestAnimationFrame loop. All blockchain execution hides behind a
**MarketAdapter interface** with two implementations — an in-memory
`DemoAdapter` and an on-chain `PmAmmAdapter` — selected by
configuration, never by UI code. Wallet connectivity speaks the
injected-provider standard plus Wallet Standard v1 and bridges into
the adapter as a signer.

## Overall architecture

```mermaid
flowchart TB
    subgraph UI["React 19 · Next 15 App Router (static-first)"]
        PAGES["Routes<br/>create negotiate resolve receipt wall discover market profile"]
        COMP["Components<br/>social · ui · motion surfaces"]
    end

    subgraph STATE["Reactive state (the only stores UI may read)"]
        ENGINE["Truth Engine store<br/>lib/engine/store.tsx"]
        SOCIAL["Social store<br/>lib/social/store.tsx"]
    end

    subgraph PURE["Pure domain logic (no React, no I/O)"]
        SM["State machine<br/>transition()"]
        NEG["Negotiation<br/>offers · meet point"]
        RES["Resolution<br/>guards · settlement"]
        REC["Receipt<br/>mint · verify"]
    end

    subgraph INTEL["Motion Intelligence (observes, never mutates)"]
        MI["MotionProvider<br/>one rAF loop · CSS vars"]
        BR["BreathRoot<br/>atmosphere light"]
    end

    subgraph CHAIN["Blockchain boundary"]
        WALLET["Wallet layer<br/>injected + Wallet Standard"]
        AF["Adapter factory<br/>getAdapter()"]
        DA["DemoAdapter<br/>deterministic ledger"]
        PA["PmAmmAdapter<br/>pm-AMM · devnet/mainnet"]
        RPC["Solana RPC"]
    end

    PAGES --> COMP
    COMP --> ENGINE
    COMP --> SOCIAL
    COMP -- "useIntent()" --> MI
    MI -- "observes" --> ENGINE
    MI -- "observes" --> SOCIAL
    ENGINE --> SM
    ENGINE --> NEG
    ENGINE --> RES
    ENGINE --> REC
    ENGINE -- "signer bridge" --> AF
    WALLET -- "provider API" --> AF
    AF --> DA
    AF --> PA
    PA --> RPC
```

## The layering contract

```
UI components
      │  read state, dispatch actions
      ▼
Truth Engine store · Social store          (React contexts)
      │  call pure functions, keep history
      ▼
Engine domain logic                        (pure TS, testable)
      │  needs execution? needs signing?
      ▼
MarketAdapter interface                    (lib/adapter)
      │
      ├── DemoAdapter      (in-memory, deterministic)
      └── PmAmmAdapter     (pm-AMM SDK → Solana RPC)
```

Three rules hold everywhere:

1. **UI never imports blockchain code.** Components see status,
   progress and typed errors; they never see `Connection` or a
   transaction.
2. **The engine is pure.** Every domain function is
   `(market, …) → market` or throws. Persistence and progress UI live
   in the store wrapper, not in the logic.
3. **Motion observes, never mutates.** The intelligence layer reads
   the two stores and writes presentation variables. It cannot change
   a market, a stake, or a verdict.

## System boundaries

What crosses a boundary, and in which direction — the diagram a
reviewer checks before merging anything architectural:

```mermaid
flowchart LR
    subgraph B1["Presentation boundary"]
        U["UI"]
    end
    subgraph B2["Truth boundary"]
        T["Engine + stores"]
    end
    subgraph B3["Execution boundary"]
        A["Adapter"]
    end
    subgraph B4["Network boundary"]
        W["Wallets · RPC"]
    end

    U -- "actions (typed)" --> T
    T -- "status, progress, errors" --> U
    T -- "orders, settlement requests" --> A
    A -- "signatures, confirmations" --> T
    W -- "signatures" --> A
    A -- "unsigned tx" --> W
```

Nothing skips a layer in either direction. If a reviewer finds a
component talking to RPC, the architecture is broken — that is what
the diagram is for.

## Component hierarchy

```mermaid
flowchart TD
    L["layout.tsx<br/>fonts · metadata · skip link"]
    L --> WP["WalletProvider"]
    WP --> MP["MarketProvider"]
    MP --> SP["SocialProvider"]
    SP --> MIP["MotionProvider + MotionConfig"]
    MIP --> BG["AnimatedBackground · BreathRoot"]
    MIP --> SH["SiteHeader / SiteFooter"]
    MIP --> MAIN["main#main → route content"]
    MIP --> TOASTS["ActivityToasts"]
    MIP --> DEBUG["MotionDebugPanel (dev-only)"]

    MAIN --> FEED["LiveFeed → FeedCard / InFlightCard"]
    MAIN --> WALL["Wall → ReceiptCard grid"]
    MAIN --> ARENA["negotiate → ProbabilitySlider · GuardLedger"]
    MAIN --> RESCH["resolve → EvidenceBoard · EvidenceTimeline · ResolutionStamp"]
    MAIN --> RECEIPT["receipt → ShareReceipt · ChainPills"]
```

Notes a new contributor needs:

- `MotionProvider` sits *inside* the state providers because it
  observes them. Reorder at your peril.
- `ActivityToasts` and `MotionDebugPanel` are global overlays, not
  route content.
- Every screen uses the same primitives (`GlassCard`, `GlowButton`,
  `ReceiptCard`, `StatusIndicator`) — a new screen inherits the design
  system by default.

## Folder structure

```mermaid
flowchart TD
    ROOT["receipts/"] --> APP["app/<br/>routes · metadata · OG · manifest"]
    ROOT --> COMP["components/<br/>social/ · ui/ · motion-intel/"]
    ROOT --> LIB["lib/"]
    ROOT --> SCRIPTS["scripts/<br/>integration test suites"]
    ROOT --> DOCS["docs/<br/>this tree"]

    LIB --> ENG["engine/<br/>stateMachine · negotiation · resolution<br/>receipt · market · hash · types · store"]
    LIB --> SOC["social/<br/>world · roster · store · shareImage"]
    LIB --> MOT["motion-intel/<br/>engine · presets · types"]
    LIB --> WAL["wallet/<br/>wallet.tsx"]
    LIB --> ADP["adapter/<br/>index · types · errors · config<br/>demo · pmamm · rpc"]
```

Each folder's reason to exist:

| Folder | Exists because | Rule inside |
|---|---|---|
| `app/` | Routing, metadata, static assets | No domain logic; routes compose components |
| `components/social/` | The living-world UI (feed, toasts, sheets, icons) | Reads the social store; never the engine's internals |
| `components/ui/` | Design-system primitives | Dumb or store-driven, always presentational |
| `lib/engine/` | The truth: state machine + guards + receipts | Pure functions; store.tsx is the only stateful file |
| `lib/social/` | The crowd world simulation | Append-only activity; capped displays, honest stats |
| `lib/motion-intel/` | Intelligence that decides motion | One writer; observes; never mutates app state |
| `lib/wallet/` | Ecosystem-wide wallet connectivity | No wallet-specific logic outside this folder |
| `lib/adapter/` | The blockchain boundary | Both adapters satisfy one interface |
| `scripts/` | Runnable proof (integration tests) | Bun-runnable; exit non-zero on any failure |
| `docs/` | The five-minute understanding | Must match the code it describes |

## Where the engineering constraints live

- **State machine legality**: `lib/engine/stateMachine.ts` — illegal
  transitions throw `IllegalTransitionError`.
- **Refund invariant**: `lib/engine/resolution.ts` — `evaluateGuards`
  then `finalize`; any failed guard forces refund.
- **Receipt immutability**: `lib/engine/receipt.ts` — canonical JSON
  content, recomputable proof, `verifyReceipt()` breaks on tampering.
- **Adapter swap**: `lib/adapter/index.ts` — config-driven factory,
  cached per config, lazily imported.
- **One motion writer**: `lib/motion-intel/engine.tsx` — the only rAF
  loop; CSS vars written only when values change.
- **Wallet detection**: `lib/wallet/wallet.tsx` — injected providers +
  Wallet Standard v1 adaptation behind one API.
