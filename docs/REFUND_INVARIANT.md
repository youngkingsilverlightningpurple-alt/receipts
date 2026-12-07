# The Refund Invariant

The single most important sentence in this codebase:

> **The protocol can fail to pay. It can never wrongfully pay.**

Before a single lamport moves, named guards are evaluated. Any guard
that fails forces a refund. A refund is a *success* of the invariant —
the protocol declines to pay rather than pays wrong. This document
explains exactly how the code makes that true, and what "true" means
in each failure mode.

## Why this invariant exists

A prediction market for arguments has a trust cliff: the moment the
vault pays the winner is the moment the product is either trusted
forever or abandoned. A wrong payout is unrecoverable — it rewards a
false verdict and poisons every future market. A refund, by contrast,
is recoverable: nobody gained, nobody lost, the market's history stays
honest, and the receipt records *why* the protocol declined.

So the settlement logic is built backwards from the failure case:
`finalize()` does not ask "can we pay?" — it asks "does any reason
NOT to pay exist?" Only a clean board pays.

## The guards

Source: `lib/engine/resolution.ts` → `evaluateGuards()`. Four named,
inspectable checks, evaluated in order, each returning
`{ id, label, passed, detail }`:

| Guard | What it demands | Detail string when it fails |
|---|---|---|
| `EVIDENCE_MINIMUM` | `evidence.length >= 2` | "N entries on file" |
| `SOURCE_VERIFIABLE` | every entry `verified` and sourced | "a source failed independent re-verification" |
| `CHALLENGE_WINDOW_CLOSED` | window elapsed **or** (all disputes settled **and** quorum attested) | "Challenge window still open" / challenger statuses |
| `QUORUM_REACHED` | `attested >= required` | "0 of 5 attested" |

Three properties make these real rather than decorative:

1. **The window is real.** The full authored challenge window must
   elapse — unless the room closes it early, which is allowed *only*
   when every dispute is settled AND quorum has attested. A payout can
   never jump the gun.
2. **The failure detail teaches.** Each guard prints what it saw
   ("3 entries on file", "Mara: OPEN"), so the resolution chamber can
   show *why* truth declined to pay — no silent failures.
3. **The simulation hook is honest.** `simulateFailure` exists solely
   to demonstrate the invariant (the demo's "force a guard failure"
   path); it trips `SOURCE_VERIFIABLE` and is labeled as a simulation
   in the ledger, not hidden.

### The challenge protocol

Challengers post a bond (`postChallenge`), the arbiter closes it
(`closeChallenge`: `UPHELD` = the challenge stands, `DISMISSED` =
the evidence held), and the window guard reads the result — a payout
requires every challenge settled, or the full window elapsed, with
quorum attested:

```mermaid
sequenceDiagram
    participant C as Challenger
    participant R as Resolution chamber
    participant E as Truth Engine
    participant G as Window guard

    C->>R: posts challenge + bond (bondSOL)
    R->>E: postChallenge() — status OPEN, appended + timestamped
    Note over E: challenges accumulate while RESOLVING
    R->>E: closeChallenge(UPHELD | DISMISSED)
    E->>G: evaluateGuards() reads every challenge
    alt any challenge OPEN
        G-->>E: CHALLENGE_WINDOW_CLOSED fails → refund
    else all settled AND quorum attested
        G-->>E: window may close early
    else window elapsed
        G-->>E: window closed by time
    end
```

Bonds make noise expensive: a challenge is a commitment, not a
comment.

## The decision

```mermaid
flowchart TD
    F["finalize(market) — must be RESOLVING"] --> G["evaluateGuards()"]
    G --> ALL{"all guards passed AND<br/>verdict proposal exists?"}
    ALL -->|"yes"| P["PAYOUT<br/>method: QUORUM_ATTESTED<br/>winner named · settlement in lamports<br/>fee = 0.5% · pool minus fee to winner"]
    ALL -->|"no"| R["REFUND<br/>method: INVARIANT_REFUND<br/>every stake returns to its OWN owner<br/>amounts are per-participant, exact"]
    P --> T["transition → RESOLVED<br/>'Guards passed — truth settled, payout authorized.'"]
    R --> T2["transition → RESOLVED<br/>'A guard failed — refund invariant enforced.'"]
    T --> RE["receipt mints later — RECEIPT_GENERATED"]
    T2 --> RE
```

Note the condition: `allPass && market.verdictProposal`. Even with all
guards green, a market with **no verifiable verdict** refunds — the
rationale records "no verifiable verdict could be drafted for this
claim". Paying requires both truth-process *and* a draftable verdict.

## Settlement math (`settlementFor()`)

```
pool          = Σ participant stakes
poolLamports  = round(pool × 1_000_000_000)
netLamports   = poolLamports − round(poolLamports × 0.005)
amountSOL     = netLamports / 1_000_000_000
```

The fee (`SETTLEMENT_FEE_RATE = 0.005`) mirrors the locked UI's
0.0995 payout on a 0.1 pool — the number the user was shown before
locking is the number the math produces. All arithmetic happens in
lamports so no dust is lost to floating point.

## Refunds return *exact* per-participant stakes

```ts
const amountsSOL = Object.fromEntries(
  market.participants.map((p) => [p.id, p.stake]),
);
```

Not a uniform minimum, not a pool split — each stake returns to its
own owner at its own amount. "Returned in full" is enforced by
construction, and the receipt commits the amounts.

## The settlement sequence (on-chain path)

```mermaid
sequenceDiagram
    participant UI as Resolution chamber
    participant E as Truth Engine
    participant A as MarketAdapter
    participant W as Wallet (signer)
    participant S as Solana

    UI->>E: finalize() — guards evaluated
    E-->>UI: RESOLVED (PAYOUT or REFUND) + guard ledger
    UI->>A: settle(resolution)
    A->>W: unsigned settlement transaction
    W-->>A: signed transaction
    A->>S: send + confirm
    S-->>A: signature · slot
    A-->>E: ReceiptChain facts (settlement sig, addresses, network)
    E->>E: attachReceiptChain() — receipt re-frozen, proof v2
    UI->>UI: VERIFY PROOF ON-CHAIN — hash + chain + identity
```

When the chain step fails (RPC down, blockhash expired, wallet
rejected), the typed error surfaces with a human message and a retry;
the engine state stays `RESOLVED` and `attachReceiptChain()` remains
available once the signature finally lands. The market never becomes
"paid" without the receipt knowing.

## What "refund" means in the UI

The refund path is choreographed as what it is — the system declining
to pay, correctly:

1. Guard ledger shows each guard with pass/fail and its detail.
2. The failed guard(s) are named on the verdict.
3. The copy states the invariant verbatim:
   *"The refund invariant held: … The protocol can fail to pay. It can
   never wrongfully pay. Both stakes returned in full."*
4. The receipt mints **with `kind: "REFUND"`** — a refund produces a
   receipt, because "we declined to pay, here is exactly why" is a
   truth artifact worth keeping.

## Testing the invariant

`scripts/engine-test.ts` exercises both branches:

- **Path D** — verification failure → guard fails → REFUND; stakes
  returned in full; receipt mints and verifies.
- **Path G** — custom argument with no verdict proposal → refund
  even with clean guards; receipt records `INVARIANT_REFUND`.

Run them: `bun run test:engine`. Any change that weakens a guard is
rejected in review (see [CONTRIBUTING](../CONTRIBUTING.md), rule 3).
