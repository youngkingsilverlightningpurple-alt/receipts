# The Truth Engine

`lib/engine/` — the domain core. Pure TypeScript, no React, no I/O,
fully testable. Everything the product claims about truth is enforced
here, not in the UI.

## Design principles

1. **Every transition is explicit, typed and audited.** The state
   machine throws on illegal edges; the UI can never display a state
   the engine did not authorize.
2. **Every function is pure.** `(market, …) → market` or throw.
   Side effects (persistence, chain calls, progress UX) live in the
   store wrapper.
3. **Every material fact is committed.** Receipts hash canonical JSON
   content; the proof recomputes from that content at any time.
4. **History is append-only.** Each transition appends a signed audit
   entry with an anchor hash over `(id, from, to, reason, at)`.

## The lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> CREATED: forge — rules, stakes, participants committed
    CREATED --> NEGOTIATING: opened in the Arena
    NEGOTIATING --> LOCKED: agreement reached (or seeded fallback)
    LOCKED --> LIVE: vault funded · market live
    LIVE --> RESOLVING: resolution opened · evidence window
    RESOLVING --> RESOLVED: guards evaluated → PAYOUT or REFUND
    RESOLVED --> RECEIPT_GENERATED: receipt minted · proof committed
    RECEIPT_GENERATED --> [*]
```

Source: `lib/engine/stateMachine.ts`. The `TRANSITIONS` table is the
*only* legal-edge list; `transition()` appends the audit entry and
anchors it:

```ts
anchor: anchorFor(`${market.id}|${from}|${to}|${reason}|${at}`)
```

Attempting any other edge throws `IllegalTransitionError` with the
allowed edges listed in the message — the error text teaches the
caller the correct path.

## Negotiation (`negotiation.ts`)

Two counterparties negotiate the opening odds in the Arena:

- **Offers and counters** with a bounded number of rounds
  (`MAX_COUNTERS`) — nobody can stall the market forever.
- **`meetPoint()`** computes where two positions can honestly meet;
  `canAgree()` decides when agreement is possible.
- **Seeded fallback** (`fallbackToSeed()`): if negotiation stalls, the
  market locks at the model-seeded odds and the receipt records
  `FALLBACK_SEEDED` — the lock is honest about how it was reached.

The keyboard behavior of the arena slider (which keys schedule an
offer settle, and why bare Space/Enter must not) is documented in
`app/negotiate/page.tsx`; the engine only ever sees explicit offers.

## Resolution and the guards (`resolution.ts`)

This is where the refund invariant lives. See
[REFUND_INVARIANT.md](REFUND_INVARIANT.md) for the full treatment;
the short version:

```mermaid
flowchart TD
    L["LIVE market"] --> O["openResolution — window opens"]
    O --> E["submitEvidence — anchored entries"]
    O --> C["postChallenge — challenger posts a bond"]
    O --> Q["attestQuorum — attested reaches required"]
    E --> G["evaluateGuards<br/>EVIDENCE_MINIMUM<br/>SOURCE_VERIFIABLE<br/>CHALLENGE_WINDOW_CLOSED<br/>QUORUM_REACHED"]
    C --> G
    Q --> G
    G -->|"all pass + verdict proposal"| P["PAYOUT — settlement math in lamports"]
    G -->|"any guard fails, or no verdict"| R["REFUND — every stake returned in full"]
    P --> RD["RESOLVED"]
    R --> RD
```

Guard facts worth knowing:

- `EVIDENCE_MINIMUM = 2` — a payout needs at least two entries on file.
- `SOURCE_VERIFIABLE` — every evidence source must be verified and
  non-empty; the demo's guard-failure simulation trips exactly this.
- `CHALLENGE_WINDOW_CLOSED` is a **real** window: either the full
  authored window elapses, or the room closes it early *only* when
  every dispute is settled **and** quorum has attested. A payout can
  never jump the gun.
- `settlementFor()` computes the pool minus the fee **in lamports**
  (`1_000_000_000` scale) so no dust is lost to float rounding.

## Receipts (`receipt.ts`)

The receipt is the product. It is immutable *by construction*:

```mermaid
flowchart LR
    M["RESOLVED market"] --> C["Canonical JSON content<br/>fixed field order · v1 or v2 (chain facts)"]
    C --> P["proof = signatureLike(RCP + content)"]
    P --> R["Object.freeze(receipt)"]
    R --> V["verifyReceipt(receipt)<br/>recompute proof from content"]
    V -->|"match"| OK["ok: true"]
    V -->|"content altered"| BAD["ok: false — tampering detected"]
```

- `generateReceipt()` refuses to mint from anything but `RESOLVED`
  and throws without a resolution — a receipt can never be minted
  "early".
- The proof covers every material fact: participants, stakes, initial
  and final odds, negotiation mode, vault, evidence anchors,
  challenges, quorum, guards, rules — and (content v2) the on-chain
  settlement facts when present.
- `attachReceiptChain()` is the recovery path: a receipt minted, then
  the settlement signature arrives (interrupted demo, retry after RPC
  recovery) → re-freeze *with* chain facts, proof re-commits to v2,
  audit history stays explicit.
- `verifyReceipt()` recomputes the proof from the committed content.
  Any byte changed — verdict, odds, a participant, the network —
  breaks verification. This is the tamper evidence the receipt page
  demonstrates with a "forge it and watch it fail" affordance.

## Verification pipeline (what the receipt page checks)

The receipt page's `VERIFY PROOF ON-CHAIN` walks three layers, in
order, and each is honest about what it proves:

```mermaid
flowchart TD
    S["VERIFY PROOF ON-CHAIN"] --> L1["Layer 1 · Content integrity<br/>verifyReceipt() recomputes the proof"]
    L1 -->|"fail"| F1["PROOF TAMPERED — the artifact cannot be trusted"]
    L1 -->|"pass"| L2["Layer 2 · Chain anchoring<br/>settlement signature + network facts present"]
    L2 -->|"fail"| F2["CHAIN PROOF UNAVAILABLE — honest typed error"]
    L2 -->|"pass"| L3["Layer 3 · Market identity<br/>creation commitment matches this market"]
    L3 -->|"fail"| F3["MARKET IDENTITY UNMATCHED"]
    L3 -->|"pass"| OK["PROOF VERIFIED · HASH + CHAIN + IDENTITY"]
```

The creation commitment (layer 3) is anchored idempotently by the
store whenever a market sits in `CREATED` without a signature —
one attempt per market, silent on failure, manual retry preserved.
That is what makes verification pass on *every* judge-realistic path,
including first visit and post-reset.

## The store (`store.tsx`)

The only stateful file in the engine. Responsibilities:

- Holds the demo market (the canonical scenario) and the in-flight
  chain progress state (five stages: vault create → seed → publish →
  settle → confirm).
- Persists to `localStorage` under versioned keys
  (`receipts.demo.v1`); loading validates against the known status
  set and discards corrupt state (the storage-corruption recovery
  path).
- Bridges the wallet signer into the adapter and exposes typed
  `ChainError`s for the commit UX.
- Auto-anchors the creation commitment (above).

It never contains domain rules — those live in the pure modules, which
is why the integration tests in `scripts/engine-test.ts` exercise
lifecycles without React.
