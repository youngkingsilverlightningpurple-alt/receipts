# Judge Cheat Sheet

*One printable page. Everything a judge needs, nothing they don't.*

```
┌──────────────────────────────────────────────────────────────────────────┐
│  RECEIPTS — judge cheat sheet                          Solana · PREDICT  │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  PROJECT      Receipts — the ending layer for internet arguments.        │
│               A hackathon build for the Solana PREDICT / pm-AMM track.   │
│                                                                          │
│  TAGLINE      Every argument leaves a receipt.                           │
│                                                                          │
│  PROBLEM      Internet arguments end in amnesia or misremembering.       │
│               No verdict, no stake, no proof, no memory.                 │
│                                                                          │
│  SOLUTION     Disagreements become markets: the two people negotiate     │
│               the odds, stakes lock in a commitment vault, evidence      │
│               anchors on-chain, and a guard ledger settles — or          │
│               refunds. The outcome mints a verifiable receipt.           │
│                                                                          │
│  INNOVATION   ① Negotiation-first markets (odds set by the disputants,   │
│               not by liquidity).  ② The refund invariant as the core     │
│               law: the protocol can fail to pay — never wrongfully pay.  │
│               ③ Content-sealed receipts whose proof recomputes from      │
│               the artifact itself.  ④ Demo↔devnet adapter seam with      │
│               zero UI change.                                            │
│                                                                          │
│  TECH DEPTH   Pure-TS state machine (DRAFT→…→RECEIPT_GENERATED, illegal  │
│               transitions throw) · append-only history · guard ledger    │
│               (4 named guards) · canonical-JSON content hashing v1/v2 +  │
│               tamper detection · typed adapter errors (WALLET_NOT_       │
│               CONNECTED, RPC_UNAVAILABLE, BLOCKHASH_EXPIRED, …) ·        │
│               motion-from-state rAF engine · 103 kB shared JS.           │
│                                                                          │
│  SOLANA USE   Memo commitments name the market (identity) · real escrow  │
│               vault pattern with line-by-line refund sweeps · pm-AMM     │
│               pool patterns: seed odds in bps, custom curve seeding ·    │
│               live devnet probe in CI-style tests (solana-core 4.5.0).   │
│                                                                          │
│  ARCHITECTURE UI → { Truth Engine | Social layer } → adapter factory     │
│               (Demo ↔ PmAmm) → chain. UI never imports blockchain code.  │
│               docs/ARCHITECTURE.md · docs/ARCHITECTURE_ONE_PAGER.md      │
│                                                                          │
│  SECURITY     Refund invariant (fail-closed settlement) · content        │
│               sealing + tamper detection · typed failures, no stack      │
│               traces to users · demo escrow keypair honestly documented  │
│               as demo-only · docs/SECURITY.md + SECURITY.md policy.      │
│                                                                          │
│  DEMO FLOW    / (floor) → /create (argument→market) → /negotiate (odds   │
│               lock) → /resolve (evidence·challenge·guards·refund) →      │
│               /receipt (VERIFY PROOF ON-CHAIN · tamper fails) → /wall    │
│               (the memory layer). Reset button in footer is judge-safe.  │
│                                                                          │
│  DIFFERENT-   Polls ask. Markets price. Receipts settle on truth and     │
│  IATORS       keep the proof. The receipt is the product.                │
│                                                                          │
│  HONEST       Demo escrow keypair in localStorage · offline-first needs  │
│  LIMITS      a service worker · live-chain payouts refuse by design      │
│               when identity can't be proved → refund is the honest       │
│               settlement. docs/KNOWN_LIMITATIONS.md says it all.         │
│                                                                          │
│  ROADMAP      Mainnet · vault program on-chain · oracle/UMA-style        │
│               guard feeds · receipt embeds + verified profiles ·         │
│               public API for third-party arbitrators.                    │
│                                                                          │
│  STACK        Next 15 App Router · React 19 · TypeScript strict ·        │
│               Tailwind 4 · framer-motion (reduced-motion aware) ·        │
│               @solana/web3.js · Bun test suites.                         │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

**The 15-second version:** two people disagree, they negotiate the
odds, stakes lock, evidence and guards decide, and the truth mints a
tamper-evident receipt on Solana. The protocol can fail to pay — it
can never wrongfully pay.

*Every argument leaves a receipt.*
