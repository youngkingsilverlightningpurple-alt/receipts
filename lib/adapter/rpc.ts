/* ── Receipts · Market Adapter · Shared RPC seam ──────────────────────
   One Connection, configuration-driven, shared by the wallet layer and
   the pm-AMM adapter. No endpoint is ever hardcoded at a call site.

   The Connection is created lazily in the browser only; server render
   never touches it. A dead RPC is a typed failure (RPC_UNAVAILABLE),
   never a crash.                                                       */

import { Connection } from "@solana/web3.js";
import { resolveConfig } from "./config";
import { AdapterError, toAdapterError } from "./errors";

let conn: Connection | null = null;
let connUrl: string | null = null;

export function getConnection(): Connection {
  const cfg = resolveConfig();
  const url = cfg.rpcUrl;
  if (!url) {
    throw new AdapterError("ADAPTER_UNAVAILABLE", {
      userMessage: "No RPC endpoint is configured for this network.",
      hint: "Pick devnet or mainnet-beta in the config pill, or set NEXT_PUBLIC_SOLANA_RPC_URL.",
    });
  }
  if (!conn || connUrl !== url) {
    conn = new Connection(url, "confirmed");
    connUrl = url;
  }
  return conn;
}

/** Probe the network. Returns a network health verdict, never throws. */
export async function probeNetwork(): Promise<"ok" | "degraded" | "offline"> {
  const started = Date.now();
  try {
    await getConnection().getVersion();
    const ms = Date.now() - started;
    return ms > 1500 ? "degraded" : "ok";
  } catch {
    return "offline";
  }
}

/** Balance read that maps every failure to a typed error. */
export async function getBalanceSOL(publicKeyBase58: string): Promise<number> {
  try {
    const { PublicKey, LAMPORTS_PER_SOL } = await import("@solana/web3.js");
    const lamports = await getConnection().getBalance(new PublicKey(publicKeyBase58), "confirmed");
    return lamports / LAMPORTS_PER_SOL;
  } catch (e) {
    throw toAdapterError(e);
  }
}
