# Why Receipts

*A document about endings.*

---

## Why does Receipts exist?

Because the internet's most common activity — two people disagreeing —
has no trustworthy ending.

Every day, millions of arguments run their full arc: someone claims
something, someone contests it, others pile in, tempers flare, the
conversation moves on. And when the arc ends, nothing remains. No
verdict. No record anyone trusts. Just two groups of people who each
remember winning.

We built Receipts because we think that ending matters. Not the
arguing — the *settling*. An argument that ends without an
undeniable outcome is unfinished business. An argument that ends with
a verifiable receipt is closed forever.

---

## Why not Twitter arguments?

A social argument ends in one of three ways, and all three are
failures:

1. **Amnesia.** The thread scrolls away. In a week nobody can find it,
   in a month nobody believes they said what they said.
2. **Misremembering.** Each side keeps the version where they won.
   Screenshot culture doesn't fix this — screenshots are trivially
   cropped, retyped, and taken out of context.
3. **Volume.** The loudest voice wins the room, not the right one.

The problem isn't the arguing. The problem is that social platforms
have no concept of an *outcome*. A thread has replies; it has no
verdict, no stake, no proof, no memory. When the disagreement
actually mattered — who was right about the deadline, the stat, the
promise — the platform offers nothing.

---

## Why not normal prediction markets?

Prediction markets answer a different question: *what will the crowd
pay for?* They are pricing machines. That makes them magnificent
instruments — and poor endings.

- **They price, they don't settle.** A market can close at 70% and
  still leave both sides claiming victory, because resolution is an
  afterthought — a resolver, a rule, a shrug.
- **The opening is a number, not a negotiation.** Two people who
  disagree about *the world* get handed odds about *money*. Nobody
  ever agreed that 70/30 was a fair expression of the argument.
- **Truth is optional.** In many markets, resolution is whatever a
  single authority says. There is no evidence layer, no challenge
  ritual, no named guards — just a payout to whoever the price
  favored.

Receipts starts from the argument, not the price. The odds are
*negotiated by the two people who actually disagree*, locked
mutually, and then resolved by a protocol whose only law is that it
can fail to pay — but never wrongfully pay.

---

## Why negotiation first?

Because the negotiation *is* the argument, made honest.

When two people negotiate odds, they have to say what they actually
believe and how strongly. "You're at 70? I'll take 65 against." Real
counters, real concessions, a mutual lock. The locked odds become part
of the permanent record — so nobody can pretend later that the terms
were unfair.

And when negotiation stalls, the protocol doesn't fake agreement. The
seeded fallback is recorded honestly on the receipt
(`FALLBACK_SEEDED`). An honest "we couldn't agree" is worth more than
a manufactured consensus.

---

## Why evidence?

Because a verdict without evidence is just another opinion with
better typography.

Receipts gives disagreements an evidence phase: claims anchored
on-chain, challenges posted with a bond, quorum attestation before a
payout is even considered. Evidence is what turns "I remember it
differently" into "here is the anchor, here is the bond, here is the
attestation."

The evidence layer is also where the refund invariant lives. Before
anything pays, four named guards inspect the settlement. If any guard
fails — an unverified source, a missing anchor, an unresolved
challenge — the vault returns every stake to its owner in full. A
refund is not an error state. It is the protocol *refusing to guess*.

---

## Why receipts?

Because proof should outlive the argument, and proof should be
checkable by anyone.

A Receipts receipt is not a screenshot. It is canonical, content-hashed
data whose deterministic proof **recomputes from its own content** —
change the verdict, change the odds, change a single character, and
verification breaks. It carries the on-chain settlement facts: the
commitment, the vault sweep, the signature. It renders as a
1200×630 share card because proof that can't travel doesn't count.

The receipt is the whole point. Questions become markets, markets
attract evidence, evidence determines outcomes — and outcomes become
permanent receipts. Without the last step, everything before it is
just another platform.

---

## Why Solana?

Because endings need to be cheap, fast, and public.

- **Settlement speed** — an argument should resolve in moments, not
  minutes. Solana's block times make the commit-and-settle flow feel
  like the app is reacting to you, not to a chain.
- **Cost** — anchors, commitments and sweeps must cost fractions of a
  cent or the ritual dies. Solana's fee market makes every step
  economically trivial.
- **Composability** — the identity layer (memo commitments that name
  the market), the escrow pattern (a vault that sweeps line-by-line on
  refund), and the adapter seam (DemoAdapter ↔ PmAmmAdapter behind one
  interface) are all native patterns, not workarounds.

The product runs demo-first — a deterministic in-memory ledger with
zero secrets — and moves to devnet without changing a single pixel of
UI. The adapter seam is the proof that the chain is infrastructure,
not decoration.

---

## Why now?

Three curves just crossed.

Wallets became invisible: injected-provider plus Wallet Standard means
every major Solana wallet works without a modal maze. Markets became
cultural: people already argue about outcomes in public, with numbers,
every day. And AI made claims *cheap* — which made trustworthy endings
scarce. When generating a convincing argument costs nothing, the only
thing left to trust is a protocol that commits, evidences, settles,
and seals.

That's the shift: attention abundance made arguing universal;
verification scarcity made endings valuable. Receipts sits exactly on
that line.

---

## The one sentence

Receipts is the infrastructure that turns disagreement into evidence,
evidence into settlement, and settlement into a permanent receipt —
so that after the noise, the internet keeps the one thing it never
kept before: **the truth about who was right.**

---

*Every argument leaves a receipt.*
