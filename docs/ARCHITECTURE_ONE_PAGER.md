# Architecture — One Pager

*Twenty seconds. The story of the protocol. Deep dive afterwards in
[ARCHITECTURE.md](ARCHITECTURE.md).*

![The protocol: User → Negotiation → Truth Engine → Evidence →
Settlement → Receipt → Verification](../assets/architecture.png)

## The chain

| Stage | What happens | Law |
|---|---|---|
| **User** | Two people disagree. The argument itself is the input. | — |
| **Negotiation** | Counters, concessions, a mutually locked set of odds. | Nobody accepts what they never agreed to. |
| **Truth Engine** | A pure state machine: `DRAFT → CREATED → NEGOTIATING → LOCKED → LIVE → RESOLVING → RESOLVED → RECEIPT_GENERATED`. Illegal transitions throw. | The engine cannot be talked into a wrong state. |
| **Evidence** | Claims anchored on-chain. Challenges posted with a bond. Quorum attests. | Disagreeing isn't free. |
| **Settlement** | Four named guards inspect the settlement. All pass → payout. Any fail → full per-owner refund. | **The refund invariant: the protocol can fail to pay. It can never wrongfully pay.** |
| **Receipt** | Canonical JSON, deterministic proof that recomputes from content, on-chain settlement facts, a 1200×630 share card. | Tamper and verification breaks. |
| **Verification** | Anyone, anywhere: recompute the hash, confirm the transaction, match the commitment. | Hash + chain + identity. |

## The seams (for engineers)

- **UI ↔ stores:** the UI talks to exactly two stores — the Truth
  Engine (`lib/engine`, pure TypeScript, zero I/O) and the Social
  layer (`lib/social`). Nothing in the UI imports blockchain code.
- **Demo ↔ chain:** the adapter factory (`lib/adapter`) swaps
  `DemoAdapter ↔ PmAmmAdapter` behind one interface, switched live
  from the header pill. Demo boots with zero secrets; devnet needs no
  UI change.
- **Motion:** one `requestAnimationFrame` loop writes atmosphere as
  CSS custom properties; motion emerges from state, never from
  timers.
- **Identity:** memo commitments name the market on-chain; the vault
  is a real escrow pattern with line-by-line refund sweeps.

## The one sentence

Receipts is the infrastructure that turns disagreement into
evidence, evidence into settlement, and settlement into a permanent
receipt.

*Every argument leaves a receipt.*
