/* ── Receipts · Market Adapter · Errors ───────────────────────────────
   Every failure the adapter can produce is TYPED. Raw stack traces
   never cross this boundary: `userMessage` is what a human sees,
   `hint` is the recovery path. Every failure returns the user to a
   valid state — the store decides, the adapter only reports.           */

import type { AdapterId, NetworkId } from "./config";

export type AdapterErrorCode =
  | "WALLET_REJECTED"
  | "WALLET_DISCONNECTED"
  | "WALLET_NOT_CONNECTED"
  | "WALLET_NOT_FOUND"
  | "RPC_UNAVAILABLE"
  | "TIMEOUT"
  | "BLOCKHASH_EXPIRED"
  | "INSUFFICIENT_BALANCE"
  | "DUPLICATE_SUBMISSION"
  | "MARKET_ALREADY_EXISTS"
  | "CONFIRMATION_FAILED"
  | "TRANSACTION_FAILED"
  | "ADAPTER_UNAVAILABLE"
  | "PROGRAM_NOT_CONFIGURED"
  | "NOT_FOUND"
  | "UNKNOWN";

const HUMAN: Record<AdapterErrorCode, string> = {
  WALLET_REJECTED: "Signature request declined in your wallet.",
  WALLET_DISCONNECTED: "Your wallet disconnected mid-transaction.",
  WALLET_NOT_CONNECTED: "Connect a wallet first — this step anchors the market on-chain.",
  WALLET_NOT_FOUND: "No Solana wallet detected in this browser.",
  RPC_UNAVAILABLE: "The Solana network is not responding right now.",
  TIMEOUT: "The network took too long to answer.",
  BLOCKHASH_EXPIRED: "The transaction window expired before confirmation.",
  INSUFFICIENT_BALANCE: "Not enough SOL in the connected wallet to fund this.",
  DUPLICATE_SUBMISSION: "This was already submitted — recovering the original.",
  MARKET_ALREADY_EXISTS: "A market with this identity already exists on-chain.",
  CONFIRMATION_FAILED: "The network did not confirm the transaction.",
  TRANSACTION_FAILED: "The network rejected this transaction.",
  ADAPTER_UNAVAILABLE: "The market engine is not available for this configuration.",
  PROGRAM_NOT_CONFIGURED: "The pm-AMM program is not deployed on this network for this build.",
  NOT_FOUND: "Nothing found at this address on the current network.",
  UNKNOWN: "Something went wrong on-chain. Nothing was corrupted.",
};

const RETRYABLE: Record<AdapterErrorCode, boolean> = {
  WALLET_REJECTED: true,
  WALLET_DISCONNECTED: true,
  WALLET_NOT_CONNECTED: false,
  WALLET_NOT_FOUND: false,
  RPC_UNAVAILABLE: true,
  TIMEOUT: true,
  BLOCKHASH_EXPIRED: true,
  INSUFFICIENT_BALANCE: false,
  DUPLICATE_SUBMISSION: false,
  MARKET_ALREADY_EXISTS: false,
  CONFIRMATION_FAILED: true,
  TRANSACTION_FAILED: true,
  ADAPTER_UNAVAILABLE: false,
  PROGRAM_NOT_CONFIGURED: false,
  NOT_FOUND: false,
  UNKNOWN: true,
};

export class AdapterError extends Error {
  readonly code: AdapterErrorCode;
  readonly userMessage: string;
  readonly hint?: string;
  readonly retryable: boolean;
  /** Raw developer detail — logged, never surfaced to the UI. */
  readonly causeDetail?: string;

  constructor(
    code: AdapterErrorCode,
    opts: { userMessage?: string; hint?: string; detail?: string } = {},
  ) {
    super(HUMAN[code]);
    this.name = "AdapterError";
    this.code = code;
    this.userMessage = opts.userMessage ?? HUMAN[code];
    this.hint = opts.hint;
    this.retryable = RETRYABLE[code];
    this.causeDetail = opts.detail;
  }

  /** Plain-object form for persistence and component consumption. */
  toJSON() {
    return {
      code: this.code,
      userMessage: this.userMessage,
      hint: this.hint,
      retryable: this.retryable,
    };
  }
}

/** Map any thrown value to an AdapterError without leaking internals. */
export function toAdapterError(e: unknown, fallbackHint?: string): AdapterError {
  if (e instanceof AdapterError) return e;

  const raw = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  const msg = e instanceof Error ? e.message : String(e);
  const m = msg.toLowerCase();

  // Wallet-standard rejection shapes (Phantom/Solflare)
  if (m.includes("user rejected") || m.includes("user denied") || m.includes("declined")) {
    return new AdapterError("WALLET_REJECTED", { detail: raw });
  }
  if (m.includes("not connected") || m.includes("disconnected")) {
    return new AdapterError("WALLET_NOT_CONNECTED", { detail: raw });
  }
  if (m.includes("timeout") || m.includes("timed out") || m.includes("aborted")) {
    return new AdapterError("TIMEOUT", { detail: raw });
  }
  if (m.includes("block height exceeded") || m.includes("blockhash not found") || m.includes("blockhash expired")) {
    return new AdapterError("BLOCKHASH_EXPIRED", { detail: raw });
  }
  if (m.includes("insufficient") || m.includes("0x1") || m.includes("lamport")) {
    return new AdapterError("INSUFFICIENT_BALANCE", { detail: raw });
  }
  if (m.includes("fetch") || m.includes("networkerror") || m.includes("failed to fetch") || m.includes("load failed")) {
    return new AdapterError("RPC_UNAVAILABLE", { detail: raw });
  }

  return new AdapterError("UNKNOWN", { detail: raw, hint: fallbackHint });
}

/** Serialize for the persisted store (no stack traces in state). */
export function serializeError(e: unknown): { code: string; userMessage: string; hint?: string; retryable: boolean } {
  if (e instanceof AdapterError) return e.toJSON();
  const mapped = toAdapterError(e);
  return mapped.toJSON();
}

export function describeAdapter(id: AdapterId, network: NetworkId): string {
  return `${id} · ${network}`;
}
