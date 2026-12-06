# Wallet Architecture

`lib/wallet/wallet.tsx` — ecosystem-wide Solana wallet support with
zero wallet-specific logic anywhere else in the app. The UI sees
status and actions; everything wallet lives here.

## Supported wallets

| Wallet | Detection |
|---|---|
| Phantom | `window.phantom.solana` |
| Solflare | `window.solflare` |
| Backpack | `window.backpack` |
| Glow | `window.glow.solana` / `window.glowSolana` |
| Nightly | `window.nightly.solana` (multichain root descended) |
| Coinbase Wallet | `window.coinbaseSolana` |
| Trust Wallet | `window.trustwallet.solana` |
| OKX Wallet | `window.okxwallet.solana` |
| Generic alias | `window.solana` (last — named "Solana Wallet") |
| **Wallet Standard v1** | `navigator.wallets.get()` — including wallets that inject *no* window global |

Detection dedupes providers (alias collisions collapse through a
`Set`), prefers injected providers over standard registrations for
the same name (richer API), and re-scans whenever
`wallet-standard:app-registered` fires — MV3 service workers inject
late, and the picker plus silent reconnect both see the full room.

## The product never locks to Phantom

There is no Phantom branch in any component. The generic copy is
"Connect Wallet"; the picker lists *detected* wallets in detection
order with the standard wallets included; the no-wallet guidance says
"Install Phantom, Solflare, or Backpack — any Solana wallet-standard
wallet works. The demo runs without one."

## Wallet Standard adaptation

Standard wallets are adapted behind the same `WalletProviderAPI`
shape the injected providers speak:

- `standard:connect` → `connect({ onlyIfTrusted })` mapped to
  `{ silent: true }`;
- `standard:disconnect` → `disconnect()`;
- `standard:events` → `on("change")` translated into
  `accountChanged` / `disconnect` semantics, with a `WeakMap` of
  wrapped listeners so `removeListener` is real (no leaks);
- `solana:signTransaction` → `signTransaction(tx, account)`.

A standard wallet that cannot connect at all returns `null` and is
simply not listed — no dead entries in the picker.

## State machine

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> connecting: connect(id?) chosen
    connecting --> connected: provider returned an account
    connecting --> error: rejection · no account · failure<br/>typed issue + retry path
    error --> connecting: retryLast() / connect()
    connected --> disconnecting: user or provider
    disconnecting --> idle: session ends · last-wallet key cleared
    connected --> error: provider disconnect event<br/>"reconnect when ready — nothing was lost"
    idle --> connected: silent reconnect (onlyIfTrusted)
```

## The connect flow

```mermaid
sequenceDiagram
    participant U as User
    participant W as WalletProvider
    participant P as Provider API
    participant A as Adapter

    U->>W: connect(walletId?)
    W->>W: detectWallets() — fresh scan
    alt no wallets detected
        W-->>U: typed issue WALLET_NOT_FOUND + install hint<br/>demo keeps running
    end
    W->>P: api.connect()
    P-->>W: publicKey (or throw)
    W->>W: status=connected · address · walletName<br/>persist {id} → receipts.wallet.v1
    W->>W: refreshBalance (never blocks UI) · checkNetwork
    W->>A: setSigner({ publicKey, sign, signAndSend? })
    Note over A: adapter now signs through this wallet<br/>without UI caring which wallet it is
```

## Graceful everything

- **Rejection** → typed issue (`WALLET_REJECTED` family from the
  adapter error vocabulary), status `error`, `retryLast()` re-runs the
  exact failed action.
- **Provider-side disconnect** → the market on screen is untouched;
  the pill resets; a gentle issue offers one-tap reconnect
  ("nothing on screen was lost").
- **Account change** → address swaps live, balance refreshes; state
  on screen never lies about *whose* wallet is connected.
- **Late registration** → the standard-wallet event re-scans and
  retries silent reconnect if not already connected.
- **Hung popup** → the header's connect flow carries a 120 s sentinel
  (documented in `SiteHeader.tsx`) so a stuck extension never wedges
  the button.
- **Storage unavailable** → every `localStorage` access is try/caught;
  private-mode browsers simply forget the last wallet.

## Network awareness

`checkNetwork()` probes only when an RPC URL is configured — the
development ledger reports `unknown` honestly instead of pretending.
Probes run on mount and on visibility (no busy polling). Statuses:
`unknown · ok · degraded · offline`. The devnet airdrop helper maps
rate-limit errors to human copy ("The devnet faucet is rate-limited
right now — wait a minute and retry, or top up at faucet.solana.com").

## The signer bridge

The wallet layer and the adapter layer meet in exactly one place:

```mermaid
flowchart LR
    WP["WalletProvider<br/>status · address · provider ref"] -- "setSigner()" --> AD["MarketAdapter<br/>demo (no-op) · pmamm (real signing)"]
    AD -- "sign(tx)" --> WP
```

- Connected + address + provider → adapter receives
  `{ publicKey, sign(tx), signAndSend?(tx) }`.
- Anything else → `setSigner(null)`.
- `switchConfiguration()` persists the config override, resets the
  adapter cache and reloads — an instant swap with zero UI change.

This is why components never import `@solana/web3.js`: the transaction
types exist only between the wallet provider and the adapter.

## What the UI may consume

```ts
useWallet() → {
  status, address, walletName, balanceSOL, issue,
  detected, networkStatus, networkLabel, adapterId, isLiveChain,
  actions: { connect, disconnect, reconnect, retryLast,
             refreshBalance, checkNetwork, requestDevnetAirdrop,
             clearIssue }
}
```

`issue` is a serialized, typed adapter error:
`{ code, userMessage, hint?, retryable }` — every failure speaks
human, offers the next step, and never leaks a stack trace.
