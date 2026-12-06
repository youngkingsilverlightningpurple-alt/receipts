# The Adapter Layer

`lib/adapter/` — the boundary between truth and chain. The UI never
knows whether the market is simulated or real: the Truth Engine talks
to the `MarketAdapter` interface and only this interface. React
components import nothing from this folder.

## The interface

`MarketAdapter` (`types.ts`) is the complete vocabulary of execution:

| Capability | Methods |
|---|---|
| Lifecycle | `createMarket · lockNegotiation · seedLiquidity · publishMarket · settle · refund · close` |
| Reads | `fetchMarket · fetchPositions · fetchTransaction` |
| Proof | `verifyProof` — three-layer verification, never throws |
| Sync | `subscribeMarket` → `ChainSnapshot` (unsubscribe frees all timers) |
| Signing | `setSigner / getSigner` (the wallet bridge) |
| Identity | `id · network · label · isLiveChain() · config()` |

Every mutating method accepts an optional `ProgressSink` receiving
`{ op, stage, label, detail?, signature? }` with stages
`PREPARING → SIGNING → BROADCASTING → CONFIRMING → COMPLETE` — this is
the five-stage commit UX, operation-accurate because the stages *are*
the operations.

## Two implementations, one truth

```mermaid
flowchart LR
    ENG["Truth Engine store"] --> I["MarketAdapter interface"]
    I --> DA["DemoAdapter<br/>deterministic ledger · zero RPC<br/>lazy import: Solana SDK never loads"]
    I --> PA["PmAmmAdapter<br/>memo commitments · commitment-vault escrow<br/>pm-AMM pool patterns · real signing"]
    DA -.->|"same shape"| PA
```

- **DemoAdapter** (`demo.ts`, 555 lines): a deterministic in-memory
  ledger that produces real-shaped addresses, signatures and
  snapshots with realistic latency. It exists so judges can walk the
  entire product — negotiation, vault, settlement, receipt,
  verification — with no wallet installed and no network.
- **PmAmmAdapter** (`pmamm.ts`, 1078 lines): real Solana
  transactions — memo commitments that name the market identity, a
  real commitment-vault escrow (swept internally with the escrow
  keypair so no wallet popup interrupts resolution), pm-AMM seed-odds
  basis points, and live proof verification against the RPC.

## The factory (`index.ts`)

```ts
getAdapter()  // resolveConfig() → cached per exact config → lazy import
resetAdapter() // drop the cache (config switch)
```

The cache is keyed on the *entire* config (adapter, network, rpcUrl,
program id, demo failures), so a config change always yields a fresh
adapter and an unchanged config always yields the same one. The
`demo` import path never touches the Solana SDK; the `pmamm` chunk
loads only when selected — that is why demo-mode first-load JS stays
small.

## Configuration (`config.ts`)

| Network | Adapter | Meaning |
|---|---|---|
| `development` (default) | `demo` only | synthetic ledger; `pmamm` refuses it with a typed error |
| `devnet` | `demo` or `pmamm` | real RPC (probe-verified: solana-core 4.5.0-rc.1 from this build) |
| `mainnet-beta` | `demo` or `pmamm` | real RPC; the demo there is explicitly labeled |

The config pill (`ChainPills`) switches adapter/network and persists
the override; a storage event keeps other tabs in sync; the switch
resets the adapter cache and reloads.

## Typed errors (`errors.ts`)

Sixteen codes, each with a human message and a retryable flag. Raw
stack traces never cross this boundary.

| Code | User hears | Retryable |
|---|---|---|
| `WALLET_REJECTED` | "Signature request declined in your wallet." | yes |
| `WALLET_NOT_CONNECTED` | "Connect a wallet first — this step anchors the market on-chain." | no |
| `RPC_UNAVAILABLE` | "The Solana network is not responding right now." | yes |
| `TIMEOUT` | "The network took too long to answer." | yes |
| `BLOCKHASH_EXPIRED` | "The transaction window expired before confirmation." | yes |
| `INSUFFICIENT_BALANCE` | "Not enough SOL in the connected wallet to fund this." | no |
| `DUPLICATE_SUBMISSION` | "This was already submitted — recovering the original." | no |
| `MARKET_ALREADY_EXISTS` | "A market with this identity already exists on-chain." | no |
| `CONFIRMATION_FAILED` | "The network did not confirm the transaction." | yes |
| `TRANSACTION_FAILED` | "The network rejected this transaction." | yes |
| `PROGRAM_NOT_CONFIGURED` | "The pm-AMM program is not deployed on this network for this build." | no |
| `UNKNOWN` | "Something went wrong on-chain. Nothing was corrupted." | yes |

`toAdapterError()` maps any thrown value to a typed error by message
shape (rejection phrases, blockhash phrases, fetch failures, 0x1 …)
without leaking internals; `serializeError()` produces the plain
object the store persists — no stacks in state.

## The verification pipeline (`verifyProof`)

Three layers, in order, with named human reasons for every failure —
this is what the receipt page's `VERIFY PROOF ON-CHAIN` button runs:

```mermaid
flowchart TD
    REQ["VerifyProofRequest<br/>marketId · receiptHashOk · settlementSignature<br/>createSignature · marketAddress"]
    REQ --> L1["Layer 1 · RECEIPT HASH<br/>canonical content recomputes to the proof"]
    L1 -->|"fail"| FAIL["ProofCheck ok:false<br/>reasons in order, human phrasing"]
    L1 -->|"pass"| L2["Layer 2 · TRANSACTION<br/>settlement signature exists and confirmed on the network"]
    L2 -->|"fail"| FAIL
    L2 -->|"pass"| L3["Layer 3 · MARKET IDENTITY<br/>the create signature's memo commits to THIS market"]
    L3 -->|"pass"| OK["ProofCheck ok:true<br/>PROOF VERIFIED · HASH + CHAIN + IDENTITY"]
```

Layer 3 is anchored automatically: the engine store idempotently
anchors the creation commitment for any market sitting in `CREATED`
without one (one attempt per market, silent on failure) — so
verification passes on every realistic path, including first visit
and post-reset.

## Refund settlement, line-by-line

`SettleRequest.refundLines` carries
`{ participantId, amountSOL, toAddress }[]` — adapters sweep each
participant's *own* stake to *their own* address instead of assuming
a uniform amount times address count. The engine computes exact
per-participant amounts (`resolution.ts`), the adapter executes them
literally. The invariant's "returned in full" is a data contract
between the two layers, not a promise.

## Testing

`scripts/phase3-test.mts` covers:

- receipt chain sealing (content v2, proof commits to chain facts);
- config rules (`pmamm` cannot run on development);
- typed failure mapping (wallet rejection, RPC failure, blockhash
  expiry, insufficient balance);
- a **live RPC probe** — devnet reachability and the blockhash
  pipeline, asserted against the real network.

Run: `bun run test:adapter`.
