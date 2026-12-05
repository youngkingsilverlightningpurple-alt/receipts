/* ── Receipts · Market Adapter · Configuration ────────────────────────
   Network and adapter selection are CONFIGURATION, never code.
   Resolution order (highest wins):

     1. URL query      ?adapter=pmamm&network=devnet&demoFailures=1
     2. Local override receipts.config.v1 (set by the header config pill)
     3. Environment    NEXT_PUBLIC_RECEIPTS_ADAPTER / _NETWORK / _RPC_URL …
     4. Defaults       development + demo (the sandbox preview path)

   No endpoint is ever hardcoded at a call site — every RPC URL flows
   through this module. Swapping DemoAdapter ↔ PmAmmAdapter is a
   config change, nothing else.                                         */

export type NetworkId = "development" | "devnet" | "mainnet-beta";
export type AdapterId = "demo" | "pmamm";

export interface NetworkConfig {
  id: NetworkId;
  /** Uppercase display label for pills and receipts. */
  label: string;
  /** Default public RPC. env NEXT_PUBLIC_SOLANA_RPC_URL overrides. */
  rpcUrl: string | null;
  /** Explorer base, or null when there is nothing to explore. */
  explorerBase: string | null;
  /** Explorer cluster query appended to links (null = none). */
  explorerClusterParam: string | null;
  /** True when real SOL moves on a real chain. */
  isLiveChain: boolean;
}

const NETWORKS: Record<NetworkId, NetworkConfig> = {
  development: {
    id: "development",
    label: "DEVELOPMENT",
    rpcUrl: null,
    explorerBase: null,
    explorerClusterParam: null,
    isLiveChain: false,
  },
  devnet: {
    id: "devnet",
    label: "DEVNET",
    rpcUrl: "https://api.devnet.solana.com",
    explorerBase: "https://explorer.solana.com",
    explorerClusterParam: "?cluster=devnet",
    isLiveChain: true,
  },
  "mainnet-beta": {
    id: "mainnet-beta",
    label: "MAINNET BETA",
    rpcUrl: "https://api.mainnet-beta.solana.com",
    explorerBase: "https://explorer.solana.com",
    explorerClusterParam: null,
    isLiveChain: true,
  },
};

export interface ReceiptsConfig {
  adapter: AdapterId;
  network: NetworkId;
  /** Effective RPC for the selected network (null on development). */
  rpcUrl: string | null;
  /** pm-AMM program id when one is deployed for this build (optional). */
  pmammProgramId: string | null;
  /** Demo failure injection — proves failure recovery to judges. */
  demoFailures: boolean;
}

export const DEFAULT_CONFIG: ReceiptsConfig = {
  adapter: "demo",
  network: "development",
  rpcUrl: null,
  pmammProgramId: null,
  demoFailures: false,
};

/* ── Resolution plumbing ──────────────────────────────────────────── */

export const CONFIG_STORAGE_KEY = "receipts.config.v1";

export interface ConfigOverride {
  adapter?: AdapterId;
  network?: NetworkId;
  rpcUrl?: string;
  demoFailures?: boolean;
}

function isAdapterId(v: unknown): v is AdapterId {
  return v === "demo" || v === "pmamm";
}
function isNetworkId(v: unknown): v is NetworkId {
  return v === "development" || v === "devnet" || v === "mainnet-beta";
}

function fromQuery(): ConfigOverride | null {
  if (typeof window === "undefined") return null;
  try {
    const q = new URLSearchParams(window.location.search);
    const o: ConfigOverride = {};
    const a = q.get("adapter");
    const n = q.get("network");
    const r = q.get("rpcUrl");
    const f = q.get("demoFailures");
    if (isAdapterId(a)) o.adapter = a;
    if (isNetworkId(n)) o.network = n;
    if (r) o.rpcUrl = r;
    if (f === "1" || f === "true") o.demoFailures = true;
    return Object.keys(o).length ? o : null;
  } catch {
    return null;
  }
}

function fromStorage(): ConfigOverride | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as ConfigOverride;
    const o: ConfigOverride = {};
    if (isAdapterId(p.adapter)) o.adapter = p.adapter;
    if (isNetworkId(p.network)) o.network = p.network;
    if (typeof p.rpcUrl === "string" && p.rpcUrl) o.rpcUrl = p.rpcUrl;
    if (p.demoFailures === true) o.demoFailures = true;
    return Object.keys(o).length ? o : null;
  } catch {
    return null;
  }
}

function fromEnv(): ConfigOverride {
  const env = (typeof process !== "undefined" ? process.env : {}) as Record<string, string | undefined>;
  const o: ConfigOverride = {};
  if (isAdapterId(env.NEXT_PUBLIC_RECEIPTS_ADAPTER)) o.adapter = env.NEXT_PUBLIC_RECEIPTS_ADAPTER;
  if (isNetworkId(env.NEXT_PUBLIC_RECEIPTS_NETWORK)) o.network = env.NEXT_PUBLIC_RECEIPTS_NETWORK;
  if (typeof env.NEXT_PUBLIC_SOLANA_RPC_URL === "string" && env.NEXT_PUBLIC_SOLANA_RPC_URL) {
    o.rpcUrl = env.NEXT_PUBLIC_SOLANA_RPC_URL;
  }
  if (env.NEXT_PUBLIC_DEMO_FAILURES === "1") o.demoFailures = true;
  return o;
}

/** Persist a judge-facing config switch. Caller decides when to reload. */
export function saveConfigOverride(o: ConfigOverride): void {
  if (typeof window === "undefined") return;
  try {
    const merged = { ...fromStorage(), ...o };
    // An explicit empty rpcUrl clears the override so the default applies.
    if (o.rpcUrl === "") delete merged.rpcUrl;
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    /* storage unavailable — config stays env/query driven */
  }
}

/** Resolve the effective configuration. Safe on server (env/defaults only). */
export function resolveConfig(): ReceiptsConfig {
  const query = fromQuery() ?? {};
  const stored = fromStorage() ?? {};
  const env = fromEnv();

  const network = query.network ?? stored.network ?? env.network ?? DEFAULT_CONFIG.network;
  const netCfg = NETWORKS[network];

  // A live-chain adapter cannot run on development: development forces demo.
  let adapter = query.adapter ?? stored.adapter ?? env.adapter ?? DEFAULT_CONFIG.adapter;
  if (adapter === "pmamm" && !netCfg.isLiveChain) adapter = "demo";

  const rpcUrl = netCfg.isLiveChain
    ? query.rpcUrl ?? stored.rpcUrl ?? env.rpcUrl ?? netCfg.rpcUrl
    : null;

  const envProg = (typeof process !== "undefined" ? process.env : {}) as Record<string, string | undefined>;
  const pmammProgramId = envProg.NEXT_PUBLIC_PMAMM_PROGRAM_ID || null;

  return {
    adapter,
    network,
    rpcUrl,
    pmammProgramId,
    demoFailures: query.demoFailures ?? stored.demoFailures ?? env.demoFailures ?? false,
  };
}

export function networkConfig(id: NetworkId): NetworkConfig {
  return NETWORKS[id];
}

/** Explorer URL for a transaction signature on the current network. */
export function txExplorerUrl(network: NetworkId, signature: string): string | null {
  const base = NETWORKS[network].explorerBase;
  if (!base) return null;
  const cluster = NETWORKS[network].explorerClusterParam ?? "";
  return `${base}/tx/${signature}${cluster}`;
}

/** Explorer URL for an account / market address on the current network. */
export function accountExplorerUrl(network: NetworkId, address: string): string | null {
  const base = NETWORKS[network].explorerBase;
  if (!base) return null;
  const cluster = NETWORKS[network].explorerClusterParam ?? "";
  return `${base}/address/${address}${cluster}`;
}

export const ALL_NETWORKS: NetworkId[] = ["development", "devnet", "mainnet-beta"];
export const ALL_ADAPTERS: AdapterId[] = ["demo", "pmamm"];
