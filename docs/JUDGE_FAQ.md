# Judge FAQ

*The ten hardest questions, each answerable in under sixty seconds.
Rehearsed, not improvised.*

---

## 1 · Why Solana?

Three reasons, all structural. Endings must be **cheap** — anchors,
commitments and refund sweeps cost fractions of a cent here, so the
ritual survives real usage. Endings must be **fast** — Solana's block
times make commit-and-settle feel like the app reacting to you, not to
a chain. And the patterns we need are native: memo commitments for
identity, an escrow vault with line-by-line sweeps for the refund
invariant, and pm-AMM pool semantics for the odds layer. We demo on a
deterministic ledger and go live on devnet without changing one pixel
of UI — the adapter seam proves the chain is infrastructure, not
decoration.

## 2 · Why not Polymarket / a normal prediction market?

Prediction markets are pricing machines; we build endings. Their odds
come from liquidity, not from the two people who actually disagree —
nobody ever *agreed* that 70/30 was fair. Their resolution is an
afterthought; ours is the product: negotiation-first, evidence
on-chain, challenges with bonds, four named guards, and a law that
overrides everything — the protocol can fail to pay, never wrongfully
pay. And the artifact differs: they produce a payout, we produce a
verifiable receipt that outlives the argument.

## 3 · How is this trustless?

Layered. The rules of a market are agreed before anything locks —
negotiation ends in a mutual commit, not an operator's blessing. The
Truth Engine is a pure state machine: illegal transitions throw, so
the flow cannot be talked into a wrong state. Settlement is
fail-closed: only an all-guards-pass payout can mint; anything else
sweeps every stake back to its owner. And receipts carry a
deterministic proof that recomputes from content — verification needs
no trust in us at all. In the current build the demo ledger is
in-memory and honest about it; the devnet path runs the same contract
through the pm-AMM adapter.

## 4 · What is actually on-chain?

On devnet: the market commitment (a memo transaction that names the
exact market — the identity anchor), the vault escrow with per-line
sweeps on payout or refund, and the settlement transaction referenced
by every receipt. Off-chain: the canonical receipt content, whose
hash is what the on-chain commitment pins. That split is deliberate —
chain for what must be undeniable, content for what must be readable.
The receipt's proof ties the two together: hash + chain + identity.

## 5 · How do refunds work?

The refund invariant is the core law: **the protocol can fail to pay;
it can never wrongfully pay.** Before any payout, four named guards
inspect the settlement — source verifiability, evidence integrity,
quorum, identity. Any failure and the vault sweeps every stake back to
its owner, line by line, and mints a *refund receipt* that says so
honestly. A refund is a success of the invariant, not an error state.
We demo the failure path on purpose — it's the most important screen
in the product.

## 6 · How do challenges work?

Disagreement isn't free. During resolution, a challenger posts a bond
to contest the verdict; the challenge is recorded in the market's
append-only history; quorum attestation weighs it before any payout
is considered. If the challenge stands, the guard ledger sees it —
and a failed guard means refund, not payout. The bond exists so that
honest dispute has a cost and spam doesn't; in the demo the bond is
simulated, on devnet the pattern is real escrow.

## 7 · How do receipts prevent disputes?

Because they recomputes. A receipt is canonical JSON content with a
deterministic proof derived from that content — change the verdict,
the odds, or a single character, and verification breaks. The proof
also commits to the on-chain facts: the settlement transaction and the
identity commitment naming this exact market. So "who was right" stops
being a memory contest: anyone can recompute hash + chain + identity
independently. Tamper detection isn't a feature we added; it's a
property of how receipts are built.

## 8 · How do you scale?

The heavy path — negotiation, feeds, motion — is client-side and
static-first (103 kB shared JS, 16 prerendered routes). The chain
touches only what must be undeniable: commitments, vault sweeps,
settlement. Storage for receipt content is content-addressed and
cheap to distribute. The guard ledger is pluggable — the same seam
that swaps demo ↔ pm-AMM can feed oracle-style guard providers later.
And because receipts are self-verifying artifacts, sharing them costs
the network nothing: the proof travels with the artifact.

## 9 · How do you monetize?

The same way the value is created: the settlement layer. A protocol
fee on settled markets — paid only when guards pass and value moves,
never on refunds (a refund should never cost anyone anything).
Upward: verified profiles and receipt embeds for platforms that want
trustworthy endings; an API for third-party arbitrators who want to
serve as guard providers. Downward: the demo stays free — adoption of
the *artifact* (the receipt) is the growth loop, so we optimize for
receipts minted, not for upfront charges.

## 10 · Why should this win?

Because it reframes a category. Everyone else builds markets; we
built the thing arguments have never had — a trustworthy ending. The
engineering holds under its own rules: a pure state machine, a
fail-closed settlement law, content-sealed receipts, a demo→devnet
seam you can test in ten seconds. The design carries it: judges feel
the room breathe and see gold appear only on truth. And it's honest —
KNOWN_LIMITATIONS.md lists exactly what this build doesn't do. A
prediction market you use once. A receipt you keep.

---

*Every argument leaves a receipt.*
