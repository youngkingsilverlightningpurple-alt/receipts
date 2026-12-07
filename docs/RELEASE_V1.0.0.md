# Receipts — v1.0.0 Gold Master Release Dossier

Date: 2026-12-07 · Release operation: DIAMOND LAUNCH · Rule Zero
applies to every claim below: evidence before action, verification
before every commit.

The product was frozen before this pass began. Everything here is
release engineering: audits, fixes of release-blocking defects,
community files, deployment configuration, and rehearsal. No features
were added.

---

## 1 · Release readiness report

### Repository audit (Phase 1 — all verified, not assumed)

| Check | Result | Evidence |
|---|---|---|
| Working tree clean | PASS | `git status` empty before work began |
| Branch | `main` | `git branch --show-current` |
| Secrets / API keys | NONE | Pattern scan over all 110 tracked files (`sk-`, AKIA, ghp_, 30–60 digit runs, private-key markers, mnemonics). One hit: `VaultAddr111…` in `scripts/phase3-test.mts` — the Solana placeholder-address convention in a test fixture, not a secret |
| `.env` tracked | **FOUND & FIXED** | `.env` was committed before the RC-3 ignore rule; tracking survives ignore rules. Its only variable was a dead `DATABASE_URL` (`file:` sandbox path, zero references in the codebase). Untracked from the index; `.env.example` remains the canonical env documentation |
| Build artifacts tracked | NONE | No `.next/`, no logs, no screenshots in the tree; `package-lock.json` already untracked (Bun canonical) |
| TODO / FIXME / debug code | NONE in shipped sources | Grep sweep; the only console output is the dev-gated `console.error` in `app/error.tsx` and the test suites' own reporting |
| Dead code | `audit:tokens` was dead on every clone | `scripts/rc3_audit.py` hardcoded the original sandbox root. Root now derives from the script's own location; verified working from an unrelated working directory (73 files, 17,466 LOC) |
| Duplicated files | 0 | SHA-256 content groups over all tracked files |
| Broken documentation links | 1, FIXED | Root `SECURITY.md` linked `../../issues`, which resolves outside the repo; GitHub has no reliable root-relative syntax for app routes (verified against github/markup#1502). Link became plain text |
| Diagrams | Intact | Mermaid blocks in `docs/` untouched and referenced correctly |

### Verification pipeline (Phase 2 — final numbers)

| Gate | Result |
|---|---|
| `tsc --noEmit` | exit 0 |
| Engine suite (`bun scripts/engine-test.ts`) | ALL PASSED — lifecycle, refund invariant, receipt integrity, input guards |
| Adapter suite (`bun scripts/phase3-test.mts`) | ALL PASSED — contract, refund path, failure injection, idempotency, sealing, config refusal, **live devnet probe (`solana-core 4.5.0-rc.1`)** |
| Production build (`next build`) | exit 0, **16/16 routes** |
| Shared first-load JS | **103 kB** — unchanged from the pre-release baseline |
| Route sizes | landing 5.34 kB · create 5.23 · discover 2.53 · negotiate 12.3 · resolve 8.72 · receipt 10.0 · wall 4.13 · market 10.2 · profile 6.86 kB |

The only byte delta in the whole release: metadata-shell routes
(`_not-found`, `apple-icon`, `manifest`, `opengraph-image`, `robots`,
`sitemap`) grew 138 → 157 B — the document-title template reference.
Zero product-bundle regression.

### Shipped improvement: per-route document titles

**Before:** every route rendered the identical tab title
(`Receipts — Every argument leaves a receipt.`) — a first-time
visitor switching tabs could not tell screens apart, and history
entries all read the same.

**After:** root `title` became a template (`%s — Receipts`) and eight
segment layouts (all `"use client"` pages cannot export metadata)
provide server-safe titles, including dynamic ones:

| Route | Title |
|---|---|
| `/` | Receipts — Every argument leaves a receipt. |
| `/discover` | Discover markets — Receipts |
| `/market/m-1001` | Bitcoin prints $150k before 2027. — Receipts |
| `/market/m-9999` | Market not found — Receipts |
| `/negotiate` | The Arena — Receipts |
| `/resolve` | The resolution chamber — Receipts |
| `/receipt` | Your receipt — Receipts |
| `/wall` | The receipt wall — Receipts |
| `/profile/alexhunt` | Alex (@alexhunt) — Receipts |
| `/profile/ghost` | Unknown trader — Receipts |
| `/create` | Forge a market — Receipts |

Dynamic titles come from the deterministic world seed
(`seedWorld`) and the roster (`profileFor`) — pure data modules, safe
in `generateMetadata`. Verified on the production build.

### Deployment rehearsal (Phases 7–8 — on the real production server)

- **Route sweep:** 17 URLs — 16 × HTTP 200, unknown route 404.
  Includes `manifest.webmanifest`, `robots.txt`, `sitemap.xml`,
  `opengraph-image`, `apple-icon`, `icon.svg`, and dynamic routes
  with seeded IDs.
- **Console / page errors:** zero on a fresh session at human pace,
  desktop (1440×900) and mobile (390×844), across `/`,
  `/discover`, `/market/m-1001`, `/negotiate`, `/resolve`,
  `/receipt`, `/wall`, `/profile/alexhunt`, `/create`, `/nope-404`.
  (An earlier sweep showed RSC-prefetch fetch failures — adjudicated
  as restart-induced transients from a stale-chunk session, not
  product behavior: a fresh session is clean.)
- **Keyboard journey, end to end (certified):** focus slider →
  trusted arrow burst → the 550 ms debounce commits exactly ONE
  offer (`45(OPENING)`; the two-counter-per-side economy survives a
  25-key burst by design) → engine positions within threshold 8 →
  `Lock it in` enables → `Enter` → **LOCKED** (`finalOdds 43`, the
  meet point) → auto-commit → **LIVE**. Engine state verified from
  persisted storage at each step.
- **Dialog contract:** reset sheet opens with `role="dialog"`,
  `aria-modal="true"`, labeled; `Escape` closes; focus returns to
  the trigger button. Wallet picker uses the same pattern
  (`aria-label="Choose a wallet"`), `aria-expanded` on the trigger.
- **Wallet honesty:** with zero injected providers, detection returns
  an empty list; a connect attempt fails with a typed message
  ("No Solana wallet detected in this browser" + install hint) and a
  retry affordance; the demo continues without a wallet.
- **Mobile:** zero horizontal overflow at 390×844 on `/`,
  `/market/m-1001`, `/negotiate`, `/wall`, `/discover`.
- **Accessibility re-check:** skip link is the first Tab stop; both
  probability sliders are native `input[type=range]` with explicit
  `aria-label`s and an `sr-only` `aria-live` announcer.
- **Meta surfaces:** OG + Twitter tags complete on every page
  (`summary_large_image`); robots posture deliberate (public surfaces
  crawlable, interactive flows excluded); sitemap matches the public
  set; manifest served.
- **Screenshots:** `download/release-evidence/` — landing, market,
  wall, receipt, discover at 1440×900.

### Honest notes (kept out of the "Fixed" list)

- The negotiation meet-point requires offers committed through the
  debounce; a synthetic (untrusted) event harness cannot drive it —
  that is a testing-tool artifact, not a product defect (real
  keyboards/pointers emit trusted events, verified).
- ESLint is not installed; the seven `react-hooks/exhaustive-deps`
  suppressions are documented intent (each effect's omission is
  deliberate) and are inert until a lint setup exists. Adding a new
  toolchain inside the release was judged riskier than documenting
  it; it is a roadmap item.
- `next/font/google` fetches fonts at build time (one transient
  retry observed in the sandbox). Vercel's network handles this
  routinely; a fully self-hosted font pass is a roadmap item.
- Git history contains nine older auto-snapshot commits with UUID
  messages, preserved deliberately: rewriting all published-or-not
  history for cosmetics buys little — the CHANGELOG tells the real
  story, and the two commits adjacent to this release now read
  properly (see §2).

---

## 2 · Recommended commit(s)

Two commits, product change first, packaging second — the log reads
as *ship the improvement, then ship the release*:

```
feat: route-level document titles via segment layouts

- root title becomes a template ("%s — Receipts")
- eight segment layouts (pages are client components) provide
  server-safe titles, dynamic for /market/[id] and /profile/[handle]
  using the deterministic world seed and roster
- honest fallbacks: "Market not found", "Unknown trader"
- verified: build exit 0, bundle shell +19 B, product bundles
  byte-identical; titles asserted on the production server for
  static, dynamic and missing-ID routes

release: ship v1.0.0 Gold Master

- untrack .env (committed before the RC-3 ignore rule; contained a
  dead, sandbox-local DATABASE_URL with zero code references)
- make audit:tokens portable (root derived from script location)
- fix root SECURITY.md link (no reliable root-relative issue link)
- align CONTRIBUTING commit examples with actual conventional history
- add issue templates (bug/proposal), PR template, .nvmrc (Node 22),
  vercel.json (three safe hardening headers; CSP stays documented
  because connect-src depends on the runtime-configurable RPC origin)
- version 1.0.0; changelog entry with full verification evidence
```

**Why this tells the story well:** the first commit is a `feat` with
measured impact (before/after titles, bundle evidence) — it shows the
release was not just chores; the second is a `release` commit whose
body is an audit trail — every bullet is a found-defect-and-fix with
its evidence. A reviewer learns the project's discipline from the
commit log alone: nothing unverifiable, nothing hidden.

Also recommended (executed, since the repo has no remote and history
is unpublished): the preceding auto-snapshot commit's UUID message was
amended to a conventional message describing the RC-2 + RC-3 work it
actually contains.

## 3 · Tag recommendation

- **Version:** `1.0.0` (package.json already bumped)
- **Git tag:** `v1.0.0`, annotated:
  `git tag -a v1.0.0 -m "Receipts v1.0.0 — Gold Master"`
- **GitHub Release title:** `Receipts v1.0.0 — Gold Master`
- **Release notes:** [`.github/RELEASE_NOTES_v1.0.0.md`](../.github/RELEASE_NOTES_v1.0.0.md)
- **Assets:** none required — source is the artifact; deployment is
  one-click on Vercel.

## 4 · GitHub preparation (Phase 3 — done)

| Surface | State |
|---|---|
| README | Product voice, screens table, architecture paragraph, doc map, honest limitations — verified, links checked |
| LICENSE | MIT, "Receipts contributors", 2026 |
| CHANGELOG | 0.9.0 (RC-3), 0.8.0 (RC-2), 0.7.x/0.6.0 (RC-1/RC-0) + new 1.0.0 entry |
| SECURITY (policy) | Root policy + full threat model in docs/SECURITY.md; broken link fixed |
| CONTRIBUTING | House rules (Rule Zero, layering, refund invariant), verification commands, conventional commit examples aligned |
| CODE_OF_CONDUCT | Present |
| Issue templates | NEW — bug report (evidence-first, adapter/network + FSM-state fields), feature proposal (house-rank arguments) |
| PR template | NEW — verification checklist mirroring CONTRIBUTING, layering confirmation |
| Repository topics (set in GitHub UI) | `solana`, `prediction-market`, `nextjs`, `react`, `typescript`, `framer-motion`, `hackathon`, `state-machine`, `tailwindcss` |
| Repository description (set in GitHub UI) | `Every argument leaves a receipt. Disagreements become markets; truth mints an immutable, verifiable receipt — on Solana.` |
| Social preview (upload in GitHub UI) | `download/release-evidence/landing.png` is a ready candidate (1440×900) |

## 5 · Vercel deployment checklist (Phase 6)

Everything below was verified against the repository; only the
project-level UI steps remain for deploy day.

| Item | Value / state |
|---|---|
| Framework detection | Next.js (auto) |
| Build command | default (`next build`) — verified exit 0 |
| Output directory | default (`.next`) — auto |
| Install command | default; `bun.lock` present and npm/yarn lockfiles ignored — Vercel's npm install also works (no lockfile needed) |
| Node version | `.nvmrc` = 22 (committed); satisfies "Node 20+ for Next 15" in docs/DEPLOYMENT.md |
| `NEXT_PUBLIC_SITE_URL` | **SET BEFORE BUILDING** — drives `metadataBase`, canonical URLs, OG image base, sitemap entries; defaults to `localhost:3000` otherwise |
| Other env vars | none required (demo mode needs zero secrets) — five documented in `.env.example` |
| Secrets in client build | none by design (only the browser-local demo escrow keypair, documented) |
| Metadata / Open Graph / Twitter | verified complete per route (title/description/card/image) |
| Manifest | `/manifest.webmanifest` verified 200, generated by `app/manifest.ts` |
| Robots | `/robots.txt` verified — deliberate posture (public crawlable, flows excluded) |
| Sitemap | `/sitemap.xml` verified — canonical public set; **rebuild after setting SITE_URL** |
| Icons | `app/icon.svg` + `app/apple-icon.tsx` verified |
| Fonts | `next/font/google` (Inter, Space Grotesk, IBM Plex Mono) — build-time fetch, Vercel-safe; self-hosting is roadmap |
| Image optimization | no `next/image` usage — no optimizer surface to configure |
| Headers | `vercel.json` enforces `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` on all routes. CSP deliberately NOT shipped: `connect-src` must name the runtime-configurable RPC origin — add it at the edge once origins are decided (recipe in docs/DEPLOYMENT.md) |
| Caching | Vercel defaults: immutable for `/_next/static`, standard for HTML — no overrides needed |
| `private: true` in package.json | correct — prevents accidental npm publish |

## 6 · Post-deployment verification checklist (Phase 8)

Run top-to-bottom against the deployed origin. Every item was
rehearsed locally; the deployed run should reproduce the same
results.

1. **Routes (all HTTP 200):** `/` · `/wall` · `/discover` · `/receipt`
   · `/create` · `/negotiate` · `/resolve` · `/market/m-1001` ·
   `/profile/alexhunt` · `/manifest.webmanifest` · `/sitemap.xml` ·
   `/opengraph-image` · `/apple-icon` · `/icon.svg`
2. **404:** `/this-route-does-not-exist` → 404 page renders, titled
   brand default, no stack trace
3. **Titles:** spot-check three — landing (brand), `/market/m-1001`
   (argument headline), `/profile/alexhunt` (name (@handle))
4. **Canonical/OG:** view-source on `/` — `metadataBase`,
   `og:image` and sitemap `<loc>`s all carry the deployed origin
   (fails loudly if SITE_URL was set after the build → redeploy)
5. **Headers:** `curl -I` → `x-content-type-options: nosniff`,
   `referrer-policy: strict-origin-when-cross-origin`,
   `permissions-policy` present
6. **Console / errors:** fresh private window, walk all routes,
   desktop 1440×900 + mobile 390×844 → zero console errors, zero
   page errors
7. **Mobile:** no horizontal scroll on any swept route
8. **Keyboard:** first Tab = skip link; Arena: arrow burst on a
   slider → offer commits → `Lock it in` enables → `Enter` → LOCKED
   → LIVE; `Escape` closes the reset sheet, focus returns
9. **Mode pill:** header reads DEMO · DEVELOPMENT on fresh storage;
   config pill switches to pmamm/devnet without UI change
10. **Wallet:** CONNECT WALLET with no provider → typed honest
    failure + retry; with Phantom connected → address + devnet
    balance path; devnet airdrop works when rate-limit allows
11. **Demo journey:** create → negotiate → lock → resolve (payout
    AND refund paths) → receipt → verify proof → share card
12. **Performance spot-check:** landing LCP < 2.5 s on the deployed
    origin (shared JS 103 kB, static shell)

## 7 · Final 3-minute judge demo script

**Story, not features.** One sentence per beat; the screen does the
talking. The demo boots in demo mode — say so once, honestly.

- **0:00 — Landing (the hook).** "Two people disagree on the
  internet. What happens next? Everyone forgets — or everyone
  remembers a version that never happened. Receipts makes the ending
  undeniable." Point at the live floor: "This feed is alive — odds
  drift because activity happens. And notice: gold appears only on
  truth."
- **0:30 — The Arena (`/negotiate`).** "This is the argument as a
  market. Alex says Bitcoin hits $150k; Mara says no. They
  negotiate the odds — I drag until the meeting point appears."
  Use the keyboard: arrow burst → offer commits → `Lock it in`.
  "Real counters, capped at two per side — like real concessions.
  Locking is mutual."
- **1:00 — The vault.** "Stakes enter a commitment vault — five
  stages, operation-accurate, the vault address shows before
  publish, and the LOCKED line carries the transaction signature.
  Locked is locked."
- **1:20 — The Resolution Chamber (`/resolve`).** "Evidence lands on
  the record, a challenger posts a bond, quorum attests. Then the
  part that makes this more than a prediction market: four named
  guards. The protocol can fail to pay — it can never wrongfully
  pay. If a guard fails, every stake returns in full. A refund is
  the invariant succeeding, not an error."
- **2:00 — The receipt (`/receipt`).** "The outcome mints as a
  receipt: canonical JSON, a deterministic proof that recomputes
  from the content — tamper it and verification breaks — on-chain
  settlement facts, and a share card. This is the artifact the
  internet keeps."
- **2:20 — The Wall (`/wall`).** "Every settled argument, a museum.
  This is what legibility looks like after the argument is over."
- **2:40 — Trust, briefly.** "The engine is a typed state machine —
  illegal transitions throw. The demo runs a deterministic ledger
  with zero secrets; the same UI runs on devnet behind one adapter
  interface. The full threat model and the honest limitations are
  in the docs."
- **2:55 — Close.** "Every argument leaves a receipt."

**If time collapses to 90 seconds:** Arena → vault → guards line →
receipt. The invariant sentence survives every cut.

## 8 · Final 30-second elevator pitch

> People argue on the internet, and the ending is always the same:
> forgotten, or rewritten. Receipts turns an argument into a market.
> The two sides negotiate the odds, stakes lock in a vault, and the
> Truth Engine decides — four named guards, one law: it can fail to
> pay, it can never wrongfully pay. The verdict mints a receipt with
> a proof that recomputes from its own content — immutable,
> verifiable, shareable. Every argument leaves a receipt. On Solana.

## 9 · Top 10 judge questions

1. **"Is the resolution centralized?"** The Truth Engine is a typed
   FSM with four named, inspectable guards; evidence, challenges and
   quorum are part of the flow. Full audit-grade decentralized
   resolution is out of scope for this build and documented in
   docs/KNOWN_LIMITATIONS.md — the state machine and guard ledger are
   designed so the decision procedure is replaceable, not implied to
   be trustless yet.
2. **"What if the oracle lies?"** The refund invariant is the answer:
   the protocol can fail to pay, never wrongfully pay. Anything short
   of all-guards-pass refunds per-owner. We fail toward refunds.
3. **"Is real money involved?"** No — demo mode is a deterministic
   in-memory ledger with zero secrets; devnet executes the pmamm
   adapter path. The honest settlement when identity can't be proved
   is a refund, by design.
4. **"Why would anyone use this over a normal prediction market?"**
   Markets here are forged from the argument itself — negotiation is
   the product, the receipt is the artifact, and the wall is the
   memory. A normal market prices the claim; Receipts settles the
   disagreement and keeps the proof.
5. **"How do I know the receipt wasn't edited?"** The proof is a
   deterministic content hash that recomputes from the receipt's
   canonical JSON; edit a character and verification breaks. Sealed
   to on-chain settlement facts.
6. **"What happens if negotiation never converges?"** Two counter
   offers per side, then the seeded fallback — recorded honestly as
   `FALLBACK_SEEDED` on the receipt. The demo cannot die.
7. **"Where does the wallet key live?"** The demo escrow keypair is
   generated locally in the browser and persisted to localStorage,
   documented as a demo artifact. No secrets in the client build.
8. **"What did you build yourselves vs. glue?"** Everything in
   `lib/` and `components/` is original: the FSM, negotiation
   protocol, guard ledger, receipt sealing, social world, motion
   engine, adapter layer. Dependencies: Next/React, Tailwind,
   framer-motion, @solana/web3.js.
9. **"Why is it fast?"** Static-first shells (16 routes, shared JS
   103 kB), one rAF motion loop that writes CSS variables, canvas
   that sleeps when idle, one-writer engine. Budgets in
   docs/PERFORMANCE.md.
10. **"What's next after the hackathon?"** Mainnet adapter behind the
    same interface, signature-backed identity (the proof is already
    signature-shaped), offline receipts, shareable wall collections.

## 10 · Final certification (Phase 12)

| Gate | State | Evidence |
|---|---|---|
| Production build passes | ✅ | exit 0, 16/16 routes (final run) |
| Tests pass | ✅ | engine + adapter suites, live devnet probe |
| Typecheck passes | ✅ | `tsc --noEmit` exit 0 |
| Documentation complete | ✅ | 23 docs, 0 broken links after fix |
| Git clean | ✅ | tree clean; commits staged as §2 |
| No secrets | ✅ | scan clean; `.env` untracked; only placeholder-address fixture hit |
| Accessibility verified | ✅ | keyboard journey end-to-end, dialog contract, skip link, ARIA sliders, reduced-motion honored (engine stillness) |
| Performance verified | ✅ | shared JS 103 kB unchanged; bundle table recorded; zero product-bundle regression |
| Mobile verified | ✅ | 0 px overflow on 5 routes at 390×844 |
| Desktop verified | ✅ | full sweep at 1440×900, zero errors |
| Wallet verified | ✅ | honest empty-detection, typed failure, retry; devnet probe live |
| Demo rehearsed | ✅ | script §7 matches docs/DEMO_GUIDE.md; paths walked on the production build |
| GitHub ready | ✅ | README/LICENSE/CHANGELOG/SECURITY/CONTRIBUTING/CODE_OF_CONDUCT/templates/PR template; topics + description + social preview listed for UI |
| Vercel ready | ✅ | checklist §5 complete; only project-level UI steps remain |
| Judge journey rehearsed | ✅ | §7 within budget; fallback cut defined |

**CERTIFICATION: READY FOR PUBLIC RELEASE.** Every gate has named,
reproducible evidence. The two remaining actions are operator
actions, not engineering ones: push the repository, import it on
Vercel with `NEXT_PUBLIC_SITE_URL` set before the first build, then
run the §6 checklist against the live origin.
