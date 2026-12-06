/* ── Receipts · Market Adapter · Factory ──────────────────────────────
   The single place an adapter is born. Config-driven, cached per
   config, lazily imported — demo mode never loads the Solana SDK.

   UI → Truth Engine → MarketAdapter (here) → pm-AMM SDK → Solana
   React components never import blockchain code; they talk to the
   engine store, which talks to this module.                             */

import { resolveConfig, type ReceiptsConfig } from "./config";
import type { MarketAdapter } from "./types";

export * from "./config";
export * from "./types";
export { AdapterError, toAdapterError, serializeError, type AdapterErrorCode } from "./errors";

let cached: { config: ReceiptsConfig; adapter: MarketAdapter } | null = null;

function sameConfig(a: ReceiptsConfig, b: ReceiptsConfig): boolean {
  return (
    a.adapter === b.adapter &&
    a.network === b.network &&
    a.rpcUrl === b.rpcUrl &&
    a.pmammProgramId === b.pmammProgramId &&
    a.demoFailures === b.demoFailures
  );
}

/**
 * Resolve the adapter for the current configuration.
 * DemoAdapter and PmAmmAdapter both satisfy MarketAdapter; swapping
 * is a configuration change only. The Solana SDK chunk loads solely
 * when pmamm is selected.
 */
export async function getAdapter(): Promise<MarketAdapter> {
  const cfg = resolveConfig();
  if (cached && sameConfig(cached.config, cfg)) return cached.adapter;

  const adapter =
    cfg.adapter === "pmamm"
      ? await import("./pmamm").then((m) => new m.PmAmmAdapter(cfg))
      : await import("./demo").then((m) => new m.DemoAdapter(cfg));

  cached = { config: cfg, adapter };
  return adapter;
}

/** Drop the cached instance (used right after a config switch). */
export function resetAdapter(): void {
  cached = null;
}
