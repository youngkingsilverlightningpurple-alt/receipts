# The Social Engine

`lib/social/` — the living world. The Truth Engine decides what is
true; the Social Engine decides what the room *feels like*: crowds
gathering, comments landing, evidence arriving, toasts breathing.

## What lives here

| Module | Responsibility |
|---|---|
| `types.ts` | `FeedMarket`, `EvidenceCard`, `World`, activity events — the social vocabulary |
| `roster.ts` | the trader roster (identities, avatars, seeds) — 302 lines of deterministic people |
| `world.ts` | derived selectors: `fmtSOL`, `relTime`, `stampOf`, `joinsOf`, odds drift, crowd math |
| `store.tsx` | the `SocialProvider` — world state, activity stream, toasts, actions |
| `shareImage.ts` | canvas-rendered 1200×630 share cards, downloaded as PNG |

## The world simulation

The social store keeps a `World` of markets parallel to (and
consistent with) the engine's market. The canonical market is the
same object from both sides — the feed bridges the engine's in-flight
market read-only (`InFlightCard`) rather than duplicating it.

Activity types include joins, comments, reactions (`insight`,
`shield`, `flame`), evidence attachments, milestones and settlements.
Three honest-display rules, established in audit:

- **Append-only stakes.** Crowd stakes are never removed within a
  session; displays cap at the recent 14 joins. The pool number
  always agrees with the ledger.
- **Recency, not fantasy.** Odds drift and "hot" pulses derive from
  actual event ages (120 s windows), not random jitter.
- **Counted truth.** Comment counts, evidence counts and participant
  counts come from array lengths, never from decorative numbers.

## Store actions

```ts
useSocial() → {
  world, activity, toasts, hydrated, now,
  joinMarket(marketId, side)
  postComment(marketId, body, quotesEvidence)
  attachEvidence(marketId, card)
  react(marketId, threadId, kind, isReply?, replyId?)
  …
}
```

Each action patches the world immutably (`patchMarket(world, id, fn)`)
and appends an activity event. The store also fires **milestone
toasts** (first crowd, evidence landed, market heating up) — capped
at 3 visible, 4.6 s lifetime, never blocking.

## Timer hygiene

The store runs a single 2.4 s world tick (`TICK_MS`) plus per-toast
timers — every one of them has a matching `clearInterval`/timeout
cleanup in the effect's return (verified in the OBSIDIAN sweep: three
intervals, three cleanups, no leaks).

## The activity flow

```mermaid
flowchart LR
    subgraph SOURCES
        UJ["user joins / comments / reacts / attaches"]
        WS["world tick — drift, milestones"]
        EN["engine events — locked, resolved, refunded"]
    end
    SOURCES --> ACT["activity stream (append-only)"]
    ACT --> TOASTS["ActivityToasts<br/>max 3 · 4.6 s · aria-live"]
    ACT --> DRIFT["odds drift · heat · recency displays"]
    ACT --> MI["Motion Intelligence<br/>networkActivity + urgency (observed)"]
```

The motion engine consumes the activity stream to compute
`networkActivity` (recency-weighted pulse) — a busy room breathes
brighter and moves slightly faster; this is the room being alive, not
a screensaver.

## Evidence cards

Evidence has its own UX (`EvidenceBoard`): preview cards with
verification badges, source glyphs, deterministic anchors — and a
drag-and-drop attach flow with a hashing → anchoring → verified
choreography whose cadence comes from `intent("converge")` (the
motion language), not hardcoded timers. Reduced-motion users see the
entry simply appear, verified — no theater.

The board never touches the engine's evidence ledger: social evidence
and engine evidence are separate ledgers with different jobs (display
vs. guard evaluation), and neither pretends to be the other.

## Sharing — the receipt as social currency

`ShareReceipt` + `shareImage.ts`:

- **Share link** carries the receipt itself — compact JSON in the URL
  (transparent, debuggable, no server). Whoever opens it sees *the*
  shared receipt ("THE ARTIFACT · SHARED COPY"), not their own state.
- **Copy proof** puts `RECEIPT-Nº · PROOF … · link` on the clipboard.
- **Download image** renders a 1200×630 canvas card with proof
  included, with an honest "RENDERING SHARE CARD…" state.
- **X / Telegram** intents carry text + URL; **Discord** (no web
  intent) copies + opens, with its own confirmation state so one
  button's "Copied" never speaks for another's.

Every confirmation choreography is per-button state (`idle → done`),
auto-resetting after ~2.2 s — no shared "copied" flag that lies.

## Avatars and identity

`Avatar.tsx` derives deterministic gradient identities from handles
(same handle → same face everywhere), with stacks (`AvatarStack`)
for crowds. No external avatar service, no network, no layout shift.

## Where social meets truth

```mermaid
flowchart TD
    FEED["FeedCard (social market)"] -->|"settles via world"| W["Wall receipt artifact"]
    ENG["Engine market"] -->|"RECEIPT_GENERATED"| ART["Receipt page artifact"]
    ART --> SHARE["ShareReceipt → guest receipt URL"]
    W --> SHARE
```

Both paths end in the same artifact: a receipt that carries its own
proof, shares itself, and verifies itself — the social layer makes it
travel; the Truth Engine makes it true.
