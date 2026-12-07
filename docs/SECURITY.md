# Security

The threat model, what the code actually does about it, and where the
honest edges are.

## Threat model for this build

Receipts is a hackathon reference implementation of a trust-based
prediction market. The threats that matter, in order:

1. **A tampered receipt** — someone edits a shared receipt (verdict,
   odds, payout) to claim a win that did not happen.
2. **A wrongful payout** — the protocol pays the wrong side before
   truth is established.
3. **A premature payout** — the protocol pays before the challenge
   window and quorum permit it.
4. **Input abuse** — malformed links, oversized pastes, corrupted
   storage, hostile URLs in the guest-receipt path.
5. **Wallet-layer abuse** — a provider throwing unexpected shapes,
   hanging popups, mid-transaction disconnects.

## 1 · Receipt integrity (tamper evidence)

Receipts are immutable *by construction* (`lib/engine/receipt.ts`):

- content is canonical JSON in a fixed field order;
- the proof is a deterministic signature-like id over
  `RCP|<content>`;
- `verifyReceipt()` recomputes the proof from the committed content —
  any byte changed (verdict, odds, participant, payout, network)
  breaks it;
- receipts are `Object.freeze`d at mint; the market's history entry
  records the proof prefix.

Verified by tests: "tampered receipt FAILS verification"
(`scripts/engine-test.ts`, path F). The UI demonstrates this
honestly — the receipt page offers to forge a copy and shows
verification failing, because trust that cannot be probed is not
trust.

## 2 · Wrongful payout (the refund invariant)

Documented in full in [REFUND_INVARIANT.md](REFUND_INVARIANT.md).
Summary: four named guards (evidence minimum, source verifiability,
challenge window, quorum) evaluate before any payout; any failure
forces a refund of every stake, exactly and per-participant. The
decision function contains no "pay anyway" branch.

## 3 · Premature payout

- `CHALLENGE_WINDOW_CLOSED` is a real timed window — elapsed, or
  closed early **only** when all disputes are settled and quorum has
  attested.
- Receipts mint only from `RESOLVED`; `generateReceipt()` throws on
  any other status and on missing resolution.
- Illegal state transitions throw; the UI cannot display a state the
  engine did not authorize.

## 4 · Input abuse

| Surface | Handling |
|---|---|
| Guest receipt URLs (`?r=<json>`) | parsed defensively; malformed payloads render an honest "cannot read this receipt" state, never a crash |
| Evidence links | must start with `http`; host extraction try/caught with a safe default |
| File drops | capped (3 files), size-labeled, type-derived; nothing executes |
| Comments / text inputs | length-capped; rendered as React text (no `innerHTML`, no `dangerouslySetInnerHTML` anywhere in the codebase) |
| Persisted state | versioned keys, validated on load; corrupt state discarded and re-seeded |
| External links | `rel="noopener noreferrer"` on share targets |
| Share URLs | built with `encodeURIComponent` end-to-end |

The static sweep confirms zero `dangerouslySetInnerHTML`, zero
`eval`, zero `new Function` in shipped code.

## 5 · Wallet-layer robustness

Documented in [WALLET_ARCHITECTURE.md](WALLET_ARCHITECTURE.md):
typed issues for every failure shape, hung-popup sentinel (120 s),
provider-side disconnect handling, real `removeListener` for
wallet-standard events (WeakMap-wrapped), every storage access
guarded. No wallet's stack trace ever reaches the UI.

## Secrets and key material

- **The demo escrow keypair lives in `localStorage`.** This is
  deliberate, documented in code, and stated in the README and
  [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md): it is a *demo*
  artifact for a synthetic ledger and holds nothing of value.
  Production swaps to a program PDA behind the same adapter surface.
- No secrets, API keys or endpoints are embedded in the client. The
  RPC URL is configuration (`NEXT_PUBLIC_*` env or config pill), not
  a credential.
- The codebase contains no telemetry, no trackers, no third-party
  scripts. Fonts are self-hosted by Next.js font optimization.

## On-chain honesty by adapter

- `DemoAdapter` produces real-*shaped* addresses and signatures —
  and is always labeled as the demo in the UI (config pill, network
  label). It never pretends to be mainnet.
- `PmAmmAdapter` anchors market identity in transaction memos, holds
  stakes in a commitment-vault escrow, and sweeps refunds
  line-by-line. The pm-AMM program id is configuration; an
  unconfigured program is a typed error (`PROGRAM_NOT_CONFIGURED`),
  not a silent simulation.
- Live-chain payouts **refuse by design** when the winner's identity
  cannot be proved by a single-wallet signer — the refund is the
  honest settlement. This is the invariant working, not a missing
  feature.

## Error hygiene

- Adapter errors are typed and serialized (no stacks in persisted
  state, no stacks in UI).
- `causeDetail` exists for developers and is never surfaced.
- Every user-visible failure names what happened, what it means, and
  the next step.

## Replay, double settlement and expiry

| Attack | Defense | Verified by |
|---|---|---|
| Replaying a settlement submission | submissions are idempotent — a duplicate replays the existing state, it never re-burns a second settlement | adapter suite §E ("duplicate submission replays, never re-burns") |
| Settling twice through a retry storm | a failed publish leaves state valid; the retry lands on the same market id, guarded by identity checks (a market forged mid-settlement is untouched) | adapter suite §D + the engine's identity-guarded anchor path |
| Stale blockhash on a slow or restored tab | blockhash expiry is a typed failure (`BLOCKHASH_EXPIRED`) with a retry path — never a silent fake | adapter suite §J |
| Network switched mid-flight | the adapter is resolved from configuration on each operation; a config swap reloads the app rather than desyncing in-memory state | config pill behavior, [ADAPTER_LAYER.md](ADAPTER_LAYER.md) |
| Hydration drift between server HTML and client state | market state is session-local; static pages render identical markup on both passes and the market surface hydrates from the same engine snapshot | browser verification, [TESTING.md](TESTING.md) |

## Security model in one picture

```mermaid
flowchart TB
    subgraph T["Threats"]
        T1["Tampered receipt"]
        T2["Wrongful payout"]
        T3["Premature payout"]
        T4["Replay / double settle"]
        T5["Input abuse"]
        T6["Wallet-layer abuse"]
    end

    subgraph D["Defenses"]
        D1["Canonical content +<br/>recomputable proof + freeze"]
        D2["Four named guards,<br/>no pay-anyway branch"]
        D3["Real challenge window +<br/>quorum attestation"]
        D4["Idempotent submissions,<br/>typed BLOCKHASH_EXPIRED"]
        D5["Strict parsing, no innerHTML,<br/>validated storage, encoded URLs"]
        D6["Typed issues, hung-popup<br/>sentinel, real listener cleanup"]
    end

    T1 --> D1
    T2 --> D2
    T3 --> D3
    T4 --> D4
    T5 --> D5
    T6 --> D6
```

## What is explicitly out of scope (this build)

- Server-side rate limiting, CAPTCHAs, or sybil resistance — the demo
  world is local; the on-chain path inherits Solana fee economics.
- Audit-grade cryptographic signatures (ed25519 over receipt content)
  — the current proof is a deterministic content hash; the *shape* of
  the commitment (canonical content, recomputable proof) is already
  signature-shaped so swapping the hash for a real signature is a
  `hash.ts` change, not an architecture change.
- CSP headers / strict transport configuration — deployment-level,
  documented in [DEPLOYMENT.md](DEPLOYMENT.md).
