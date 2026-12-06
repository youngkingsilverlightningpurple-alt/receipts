"use client";

/* ── Receipts · Wallet Layer ──────────────────────────────────────────
   Modern Solana wallet support against the injected-provider standard
   (Phantom / Solflare / Backpack / Glow / Nightly / Coinbase / Trust /
   OKX / any wallet-standard compatible extension) — without dragging
   any wallet SDK into UI components. Components see status and actions;
   everything blockchain lives here and in the adapter layer.

   Capabilities the phase demands, all covered:
   connect · disconnect · reconnect (silent auto + manual) · wallet
   status · network status · graceful rejection handling · loading
   states · retry support · no wallet-specific logic in components.  */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { VersionedTransaction } from "@solana/web3.js";
import { resolveConfig, saveConfigOverride, CONFIG_STORAGE_KEY } from "@/lib/adapter/config";
import { getAdapter } from "@/lib/adapter";
import { AdapterError, serializeError, toAdapterError, type AdapterErrorCode } from "@/lib/adapter/errors";
import { getBalanceSOL, probeNetwork } from "@/lib/adapter/rpc";

/* ── Vocabulary ────────────────────────────────────────────────────── */

export type WalletStatus = "idle" | "connecting" | "connected" | "disconnecting" | "error";
export type NetworkStatus = "unknown" | "ok" | "degraded" | "offline";

/** Shape of the injected provider objects (Phantom/Solflare/Backpack). */
interface WalletProviderAPI {
  publicKey?: unknown;
  isConnected?: boolean;
  connect(opts?: { onlyIfTrusted?: boolean }): Promise<{ publicKey: unknown } | void>;
  disconnect(): Promise<void>;
  signTransaction(tx: VersionedTransaction): Promise<VersionedTransaction>;
  signAndSendTransaction?(tx: VersionedTransaction): Promise<{ signature: string }>;
  on?(event: string, handler: (...args: unknown[]) => void): void;
  removeListener?(event: string, handler: (...args: unknown[]) => void): void;
}

export interface DetectedWallet {
  id: string;
  name: string;
  api: WalletProviderAPI;
}

export interface WalletIssue {
  code: AdapterErrorCode;
  userMessage: string;
  hint?: string;
  retryable: boolean;
}

export interface WalletState {
  status: WalletStatus;
  address: string | null;
  walletName: string | null;
  balanceSOL: number | null;
  issue: WalletIssue | null;
  detected: { id: string; name: string }[];
  networkStatus: NetworkStatus;
  networkLabel: string;
  adapterId: "demo" | "pmamm";
  isLiveChain: boolean;
}

interface WalletActions {
  connect: (id?: string) => Promise<boolean>;
  disconnect: () => Promise<void>;
  reconnect: () => Promise<boolean>;
  retryLast: () => Promise<boolean>;
  refreshBalance: () => Promise<void>;
  checkNetwork: () => Promise<NetworkStatus>;
  requestDevnetAirdrop: () => Promise<boolean>;
  clearIssue: () => void;
}

export type WalletContextValue = WalletState & { actions: WalletActions };

const LAST_WALLET_KEY = "receipts.wallet.v1";
const AIRDROP_LAMPORTS_HINT = 1;

const WalletContext = createContext<WalletContextValue | null>(null);

/* ── Detection (injected-provider standard) ────────────────────────── */

function detectWallets(): DetectedWallet[] {
  if (typeof window === "undefined") return [];
  const found: DetectedWallet[] = [];
  const seen = new Set<WalletProviderAPI>();
  const push = (id: string, name: string, api: WalletProviderAPI | undefined | null) => {
    if (!api || seen.has(api)) return;
    if (typeof api.connect !== "function") return;
    seen.add(api);
    found.push({ id, name, api });
  };
  const w = window as unknown as Record<string, unknown>;
  /* Injected-provider standard — well-known globals, then the generic
     window.solana alias. Multichain roots (nightly, trustwallet) are
     descended into; the dedupe set collapses alias collisions. */
  const phantom = w.phantom as { solana?: WalletProviderAPI } | undefined;
  push("phantom", "Phantom", phantom?.solana);
  const solflare = w.solflare as WalletProviderAPI | undefined;
  push("solflare", "Solflare", solflare);
  const backpack = w.backpack as WalletProviderAPI | undefined;
  push("backpack", "Backpack", backpack);
  const glow = w.glow as { solana?: WalletProviderAPI } | undefined;
  push("glow", "Glow", glow?.solana ?? (w.glowSolana as WalletProviderAPI | undefined));
  const nightly = w.nightly as { solana?: WalletProviderAPI } | undefined;
  push("nightly", "Nightly", nightly?.solana);
  push("coinbase", "Coinbase Wallet", w.coinbaseSolana as WalletProviderAPI | undefined);
  const trust = w.trustwallet as { solana?: WalletProviderAPI } | undefined;
  push("trust", "Trust Wallet", trust?.solana);
  const okx = w.okxwallet as { solana?: WalletProviderAPI } | undefined;
  push("okx", "OKX Wallet", okx?.solana);
  const generic = w.solana as WalletProviderAPI | undefined;
  push("solana", "Solana Wallet", generic);

  /* Wallet Standard (spec v1) — wallets that register with the standard
     and may inject NO window global at all. Adapted behind the same
     WalletProviderAPI shape so connect/sign/events flow unchanged.       */
  const seenNames = new Set(found.map((f) => f.name.toLowerCase()));
  for (const sw of registeredStandardWallets()) {
    const name = (sw.name ?? "Wallet").trim() || "Wallet";
    if (seenNames.has(name.toLowerCase())) continue; // injected provider wins — richer API
    seenNames.add(name.toLowerCase());
    const adapted = adaptStandardWallet(sw);
    if (adapted) {
      const id = `standard:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      push(id, name, adapted);
    }
  }
  return found;
}

/* ── Wallet Standard adaptation ────────────────────────────────────── */

/** Shape of a wallet-standard wallet, as loose as the spec's optional features. */
interface StandardWallet {
  name?: string;
  icon?: string;
  version?: string;
  chains?: string[];
  accounts?: { address?: string; publicKey?: Uint8Array }[];
  features?: Record<string, unknown>;
  connect?: (opts?: unknown) => Promise<{ accounts?: { address?: string }[] } | void>;
}

interface StandardConnectFeature {
  connect?: (opts?: { silent?: boolean }) => Promise<{ accounts?: { address?: string }[] }>;
}
interface StandardDisconnectFeature {
  disconnect?: () => Promise<void>;
}
interface StandardEventsFeature {
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  off?: (event: string, listener: (...args: unknown[]) => void) => void;
}
interface StandardSignTransactionFeature {
  signTransaction?: (input: { transaction: VersionedTransaction; account?: unknown }) => Promise<{ signedTransaction?: VersionedTransaction }>;
}

/** Every registered standard wallet, from both the backing registry and
 *  the registration event — some environments only expose one of them. */
function registeredStandardWallets(): StandardWallet[] {
  if (typeof window === "undefined" || typeof navigator === "undefined") return [];
  const out: StandardWallet[] = [];
  try {
    const nav = navigator as Navigator & { wallets?: { get?: () => StandardWallet[] } };
    const list = nav.wallets?.get?.() ?? [];
    if (Array.isArray(list)) out.push(...list);
  } catch {
    /* registry unavailable — the event path below still works */
  }
  return out;
}

/** handler → its wallet-standard "change" wrapper, so removeListener is real. */
const standardListenerWrappers = new WeakMap<(...args: unknown[]) => void, (...args: unknown[]) => void>();

/** Wrap a wallet-standard wallet into the injected-provider shape the app
 *  already speaks. Returns null when the wallet cannot connect at all. */
function adaptStandardWallet(sw: StandardWallet): WalletProviderAPI | null {
  if (!sw || typeof sw !== "object" || typeof sw.name !== "string") return null;
  const features = (sw.features ?? {}) as Record<string, unknown>;
  const connectFeature = features["standard:connect"] as StandardConnectFeature | undefined;
  const disconnectFeature = features["standard:disconnect"] as StandardDisconnectFeature | undefined;
  const eventsFeature = features["standard:events"] as StandardEventsFeature | undefined;
  const signFeature = features["solana:signTransaction"] as StandardSignTransactionFeature | undefined;
  const connectFn =
    (typeof connectFeature?.connect === "function" ? connectFeature.connect.bind(connectFeature) : null) ??
    (typeof sw.connect === "function" ? sw.connect.bind(sw) : null);
  if (!connectFn) return null;

  const currentAddress = (): string | null => {
    const addr = sw.accounts?.[0]?.address;
    return typeof addr === "string" && addr.length >= 32 ? addr : null;
  };

  return {
    connect: async (opts) => {
      const res = await connectFn(opts?.onlyIfTrusted ? { silent: true } : undefined);
      const addr = res?.accounts?.[0]?.address ?? currentAddress();
      return { publicKey: addr ?? "" };
    },
    disconnect: async () => {
      try {
        await disconnectFeature?.disconnect?.();
      } catch {
        /* the local session ends regardless */
      }
    },
    signTransaction: async (tx) => {
      if (typeof signFeature?.signTransaction !== "function") {
        throw new Error("wallet does not support transaction signing");
      }
      const out = await signFeature.signTransaction({ transaction: tx, account: sw.accounts?.[0] });
      return out?.signedTransaction ?? tx;
    },
    on: (event, handler) => {
      if (typeof eventsFeature?.on !== "function") return;
      const wrapped = (...args: unknown[]) => {
        const change = args[0] as { accounts?: { address?: string }[] } | undefined;
        if (event === "accountChanged") {
          const addr = change?.accounts?.[0]?.address;
          if (typeof addr === "string" && addr.length >= 32) handler(addr);
        } else if (event === "disconnect") {
          if (Array.isArray(change?.accounts) && change.accounts.length === 0) handler();
        }
      };
      standardListenerWrappers.set(handler, wrapped);
      eventsFeature.on("change", wrapped);
    },
    removeListener: (event, handler) => {
      const wrapped = standardListenerWrappers.get(handler);
      if (wrapped && typeof eventsFeature?.off === "function") eventsFeature.off("change", wrapped);
      standardListenerWrappers.delete(handler);
    },
  };
}

function detectByName(id: string): DetectedWallet | null {
  return detectWallets().find((w) => w.id === id) ?? null;
}

/* ── Provider ──────────────────────────────────────────────────────── */

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>("idle");
  const [address, setAddress] = useState<string | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [balanceSOL, setBalanceSOL] = useState<number | null>(null);
  const [issue, setIssue] = useState<WalletIssue | null>(null);
  const [detected, setDetected] = useState<{ id: string; name: string }[]>([]);
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>("unknown");

  const providerRef = useRef<WalletProviderAPI | null>(null);
  const lastActionRef = useRef<(() => Promise<boolean>) | null>(null);
  const [config, setConfig] = useState(() => ({
    network: "development" as string,
    adapterId: "demo" as "demo" | "pmamm",
    isLiveChain: false,
    networkLabel: "DEVELOPMENT",
  }));

  const activeAddress = useRef<string | null>(null);
  activeAddress.current = address;

  // Config snapshot (adapter/network can be switched by the config pill).
  const refreshConfig = useCallback(() => {
    const cfg = resolveConfig();
    setConfig({
      network: cfg.network,
      adapterId: cfg.adapter,
      isLiveChain: cfg.network !== "development",
      networkLabel: cfg.network.replace("mainnet-beta", "MAINNET BETA").replace("devnet", "DEVNET").replace("development", "DEVELOPMENT").toUpperCase(),
    });
  }, []);

  /* ── Detection + silent auto-reconnect ───────────────────────────── */
  useEffect(() => {
    refreshConfig();
    let cancelled = false;

    // Silent reconnect: only trusted sessions. Failures stay graceful.
    const trySilentReconnect = (wallets: DetectedWallet[]) => {
      (async () => {
        try {
          const raw = window.localStorage.getItem(LAST_WALLET_KEY);
          if (!raw) return;
          const { id } = JSON.parse(raw) as { id: string };
          const target = wallets.find((w) => w.id === id) ?? null;
          if (!target || cancelled) return;
          const pk = await target.api.connect({ onlyIfTrusted: true }).catch(() => null);
          if (cancelled || !pk) return;
          const pub = extractAddress(pk) ?? extractAddress(target.api.publicKey);
          if (!pub) return;
          providerRef.current = target.api;
          setStatus("connected");
          setWalletName(target.name);
          setAddress(pub);
          void refreshBalanceFor(pub);
        } catch {
          /* silent reconnect is best-effort by design */
        }
      })();
    };

    const scan = () => {
      const wallets = detectWallets();
      setDetected(wallets.map((w) => ({ id: w.id, name: w.name })));
      return wallets;
    };

    const first = scan();
    trySilentReconnect(first);

    /* Wallet Standard: extensions can register AFTER first paint (MV3
       service workers inject late). Re-scan whenever one arrives so the
       picker and the silent reconnect both see the full room — including
       standard wallets that never inject a window global. */
    const onStandardWallet = () => {
      if (cancelled) return;
      const next = scan();
      if (activeAddress.current) return; // already connected — nothing to recover
      trySilentReconnect(next);
    };
    window.addEventListener("wallet-standard:app-registered", onStandardWallet);
    /* The event payload itself (detail.wallets) lands in navigator.wallets,
       which detectWallets() reads — the listener above re-scans it. */

    return () => {
      cancelled = true;
      window.removeEventListener("wallet-standard:app-registered", onStandardWallet);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Network status: probe on mount + visibility, no busy polling ── */
  const checkNetwork = useCallback(async (): Promise<NetworkStatus> => {
    const cfg = resolveConfig();
    if (!cfg.rpcUrl) {
      setNetworkStatus("unknown"); // development ledger — nothing to probe
      return "unknown";
    }
    const verdict = await probeNetwork();
    setNetworkStatus(verdict);
    return verdict;
  }, []);

  useEffect(() => {
    void checkNetwork();
    const onVis = () => {
      if (document.visibilityState === "visible") void checkNetwork();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [checkNetwork]);

  /* ── Balance helpers ─────────────────────────────────────────────── */
  const refreshBalanceFor = async (pub: string) => {
    try {
      const sol = await getBalanceSOL(pub);
      if (activeAddress.current === pub) setBalanceSOL(sol);
    } catch {
      setBalanceSOL(null); // balance unknown — never blocks the UI
    }
  };

  /* ── Connect / disconnect / reconnect ────────────────────────────── */

  const connect = useCallback(
    async (id?: string): Promise<boolean> => {
      const wallets = detectWallets();
      if (wallets.length === 0) {
        setIssue({
          code: "WALLET_NOT_FOUND",
          userMessage: "No Solana wallet detected in this browser.",
          hint: "Install Phantom, Solflare, or Backpack — any Solana wallet-standard wallet works. The demo runs without one.",
          retryable: false,
        });
        setStatus("error");
        return false;
      }
      const target = (id && wallets.find((w) => w.id === id)) || wallets[0];
      lastActionRef.current = () => connect(id);

      setStatus("connecting");
      setIssue(null);
      try {
        const res = await target.api.connect();
        const pub = extractAddress(res) ?? extractAddress(target.api.publicKey);
        if (!pub) throw new AdapterError("UNKNOWN", { userMessage: "The wallet did not return an account." });
        providerRef.current = target.api;
        setStatus("connected");
        setWalletName(target.name);
        setAddress(pub);
        setBalanceSOL(null);
        try {
          window.localStorage.setItem(LAST_WALLET_KEY, JSON.stringify({ id: target.id }));
        } catch {
          /* storage unavailable */
        }
        void refreshBalanceFor(pub);
        void checkNetwork();
        return true;
      } catch (e) {
        const ae = toAdapterError(e);
        setStatus("error");
        setIssue(serializeError(ae) as WalletIssue);
        return false;
      }
    },
    [checkNetwork],
  );

  const disconnect = useCallback(async (): Promise<void> => {
    setStatus("disconnecting");
    try {
      await providerRef.current?.disconnect?.();
    } catch {
      /* best effort — the local session ends regardless */
    }
    providerRef.current = null;
    setAddress(null);
    setWalletName(null);
    setBalanceSOL(null);
    setIssue(null);
    setStatus("idle");
    try {
      window.localStorage.removeItem(LAST_WALLET_KEY);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const reconnect = useCallback(async (): Promise<boolean> => {
    try {
      const raw = window.localStorage.getItem(LAST_WALLET_KEY);
      if (raw) {
        const { id } = JSON.parse(raw) as { id: string };
        return await connect(id);
      }
    } catch {
      /* fall through to plain connect */
    }
    return connect();
  }, [connect]);

  const retryLast = useCallback(async (): Promise<boolean> => {
    const act = lastActionRef.current;
    if (!act) return connect();
    return act();
  }, [connect]);

  const refreshBalance = useCallback(async (): Promise<void> => {
    if (address) await refreshBalanceFor(address);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  const requestDevnetAirdrop = useCallback(async (): Promise<boolean> => {
    const cfg = resolveConfig();
    if (cfg.network !== "devnet" || !address) return false;
    setStatus("connecting");
    try {
      const { getConnection } = await import("@/lib/adapter/rpc");
      const { LAMPORTS_PER_SOL } = await import("@solana/web3.js");
      const { PublicKey } = await import("@solana/web3.js");
      const conn = getConnection();
      const sig = await conn.requestAirdrop(new PublicKey(address), AIRDROP_LAMPORTS_HINT * LAMPORTS_PER_SOL);
      const confirmed = await Promise.race([
        conn.confirmTransaction(sig, "confirmed").then(() => true),
        new Promise<boolean>((r) => setTimeout(() => r(false), 30_000)),
      ]);
      if (!confirmed) throw new AdapterError("TIMEOUT", { userMessage: "The faucet took too long — try again shortly." });
      await refreshBalanceFor(address);
      setStatus("connected");
      setIssue(null);
      return true;
    } catch (e) {
      const ae = toAdapterError(e);
      const rateLimited = /rate|limit|throttl/i.test(ae.causeDetail ?? ae.message);
      setStatus("error");
      setIssue({
        ...serializeError(ae),
        userMessage: rateLimited
          ? "The devnet faucet is rate-limited right now."
          : ae.userMessage,
        hint: rateLimited
          ? "Wait a minute and retry, or top up at faucet.solana.com."
          : ae.hint,
        retryable: true,
      } as WalletIssue);
      return false;
    }
  }, [address]);

  const clearIssue = useCallback(() => {
    setIssue(null);
    setStatus(address ? "connected" : "idle");
  }, [address]);

  /* ── Wallet → adapter signer bridge ──────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const adapter = await getAdapter().catch(() => null);
      if (!adapter || cancelled) return;
      const provider = providerRef.current;
      if (status === "connected" && address && provider) {
        adapter.setSigner({
          publicKey: address,
          sign: (tx) => provider.signTransaction(tx as VersionedTransaction),
          signAndSend: provider.signAndSendTransaction
            ? (tx) => provider.signAndSendTransaction!(tx as VersionedTransaction)
            : undefined,
        });
      } else {
        adapter.setSigner(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, address]);

  /* ── Provider-side account events (live balance, live disconnect) ── */
  useEffect(() => {
    const provider = providerRef.current;
    if (status !== "connected" || !provider || !address) return;

    const onAccountChanged = (...args: unknown[]) => {
      const next = extractAddress(args[0]);
      if (next && next !== activeAddress.current) {
        setAddress(next);
        void refreshBalanceFor(next);
      } else {
        void refreshBalanceFor(activeAddress.current ?? address);
      }
    };
    const onDisconnected = () => {
      // Graceful: the market state on screen is untouched, the session ends.
      // The pill resets and a gentle issue offers one-tap reconnect.
      providerRef.current = null;
      setStatus("idle");
      setIssue({
        code: "WALLET_DISCONNECTED",
        userMessage: "Your wallet disconnected.",
        hint: "Reconnect when ready — nothing on screen was lost.",
        retryable: true,
      });
    };

    provider.on?.("accountChanged", onAccountChanged);
    provider.on?.("disconnect", onDisconnected);
    return () => {
      provider.removeListener?.("accountChanged", onAccountChanged);
      provider.removeListener?.("disconnect", onDisconnected);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, address]);

  /* ── Config pill reload hook ─────────────────────────────────────── */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONFIG_STORAGE_KEY) refreshConfig();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshConfig]);

  const value = useMemo<WalletContextValue>(
    () => ({
      status,
      address,
      walletName,
      balanceSOL,
      issue,
      detected,
      networkStatus,
      networkLabel: config.networkLabel,
      adapterId: config.adapterId,
      isLiveChain: config.isLiveChain,
      actions: {
        connect,
        disconnect,
        reconnect,
        retryLast,
        refreshBalance,
        checkNetwork,
        requestDevnetAirdrop,
        clearIssue,
      },
    }),
    [status, address, walletName, balanceSOL, issue, detected, networkStatus, config, connect, disconnect, reconnect, retryLast, refreshBalance, checkNetwork, requestDevnetAirdrop, clearIssue],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

function extractAddress(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string" && v.length >= 32) return v;
  if (typeof v === "object" && v !== null) {
    const pk = v as { toBase58?: () => string; toString?: () => string };
    if (typeof pk.toBase58 === "function") return pk.toBase58();
    if (typeof pk.toString === "function") {
      const s = pk.toString();
      return s.length >= 32 ? s : null;
    }
  }
  return null;
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>.");
  return ctx;
}

/** Config pill helper: persist a switch then reload — instant swap, no UI change. */
export function switchConfiguration(next: { adapter?: "demo" | "pmamm"; network?: "development" | "devnet" | "mainnet-beta" }): void {
  saveConfigOverride(next);
  void import("@/lib/adapter")
    .then((m) => m.resetAdapter())
    .catch(() => {
      /* the reload below re-resolves the adapter from scratch anyway */
    });
  if (typeof window !== "undefined") window.location.reload();
}
