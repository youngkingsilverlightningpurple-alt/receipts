# Judge Demo Guide

The three-minute walkthrough. Written for a judge seeing Receipts for
the first time, with the copy that appears on screen so you can
follow along.

## The one-liner

> Every argument leaves a receipt. Disagreements become markets,
> markets settle on truth, and truth mints an immutable, verifiable,
> shareable receipt — on Solana.

## Before you start

Nothing to install, no wallet required — the demo runs its own
deterministic ledger. A wallet is *optional* and any Solana wallet
(Phantom, Solflare, Backpack, Glow, Nightly, Coinbase, Trust, OKX,
any Wallet-Standard wallet) works if you want the on-chain path.

## The walkthrough

```mermaid
flowchart TD
    L["0 · Landing — the live floor<br/>hero receipt · feed · wall preview"]
    L --> F["1 · The feed is alive<br/>odds drift · crowd joins · evidence toasts"]
    F --> A["2 · THE ARENA — /negotiate<br/>negotiate the odds · counters · lock"]
    A --> V["3 · Vault commit — five stages<br/>tx signature on the LOCKED line"]
    V --> R["4 · Resolution chamber — /resolve<br/>evidence · challenge · quorum · GUARDS"]
    R -->|"guards pass"| P["5 · Truth settles — PAYOUT receipt"]
    R -->|"a guard fails"| RF["5 · Refund invariant — stakes return in full<br/>'the protocol can fail to pay · never wrongfully pay'"]
    P --> RC["6 · The receipt — /receipt<br/>VERIFY PROOF ON-CHAIN · hash + chain + identity"]
    RF --> RC
    RC --> SH["7 · Make it social currency<br/>share link · proof · 1200x630 card"]
    SH --> W["8 · The Wall — museum of settled arguments"]
```

### 0 · Landing (`/`)
The floor is alive: the feed's numbers move because the world moved.
Notice the OLED black, the breathing glass, and that **gold appears
only on truth** — receipts, verdicts, verified proof.

### 1 · The feed
Odds drift with real activity; crowd avatars grow; toasts announce
joins and evidence. The room's pace changes with the market's
intensity — this is the Motion Intelligence engine reading state.

### 2 · The Arena (`/negotiate`)
Drag the slider or use arrow keys (Space deliberately does *not*
submit an offer). Counter-offers land, the meeting point appears,
agreement locks the odds. If negotiation stalls, the seeded fallback
is honest — the receipt records `FALLBACK_SEEDED`.

### 3 · The vault
The five-stage commit runs with operation-accurate labels; the vault
address shows before publish; the LOCKED line carries the transaction
signature.

### 4 · The Resolution Chamber (`/resolve`)
Evidence anchors on-chain, a challenger posts a bond, quorum attests.
Then the **guard ledger** — four named guards, each with its detail.
This is the heart of the product:

- **Try the refund**: force the guard failure (the demo offers it
  honestly, labeled as a simulation). Watch: `GUARD FAILED → REFUND
  AUTHORIZED → vault sweep → stakes returned → RECEIPT GENERATED ·
  REFUND SETTLED`. One click, full choreography, nobody wronged.
- Or let the guards pass: the verdict lands and the room breathes
  gold.

### 5 · The Receipt (`/receipt`)
The artifact assembles — proof, evidence, verdict, hash, signatures,
timeline. Then the trust moment:

> **VERIFY PROOF ON-CHAIN** → `PROOF VERIFIED · HASH + CHAIN +
> IDENTITY` — three layers: the content hash recomputes, the
> settlement transaction is confirmed on the network, and the
> on-chain commitment names this exact market.

Then try to cheat: forge a copy of the receipt, change the verdict —
verification fails. The product invites the attack because it wins
it.

### 6 · Share it
Copy link / proof / 1200×630 card; X, Telegram, Discord intents.
Open the copied link in a fresh tab (no session): you see the exact
shared receipt as a guest artifact.

### 7 · The Wall (`/wall`)
Every settled argument, museum-grade. Each receipt is a piece of
proof the internet can keep.

## The 30-second version (if time is short)

Landing → feed → arena (lock) → resolution chamber (refund
invariant) → receipt (VERIFY PROOF ON-CHAIN) → forge it → watch it
fail → share. That is the whole thesis in one breath.

## The demo-reset button

The footer's `RESET DEMO STATE` is safe to press — it re-seeds the
canonical market **with its creation anchor**, so every path
(including verification) works after a reset. Judges press it; it was
built to be pressed.

## If something breaks

Every failure is typed and speaks: a wallet rejection, an RPC outage,
a hung popup — each returns a human message with a next step, and the
demo path keeps running. If the devnet faucet rate-limits an airdrop,
the copy says so and points to faucet.solana.com.

## Bounty mapping (PREDICT / pm-AMM)

- Real pm-AMM pool patterns: seed odds in basis points, custom curve
  seeding (`PublishMarketRequest.seedOddsBps`) —
  [ADAPTER_LAYER.md](ADAPTER_LAYER.md).
- On-chain identity: memo commitments name the market; the vault is a
  real escrow pattern with line-by-line refund sweeps.
- The adapter swap is live in the UI (config pill): demo ↔ pmamm, zero
  UI change — the abstraction judges can actually test.
