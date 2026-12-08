# The 90-Second Demo Script

*Exactly 90 seconds. Every click timed. Every sentence load-bearing.
No filler, no buzzwords. A TED talk, not a feature tour.*

**Preconditions:** production build running in demo mode, canonical
market seeded, window at 1440×900, browser zoom 100%, notifications
visible. One rehearsal run before recording. The script reads in a
calm voice — the product does the drama.

---

## 0:00 – 0:15 · The hook — *arguments have no trustworthy ending*

**ON SCREEN:** the landing floor, hero receipt breathing.

> "Two people disagree on the internet. One of them is right. And
> when the argument dies — nothing remains. No verdict. No proof.
> Just two people who each remember winning."

**CLICK 0:08** — scroll the feed one notch. The odds move; the crowd
grows by two avatars.

> "This is the floor. Every number you see is moving because the
> world moved."

**Why it works:** the judge feels the aliveness before understanding
any mechanism.

---

## 0:15 – 0:35 · Turn a disagreement into a market

**CLICK 0:15** — "CREATE A RECEIPT" (header).

> "Start with the disagreement itself — nothing else."

**TYPE 0:19** — into the claim field:
*"The derby ends scoreless in the first half."*

> "The argument becomes a market. The claim is the market."

**CLICK 0:26** — pick the category chip, name the counterparty.

**CLICK 0:30** — "OPEN THE NEGOTIATION".

> "Notice what we did *not* do: we did not set the odds. They do."

---

## 0:35 – 0:55 · Negotiate, evidence, challenge, settle

**ON SCREEN:** the Arena — both positions, the meeting point between.

**DRAG 0:36** — the probability slider from 50 to 62.

> "They negotiate the odds. Real counters, real concessions. The lock
> is mutual — nobody accepted something they never agreed to."

**CLICK 0:43** — commit counter-offer → agreement lands → **LOCK**.
The five-stage vault commit runs; the LOCKED line carries the
transaction signature.

> "Stakes are in a commitment vault. Locked is locked."

**CLICK 0:48** — resolution chamber. Post the evidence anchor; a
challenger posts a bond; quorum attests.

> "Evidence goes on-chain. Challenges cost a bond. And then the guard
> ledger — four named guards — decides whether this market pays at
> all."

**CLICK 0:53** — guards pass → verdict lands. The room breathes gold.

> "The protocol can fail to pay. It can never wrongfully pay. If any
> guard had failed, every stake returns in full — that's not an error,
> that's the law."

---

## 0:55 – 1:15 · The receipt

**ON SCREEN:** the receipt assembles — proof, evidence, verdict, hash,
timeline.

> "And the ending mints as a receipt. Canonical content. A proof that
> recomputes from the content itself — settlement facts sealed in."

**CLICK 1:04** — **VERIFY PROOF** (demo runs on the simulated ledger;
under the pm-AMM adapter the button reads VERIFY PROOF ON-CHAIN).

> "Three layers: the hash recomputes, the settlement anchors to the
> ledger — simulated here, real on devnet — and the commitment names
> this exact market."

**CLICK 1:10** — **FORGE A COPY** — one field alters, the verdict
flips → `✗ HASH MISMATCH — RECEIPT TAMPERED`, visibly.

> "Try to cheat it. We invite the attack, because we win it."

---

## 1:15 – 1:30 · The close — *every argument leaves a receipt*

**CLICK 1:15** — the Wall. Every settled argument, museum-grade.

> "This is the memory layer of disagreement. Questions become
> markets. Markets attract evidence. Evidence determines outcomes."

**CLICK 1:24** — share card (1200×630) renders.

> "And outcomes become permanent receipts — on Solana, checkable by
> anyone, forever."

**(1:28, final frame on the wall)**

> "Every argument leaves a receipt."

---

## Timing table

| Time | Action | Surface |
|---|---|---|
| 0:08 | scroll feed | `/` |
| 0:15 | CREATE A RECEIPT | header |
| 0:19 | type the claim | `/create` |
| 0:26 | category + counterparty | `/create` |
| 0:30 | OPEN THE NEGOTIATION | `/create → /negotiate` |
| 0:36 | drag slider 50 → 62 | `/negotiate` |
| 0:43 | commit → LOCK | `/negotiate` |
| 0:48 | evidence anchor + bond | `/resolve` |
| 0:53 | guards pass → verdict | `/resolve` |
| 1:04 | VERIFY PROOF | `/receipt` |
| 1:10 | FORGE A COPY → HASH MISMATCH | `/receipt` |
| 1:15 | the Wall | `/wall` |
| 1:24 | share card | `/receipt` |
| 1:28 | final frame | `/wall` |

## The three rules of delivery

1. **Never narrate the UI** ("now I click this button"). Narrate the
   *meaning* ("the lock is mutual").
2. **Silence after verdicts.** Let the gold breath land for a beat —
   the room reacting is the point.
3. **The last sentence is the product name.** "Every argument leaves
   a receipt." Stop talking.
