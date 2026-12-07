# RC-2 · Final Elite Report

**Operation Black Diamond · Final Elite Pass — 2026-12-07**
Mandate: transform "excellent software" into "the project everyone
remembers after Demo Day", without breaking a single verified thing.
Rule Zero held throughout: every observation in this report was
reproduced in the running production build before it was acted on,
and every fix was re-measured after landing.

---

## 1 · Hostile audit — what a judge would have caught

Two real, judge-visible defects survived RC-0 and RC-1. Both lived on
the exact surfaces a judge touches in the first 90 seconds.

### Finding 1 — the identity system leaked (HIGH)

**Evidence (reproduced).** Screenshots of the production build at
1440×900: the landing hero's floating receipt cards rendered "A",
"J", "M" in circles (`/`); the Arena rendered "A" and "M" at 48 px
(`/negotiate`); the Verdict Chamber repeated them (`/resolve`); every
Wall card repeated them again (`/wall`).

**Root cause.** `grep -rn "charAt(0)"` returned exactly two hits:
`components/ui/ReceiptCard.tsx:59` and
`components/ui/ParticipantBadge.tsx:20`. RC-1 rebuilt the avatar
system as deterministic geometric seals (`components/social/Avatar.tsx`)
and wired it into `FeedCard`, `market/[id]` and `profile/[handle]` —
but these two components kept their pre-RC-1 monogram rendering. The
result contradicted the product's own documentation
(`docs/SOCIAL_ENGINE.md` §"Avatars and identity": "same handle → same
face everywhere") on the four most-visited surfaces.

**Fix.** `ParticipantBadge` now composes the canonical `Avatar`
component (the letter-circle span, its hand-rolled gradient and its
box-shadow are deleted — one identity implementation in the product);
`ReceiptCard` swaps its participant monograms for `Avatar size="xs"`.
Because every roster handle is `@`-prefixed everywhere (roster,
engine, wall data; `profileFor()` normalizes route params to `@`),
the hash input is identical on every surface — one handle, one mark,
guaranteed.

**Verified after.** Browser screenshots: Alex wears the same gold
dot-seal in the arena that his handle derives everywhere; Mara's
violet quarter-disc seal is pixel-identical to her profile hero mark.
`grep -rn "charAt(0)"` across `app/ components/ lib/` now returns
zero hits.

### Finding 2 — seals escaped their boxes (HIGH)

**Evidence (measured, not eyeballed).** In the live DOM of the
production build:

| Page | Seals measured | Oversized (>50 px) | Worst width |
| --- | --- | --- | --- |
| `/market/m-2002` (before) | 26 | 12 | **237 px** |
| `/discover` (before) | 100 | 11 | 169 px |
| `/market/m-2002` (after) | 26 | **0** | 48 px |
| `/discover` (after) | 101 | **0** | 28 px |

The market-detail page — the most likely click after "Find your
fight." — rendered a full-width mosaic of giant identity marks under
"PARTICIPANTS". To a judge this reads as broken layout, not style.

**Root cause.** The Avatar root element was a `<span>` with `h-6 w-6`
utilities — but width/height do not apply to `display:inline` boxes.
Whenever the Avatar sat *inside* an `AvatarStack` wrapper span (rather
than being a direct flex child), the box collapsed and the inner SVG's
`h-full w-full` resolved against the containing block: 237 px on a
237 px-wide card. Surfaces that passed the Avatar directly into flex
containers (arena, profile, principal cards) looked correct, which is
why earlier walkthroughs missed it.

**Fix.** Structural, not cosmetic: the Avatar root is now
`inline-flex` (dimensions always apply, never breaks text flow), and
`AvatarStack`'s wrapper spans are `inline-flex`. The mark can no
longer outgrow its box in *any* parent context — the bug class is
extinct, not patched over.

---

## 2 · Demo choreography — the three-minute path, end to end

Driven on the production build (`next start`, not dev), full path:

1. **Forge** — typed a claim, engine reads, rules generate, market
   forged; the living floor fires toasts in parallel ("Rafa moved YES
   to 53%"). Disabled-state discipline verified: every control that
   can't act is honestly disabled during the forge.
2. **Negotiate** — keyboard-only: 15× ArrowLeft on side A, 10×
   ArrowRight on side B. The offer ledger records every value-changing
   keyup (the debounce design works: non-value keys minted nothing),
   the meet-point fired at gap 4 ≤ tolerance 10, and the CTA
   transformed from disabled "Drag until you meet" to gold
   "Lock it in" — communicated entirely through keyboard.
3. **LOCK** — the room answers: gold headline, LOCKED with depth
   glow, `TX WCxDq261…vP3L`, vault seeded, auto-commit fired exactly
   once (single-fire ref re-audited).
4. **Resolve** — the console plays the truth pipeline: challenge bond
   posted, evidence anchored, quorum attests, GUARDS PASSED · payout
   authorized, settlement sweep. Every step is legible, timestamped,
   honest.
5. **Receipt** — the climax: "THE ARTIFACT · SCREENSHOT-WORTHY BY
   DESIGN", full provenance (initial belief → locked 52% NEGOTIATED →
   evidence → quorum → proof hash → signature → market/settlement
   addresses), and the honesty row that never lies about the network:
   "DEVELOPMENT · SIMULATED LEDGER".

Zero console errors. Zero page errors. On every route visited.

---

## 3 · Judge edge cases re-verified

- Unknown market deep link (`/market/MKT-0042`): branded empty state —
  "This market isn't on the floor." with a real CTA. No dead end.
- Unknown profile deep link: graceful "hasn't staked a claim" state
  with pointers to the regulars.
- Truly unknown route: honest 404 — "404 · OFF THE RECORD / This page
  never left a receipt." with two recovery CTAs.
- Route sweep: `200` on all nine real surfaces (static + dynamic),
  `404` on `/nonexistent` — correct HTTP semantics throughout.
- Reset Demo State sheet: opens in the product's own chrome (never an
  OS dialog), **Escape closes it** (verified live), focus trap and
  restore code re-audited line by line.

---

## 4 · Design system consistency audit (evidence)

- **Icon system:** 55 canonical icons; stroke widths measured across
  `components/`: 50 × 1.5 (canonical), 3 × 1.3 (documented inner-detail
  exceptions: flame core, spark arm, wallet latch), 2 × 1.4 (the
  torn-receipt brand glyph). One 24px grid, round joins, `aria-hidden`
  by default. Zero duplicate drawings.
- **Color tokens:** raw hex appears only where Tailwind classes cannot
  (inline SVG gradient stops, the CSS-independent `global-error.tsx`
  fallback, OG image renderer) — and every value is a locked palette
  token (`#efc98a` gold-soft, `#a78bfa` violet-neon, `#c9baff`
  lavender, `#f7dcab` cream, `#7c5cff` violet-electric). No accidental
  hues.
- **Glass discipline:** one source of glass truth (`.glass`,
  `.glass-deep`, `.edge-glow`); new surfaces compose these primitives
  rather than re-deriving them.
- **Typography:** three-family system (Space Grotesk display / Inter
  body / IBM Plex Mono data), `display: swap`, latin subsets; the
  four-tier opacity hierarchy (88/75/60/50) from RC-1 stands; the
  AA math against `#050505` stands (informational text ≥ /50 =
  5.30:1). Micro-labels remain mono/tracked and deliberate.

---

## 5 · Accessibility (keyboard-first walkthrough, not a checklist)

- Full negotiation achievable with arrow keys alone (verified).
- Sliders announce as "Side A probability — Alex" / "Side B…" (verified
  in the accessibility tree).
- Escape closes dialogs (verified live); `role="dialog"` +
  `aria-modal` + focus restore in code.
- Skip link, global `:focus-visible`, `aria-live="polite"` toasts,
  tabular numerals, coarse-pointer 44px targets: re-audited, intact.
- Reduced motion: CSS kill-switch + `MotionConfig reducedMotion="user"`
  + engine stillness (re-verified in code; unchanged by RC-2).

---

## 6 · Performance (measured)

- **Bundle:** shared first-load JS **103 kB**; largest route
  `/market/[id]` at **284 kB**; typical routes 256–275 kB. Unchanged
  by RC-2 (the avatar fixes moved markup, not bytes — both diffs are
  net-negative lines).
- **Fonts:** `display: swap`, latin subsets, zero bitmap payloads
  anywhere in the app shell.
- **Runtime:** zero console errors/warnings on all routes; zero page
  errors; hydration is deterministic by construction (pure hash math
  for identity, no time/randomness in render).
- **Layout risk removed:** Finding 2 was also a layout-stability
  hazard (a 237 px mark inside a stats row cannot reflow gracefully);
  with `inline-flex` roots, seal geometry is now parent-independent —
  the class of shift is structurally impossible, not just absent.

---

## 7 · Documentation & open-source readiness

- `docs/SOCIAL_ENGINE.md`'s identity invariant ("same handle → same
  face everywhere") is now true on every surface — the docs stopped
  being aspirational.
- CHANGELOG carries the full RC-2 record (this report is its
  long-form companion).
- README + 16 docs remain link-clean; 27 Mermaid diagrams across 10
  files stand accurate against the implementation (RC-1 verification
  unaffected by RC-2's three-file scope).

---

## 8 · Architecture improvements

RC-2's fixes *removed* code rather than adding systems:

- `ParticipantBadge` lost its private avatar implementation (gradient
  math, box-shadow recipe, sizing table) and now composes the one
  canonical component — the "identity" boundary is now enforced by
  construction: there is exactly one way to render a person.
- `ReceiptCard` lost its second copy of the same recipe.
- The `inline-flex` root turns a fragile layout contract ("Avatar
  must be placed directly in a flex container") into a non-issue —
  the component is now context-free, which is what "reusable" means.

---

## 9 · Remaining trade-offs (honest ledger)

1. **The simulated ledger says so.** Receipts are honest about
   "DEVELOPMENT · SIMULATED LEDGER" in the default demo adapter; the
   pm-AMM adapter prints devnet reality instead. This is the correct
   trade-off (no secrets, deterministic demos) and it is *visible*
   rather than hidden — judges get the truth without asking.
2. **Archived wall receipts have no detail pages** — cards render as
   museum pieces with an ARCHIVED tag instead of fake links. The
   deeper archive remains a real-product future, not a demo mock.
3. **Crowd seals in dense stacks** overlap at -8 px by design at xs;
   at 16 px they are recognizable but intentionally compact — identity
   reads from the shape at 16 px+ (verified on profile page stacks),
   while overflow chips (+N) carry the count.

---

## 10 · Final verification ledger

| Check | Result |
| --- | --- |
| `tsc --noEmit` | exit 0 |
| Production build (`next build`) | exit 0 · 16/16 routes |
| Engine suite (`scripts/engine-test.ts`) | ALL PASSED (incl. refund invariant) |
| Adapter suite (`scripts/phase3-test.mts`) | ALL PASSED (incl. live devnet probe, blockhash pipeline) |
| Route sweep | 200 ×9 real surfaces · 404 unknowns |
| Browser choreography (create → receipt) | complete, zero console/page errors |
| Keyboard-only negotiation | complete (meet → lock) |
| Escape-close on dialog | verified |
| Seal sizing measurement (127 marks, 2 pages) | 0 oversized |
| Monogram grep (`charAt(0)`) | 0 hits |
| Mobile 390×844 walkthrough | clean |
| Icon stroke audit | 50×1.5 + 5 documented exceptions |
| Docs link + diagram audit | intact (RC-1 baseline) |

## 11 · Verdict

The two findings fixed here were the last things standing between the
product and the phrase "this team sweats details": prototype-grade
monograms on the hero, and a layout leak on the page a judge opens
second. Both are gone, measured, and structurally impossible to
regress.

**Release Candidate 2 is approved. The demo path is choreographed
end to end, the identity system is finally whole, and nothing visible
remains that a hostile panel could call unfinished.**

*"Every argument leaves a receipt" — and every participant now leaves
a mark that is theirs alone.*
