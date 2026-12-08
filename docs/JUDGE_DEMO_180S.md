# The 180-Second Judge Walkthrough

*The official three-minute demo. Every click, every page, every
sentence, with timing. Written so the judge never has to guess.*

The walkthrough is structured as three questions, one per minute:

- **Minute 1 — What is this?**
- **Minute 2 — Why is this different?**
- **Minute 3 — Why should it win?**

Every click answers the next question before the judge asks it. If a
judge ever needs an explanation, the interface has failed — so the
interface does the explaining, and the script stays out of the way.

---

## MINUTE 1 — *What is this?* (0:00 – 1:00)

### 0:00 – 0:12 · Landing (`/`)

**DO:** open `/`. Hands off. Let the floor breathe for three full
seconds before speaking.

**Judge sees:** true-black room, violet aurora, a live feed, a hero
receipt, one gold accent reserved for settled truth.

**Say:**
> "This is Receipts. Every argument leaves a receipt. Disagreements
> become markets, markets settle on truth, and the truth mints proof
> you can verify and keep."

**Judge should understand:** this is a product about *endings*, not
about trading.
**Emotional reaction:** "this is calm, and it's alive" — the opposite
of every trading app they've seen.

### 0:12 – 0:25 · The feed is real

**DO:** hover the feed; the numbers drift with activity; a toast
announces a join.

**Say:**
> "The feed is alive because the world behind it is — the motion you
> see is state, not decoration. Odds drift, crowds join, evidence
> lands."

**Judge should understand:** there's an engine underneath; nothing is
a mockup screenshot.
**Emotional reaction:** curiosity — "why does it breathe faster
there?"

### 0:25 – 0:45 · Forge a market (`/create`)

**CLICK:** `CREATE A RECEIPT` (header) → `/create`.
**TYPE:** *"The derby ends scoreless in the first half."*
**CLICK:** category chip → counterparty → `OPEN THE NEGOTIATION`.

**Say:**
> "Start from the disagreement itself. The claim becomes the market.
> And notice — we don't set the odds. The two people who actually
> disagree will."

**Judge should understand:** the input is an *argument*, not a
prediction ticker.
**Emotional reaction:** recognition — "I've had this argument."

### 0:45 – 1:00 · The Arena, first contact (`/negotiate`)

**DO:** land on the Arena. Move the slider once. Do not lock yet.

**Say:**
> "Two positions, one meeting point. They'll negotiate before
> anything locks."

**Judge should understand:** fairness is built in at the opening, not
asserted at resolution.
**Emotional reaction:** anticipation — the meeting-point visual makes
agreement feel inevitable.

---

## MINUTE 2 — *Why is this different?* (1:00 – 2:00)

### 1:00 – 1:20 · Negotiation → mutual lock

**DO:** drag the slider to 62 → commit → counter lands → meet →
**LOCK**. The five-stage vault commit runs with operation-accurate
labels; the vault address is visible *before* publish; the LOCKED
line carries the signature.

**Say:**
> "Real counters, real concessions. When both sides agree, stakes
> enter a commitment vault — and locked means locked."

**Judge should understand:** the market's honesty comes from mutual
consent, enforced by state.
**Emotional reaction:** trust — the commit choreography reads as
serious engineering.

### 1:20 – 1:40 · The resolution chamber (`/resolve`)

**CLICK:** through to `/resolve`. Post the evidence anchor; a
challenger posts a bond; quorum attests.

**Say:**
> "Evidence anchors on-chain. A challenge costs a bond — disagreeing
> isn't free. Quorum attests before any payout is considered."

**Judge should understand:** truth-finding is a *protocol phase*, not
a resolver's whim.
**Emotional reaction:** respect — this is the part every other market
skips.

### 1:40 – 2:00 · The guard ledger — the refund invariant

**DO:** scroll to the guard ledger — four named guards. **CLICK:**
run the *honest simulation* of a guard failure. Watch the full
choreography: `GUARD FAILED → REFUND AUTHORIZED → vault sweep →
stakes returned → RECEIPT GENERATED · REFUND SETTLED`.

**Say:**
> "This is the law: the protocol can fail to pay — it can never
> wrongfully pay. Any guard fails, and every stake returns in full.
> We demo the refund because refunds are the invariant working, not
> breaking."

**Judge should understand:** *why this product can be trusted with
real money.*
**Emotional reaction:** this is the moment — "oh, they thought about
the failure case first."

---

## MINUTE 3 — *Why should this win?* (2:00 – 3:00)

### 2:00 – 2:25 · The receipt (`/receipt`)

**DO:** open the receipt. **CLICK:** `VERIFY PROOF` →
`PROOF VERIFIED · HASH + CHAIN + IDENTITY`.

**Say:**
> "The receipt is canonical, content-hashed data. The proof
> recomputes from the content — the settlement anchors to the ledger
> (simulated in demo, real on devnet) — and the commitment names this
> exact market."

**CLICK:** `FORGE A COPY` — one field alters → **verification
fails**.

**Say:**
> "And when someone forges a receipt — we invite the attack — the
> proof breaks. The artifact defends itself."

**Judge should understand:** the ending is *checkable by anyone,
forever*.
**Emotional reaction:** delight — judges remember the tamper demo.

### 2:25 – 2:40 · One interface, two worlds (adapter seam)

**CLICK:** the adapter pill in the header → the popover shows
`SIMULATED LEDGER` and `PM-AMM · DEVNET`. Escape to close.

**Say:**
> "Everything you saw ran on a deterministic demo ledger — no wallet,
> no fees. Switch the adapter and the same pixels execute real
> transactions on Solana devnet. The UI never imports blockchain
> code."

**Judge should understand:** architecture quality — the bounty
track's abstraction is *testable in ten seconds*.
**Emotional reaction:** "this team sweats the seams."

### 2:40 – 2:52 · The Wall (`/wall`)

**CLICK:** through to `/wall`.

**Say:**
> "Every settled argument, museum-grade. This is the memory layer of
> disagreement — proof the internet keeps."

**Judge should understand:** the flywheel — receipts compound into a
public record.
**Emotional reaction:** "I want to scroll this."

### 2:52 – 3:00 · The close

**DO:** land on a receipt's share card (1200×630). Full stop.

**Say:**
> "Questions become markets. Markets attract evidence. Evidence
> determines outcomes. Outcomes become permanent receipts."

**(beat)**

> "Every argument leaves a receipt."

**Emotional reaction:** the sentence and the screen agree. Done.

---

## Click ledger (13 clicks, 9 surfaces)

| # | Time | Click / action | Surface | Purpose in the story |
|---|---|---|---|---|
| 0 | 0:00 | open | `/` | the thesis on screen |
| 1 | 0:25 | CREATE A RECEIPT | header | argument as input |
| 2 | 0:28 | type claim | `/create` | the market is the claim |
| 3 | 0:38 | OPEN THE NEGOTIATION | `/create` | humans set the odds |
| 4 | 1:04 | slider + commit + LOCK | `/negotiate` | mutual consent |
| 5 | 1:22 | evidence anchor + bond | `/resolve` | truth-finding phase |
| 6 | 1:44 | guard-failure simulation | `/resolve` | the refund invariant |
| 7 | 2:02 | VERIFY PROOF | `/receipt` | trustless ending |
| 8 | 2:12 | FORGE A COPY → HASH MISMATCH | `/receipt` | the artifact defends itself |
| 9 | 2:25 | adapter popover | header | demo ↔ devnet, zero UI change |
| 10 | 2:40 | open Wall | `/wall` | the memory layer |
| 11 | 2:52 | share card | `/receipt` | proof that travels |
| 12 | 2:58 | final frame | — | the sentence |

## Contingencies (rehearsed answers, never improvised)

| If this happens | Do this | Say this |
|---|---|---|
| Devnet RPC slow | adapter stays on demo ledger | "demo ledger by design — the devnet probe passed in our test suite" |
| Toasts cover content | footer `RESET DEMO STATE` | "judges press this button — it was built to be pressed" |
| Judge interrupts with a question | answer in ≤15 seconds, resume at the next beat | see [JUDGE_FAQ.md](JUDGE_FAQ.md) |
| Slider mis-drags | re-drag; nothing locks until commit | "nothing is committed until both sides agree — that's the point" |
