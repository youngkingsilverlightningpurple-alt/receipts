# Receipts v1.0.0 — Launch Certificate

**Operation:** DIAMOND LAUNCH · FINAL ASCENSION · GOD MODE
**Date:** 2026-12-07
**Issued by:** Release Commander
**Verdict:** GO FOR LAUNCH — every certification gate passed with evidence.

## Artifacts

| Artifact | Value |
| --- | --- |
| Repository | https://github.com/youngkingsilverlightningpurple-alt/receipts |
| Release | https://github.com/youngkingsilverlightningpurple-alt/receipts/releases/tag/v1.0.0 |
| Tag | `v1.0.0` (annotated, frozen at the certified Gold Master commit `bf0c4cc`) |
| Production | https://receipts-amber.vercel.app |
| Framework preset | `nextjs` (pinned explicitly in project settings) |
| Site URL env | `NEXT_PUBLIC_SITE_URL=https://receipts-amber.vercel.app` (production + preview) |

## Certification gates — evidence, not assumption

| # | Gate | Evidence |
| --- | --- | --- |
| 1 | Git clean | `git status --porcelain` → 0 entries at push time; only source ships |
| 2 | Build | `next build` exit 0 — 16/16 routes, shared first-load JS 103 kB |
| 3 | Typecheck | `tsc --noEmit` exit 0 |
| 4 | Tests | engine suite + adapter suite pass, including the live devnet RPC probe (`solana-core 4.5.0-rc.1`) |
| 5 | GitHub updated | `main` @ `52fcaf9` pushed; tree non-truncated; README (9,047 B) and `assets/hero.png` (101,789 B) serve from raw |
| 6 | Release created | HTTP 201, release id 472351015, full notes rendered |
| 7 | Tag published | `v1.0.0` ref verified on remote |
| 8 | Vercel deployed | Ready in 44 s; aliased `https://receipts-amber.vercel.app` |
| 9 | Production healthy | 16-surface sweep: 9 content routes 200, unknown route 404, all metadata routes 200 |
| 10 | Metadata verified | `og:image`, sitemap `<loc>`, robots sitemap ref all absolute production URLs; OG card is a valid PNG (magic `89504e47`); Twitter card `summary_large_image` |
| 11 | Desktop verified | headless production sweep: 0 console messages, 0 page errors, no horizontal overflow |
| 12 | Mobile verified | 390×844 on `/` and `/market/m-2002`: 0 console messages, 0 page errors, no horizontal overflow |
| 13 | Accessibility verified | skip link first Tab stop, focus-visible outline solid, semantic nav, labeled form controls, honest state copy (`DEMO DEVELOPMENT`, receipt mints only on settlement) |
| 14 | Wallet verified | adapter suite: typed failures (WALLET_NOT_CONNECTED / WALLET_REJECTED / RPC_UNAVAILABLE / BLOCKHASH_EXPIRED / INSUFFICIENT_BALANCE); demo mode boots with no wallet present |
| 15 | Demo verified | default adapter `demo`, deterministic in-memory ledger, zero secrets; `RESET DEMO STATE` present in footer |
| 16 | Security verified | `x-content-type-options`, `referrer-policy`, `permissions-policy` emitted at the edge (3/3); HSTS preload; no token-shaped strings anywhere in the source tree; `.env` untracked |
| 17 | Documentation verified | 4,661 lines across README + docs/; zero TODO/placeholder markers; community health files complete (LICENSE MIT, SECURITY, CONTRIBUTING, CODE_OF_CONDUCT, issue + PR templates) |
| 18 | Judge path rehearsed | `/create` live smoke test: labeled textbox, seeded example, skip link; every judge-facing route 200 with zero console noise |

## Repository metadata (applied)

- Description: refund-invariant one-liner naming the PREDICT / pm-AMM track context
- Topics: `solana` `prediction-market` `hackathon` `nextjs` `typescript` `react` `truth-engine` `receipts` `commitment-vault` `state-machine` `design-system` `pm-amm`
- Homepage: https://receipts-amber.vercel.app
- Discussions enabled; Wiki off (docs/ is the source of truth)

## Remaining items (non-blocking)

1. **Social preview image** — GitHub exposes no API for this upload. One manual step: Settings → General → Social preview → upload `assets/github-social-preview.png`.
2. **Git connect** — deployment is CLI-driven; run `vercel git connect` to make every future push auto-deploy.
3. **Rotate both credentials** — they were pasted into plaintext chat during this operation.
4. Domain rename to `receipts.vercel.app` is a one-click Vercel setting; if renamed, update `NEXT_PUBLIC_SITE_URL` and the GitHub homepage to match.
