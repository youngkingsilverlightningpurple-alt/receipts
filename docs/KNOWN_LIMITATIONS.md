# Known Limitations

The honest list. A hackathon build that claims otherwise is lying to
its judges; this page exists so no one has to discover these in
review.

## Product-level

1. **Offline reload.** There is no service worker; a reload with no
   network shows the browser's error, not the app. In-app network
   degradation (typed errors, offline probe, recovery copy) is solid;
   full offline-first is roadmap.

2. **Demo escrow keypair in localStorage.** The synthetic demo ledger
   uses a locally-generated escrow keypair persisted in the browser.
   It holds nothing of value and is documented in code; production
   swaps to a program PDA behind the same adapter surface. It is a
   demo artifact, not a security shortcut in the real path.

3. **Live-chain payouts refuse by design.** A single-wallet signer
   cannot prove the winner's identity to the program, so a PAYOUT on
   live chain would pay the vault's counterparty unprovable — the
   adapter returns the honest settlement (refund) instead. This is
   the refund invariant working, not a missing feature. The roadmap
   is a program that verifies winner identity.

4. **Deterministic proof, not yet ed25519.** Receipt proofs are
   deterministic content hashes with signature-*shaped* semantics
   (canonical content, recomputable, tamper-breaking). A real
   cryptographic signature is a `hash.ts` swap, not an architecture
   change.

5. **The social world is a simulation.** The crowd (roster, joins,
   comments, drift) is a deterministic local world consistent with
   the engine's market. It behaves honestly (append-only stakes,
   recency-weighted activity) but it is not other humans.

## UX-level

6. **Popover focus restore.** Closing the header popover returns
   focus to `body`; sheets and modals trap and restore correctly.
   Marginal, real, on the polish list.

7. **Reduced-motion verification is code-level + screenshots.** The
   shipped code (CSS kill-switch, `MotionConfig reducedMotion="user"`,
   engine stillness mode) and prior-session screenshot evidence cover
   it; this sandbox's CLI cannot emulate the OS media query live.

8. **Wall receipts render as archived artifacts.** Only the live
   market's receipt opens a full detail page; other wall receipts are
   honest museum pieces (labeled `ARCHIVED`, not fake links).

## Documentation-level

9. **Devnet faucet rate limits.** The live airdrop helper maps
   rate-limit errors to human copy, but the faucet itself can still
   decline — the demo path (no wallet) is unaffected.

## What is deliberately NOT a limitation

- **Refunds are not failures.** A refund is the invariant succeeding.
- **The adapter swap changes no UI.** That is the abstraction's test;
  if a swap were visible, the abstraction would be broken.
- **Gold appears only on truth.** Restricting the premium color to
  settled/verified states is a design law, not a styling gap.

## How to check these claims

Each limitation maps to code you can read:

| # | Where to look |
|---|---|
| 1 | no `service-worker` file exists; `lib/adapter/rpc.ts` probe path |
| 2 | demo escrow keypair handling in `lib/adapter/demo.ts` + code comments |
| 3 | `lib/adapter/pmamm.ts` settlement path + `docs/REFUND_INVARIANT.md` |
| 4 | `lib/engine/hash.ts` + `docs/TRUTH_ENGINE.md` (receipt integrity) |
| 5 | `lib/social/roster.ts` + `lib/social/world.ts` |
| 6 | `SiteHeader.tsx` popover wiring |
| 7 | `app/globals.css` reduced-motion block + `lib/motion-intel/engine.tsx` |
| 8 | `components/ui/ReceiptCard.tsx` (`href: null` path) |
| 9 | `requestDevnetAirdrop` in `lib/wallet/wallet.tsx` |
