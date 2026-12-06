/* ── Receipts · Market Adapter · Contract ─────────────────────────────
   THE BOUNDARY LAYER. The UI never knows whether the market is
   simulated or real: the Truth Engine talks to this interface and
   only this interface. Two implementations exist:

     · DemoAdapter — simulated ledger, deterministic, zero-RPC
     · PmAmmAdapter — real Solana transactions (memo commitments,
       a real commitment-vault escrow, pm-AMM pool patterns)

   Both satisfy MarketAdapter. Swapping is configuration only.
   React components import NOTHING from this folder directly —
   the engine store mediates every call.                                */

import type { AdapterId, NetworkId, ReceiptsConfig } from "./config";

/* ── Transaction UX vocabulary ─────────────────────────────────────── */

export type ChainOp =
  | "create"
  | "lock"
  | "seed"
  | "publish"
  | "settle"
  | "refund"
  | "close";

export type TxStage = "PREPARING" | "SIGNING" | "BROADCASTING" | "CONFIRMING" | "COMPLETE";

export interface TxProgress {
  op: ChainOp;
  stage: TxStage;
  /** Human label, e.g. "Awaiting signature…", "Creating pool…" */
  label: string;
  detail?: string;
  /** Set from BROADCASTING onward. */
  signature?: string;
}

export type ProgressSink = (p: TxProgress) => void;

/* ── Chain status vocabulary ───────────────────────────────────────── */

export type ChainMarketStatus = "PENDING" | "LIVE" | "SETTLED" | "REFUNDED" | "CLOSED";

export interface ChainSignatureSet {
  create?: string;
  lock?: string;
  seed?: string;
  publish?: string;
  settle?: string;
  refund?: string;
  close?: string;
}

export interface ChainSnapshot {
  marketId: string;
  marketAddress: string;
  vaultAddress: string | null;
  chainStatus: ChainMarketStatus;
  signatures: ChainSignatureSet;
  /** Unix ms of the last confirmed op, when known. */
  confirmedAt: number | null;
}

export interface MarketPosition {
  participantId: string;
  side: "YES" | "NO";
  stakeSOL: number;
  /** pm-AMM pool shares attributed to this position (informational). */
  shares: number;
}

/* ── Signer seam ───────────────────────────────────────────────────── */

/**
 * The adapter never imports wallet SDKs. The wallet layer hands it a
 * signer capable of approving VersionedTransactions. For vault sweeps
 * the PmAmmAdapter signs internally with the escrow keypair — no UI
 * involvement, no wallet popup mid-resolution.
 */
export interface AdapterSigner {
  publicKey: string;
  /** Sign a VersionedTransaction; resolves to the signed transaction. */
  sign(tx: unknown): Promise<unknown>;
  /** Optional wallet-broadcast path (Phantom/Solflare signAndSendTransaction). */
  signAndSend?: (tx: unknown) => Promise<{ signature: string }>;
}

/* ── Request / result DTOs ─────────────────────────────────────────── */

export interface ParticipantSeed {
  id: string;
  handle: string;
  side: "YES" | "NO";
  openOdds: number;
  stakeSOL: number;
}

export interface CreateMarketRequest {
  marketId: string;
  receiptNo: string;
  argument: string;
  category: string;
  rules: string;
  creator: string;
  initialOdds: { yes: number; no: number };
  seededOdds: number;
  participants: [ParticipantSeed, ParticipantSeed];
}

export interface LockNegotiationRequest {
  marketId: string;
  agreedOdds: number;
  mode: "NEGOTIATED" | "FALLBACK_SEEDED";
  closedBy: "MUTUAL_AGREEMENT" | "SEEDED_FALLBACK";
}

export interface SeedLiquidityRequest {
  marketId: string;
  /** Total commitment entering the vault, in SOL. */
  totalSOL: number;
  participants: [ParticipantSeed, ParticipantSeed];
  odds: number;
}

export interface PublishMarketRequest {
  marketId: string;
  marketAddress: string;
  vaultAddress: string | null;
  odds: number;
  /** pm-AMM custom seed odds in basis points (1–9900) — sdk pattern. */
  seedOddsBps: number;
}

export interface SettleRequest {
  marketId: string;
  kind: "PAYOUT" | "REFUND";
  winnerId: string | null;
  /** Where the winner payout goes (PAYOUT only). */
  winnerAddress: string | null;
  payoutSOL: number | null;
  refundEachSOL: number | null;
  refundAddresses: string[];
  /** Exact per-participant refund sweep (participantId → own stake and
   *  destination). When present, adapters sweep line-by-line instead of
   *  assuming a uniform amount × address count. */
  refundLines?: { participantId: string; amountSOL: number; toAddress: string | null }[];
}

export interface CloseRequest {
  marketId: string;
  marketAddress: string;
}

export interface TxResult {
  signature: string;
  confirmedAt: number;
}

export interface CreateMarketResult extends TxResult {
  marketAddress: string;
}

export interface SeedLiquidityResult extends TxResult {
  vaultAddress: string;
}

export interface SettleResult extends TxResult {
  settlementAddress: string;
}

export interface TransactionInfo {
  exists: boolean;
  memo: string | null;
  slot: number | null;
  blockTime: number | null;
}

export interface VerifyProofRequest {
  marketId: string;
  receiptHashOk: boolean;
  /** The settlement signature to confirm on-chain (may be absent on dev). */
  settlementSignature: string | null;
  /** The create signature whose memo commits to the market identity. */
  createSignature: string | null;
  marketAddress: string | null;
}

export interface ProofCheck {
  /** Layer 1 — canonical content hash recomputes to the proof. */
  receiptHashOk: boolean;
  /** Layer 2 — the transaction exists and confirmed on the network. */
  txOk: boolean;
  /** Layer 3 — the on-chain commitment names this market identity. */
  marketOk: boolean;
  ok: boolean;
  /** Human reasons for every failed layer, in order. Never raw errors. */
  reasons: string[];
  checkedAt: number;
}

export type MarketStatusListener = (snapshot: ChainSnapshot) => void;
export type Unsubscribe = () => void;

/* ── THE INTERFACE ─────────────────────────────────────────────────── */

export interface MarketAdapter {
  readonly id: AdapterId;
  readonly network: NetworkId;
  /** One-line capability description for the config pill. */
  readonly label: string;

  isLiveChain(): boolean;

  /** Wire the connected wallet (pmamm) or clear it (demo). */
  setSigner(signer: AdapterSigner | null): void;
  getSigner(): AdapterSigner | null;

  createMarket(req: CreateMarketRequest, onProgress?: ProgressSink): Promise<CreateMarketResult>;
  lockNegotiation(req: LockNegotiationRequest, onProgress?: ProgressSink): Promise<TxResult>;
  seedLiquidity(req: SeedLiquidityRequest, onProgress?: ProgressSink): Promise<SeedLiquidityResult>;
  publishMarket(req: PublishMarketRequest, onProgress?: ProgressSink): Promise<TxResult>;

  fetchMarket(marketAddress: string): Promise<ChainSnapshot | null>;
  fetchPositions(marketAddress: string): Promise<MarketPosition[]>;

  settle(req: SettleRequest, onProgress?: ProgressSink): Promise<SettleResult>;
  refund(req: SettleRequest, onProgress?: ProgressSink): Promise<SettleResult>;
  close(req: CloseRequest, onProgress?: ProgressSink): Promise<TxResult>;

  fetchTransaction(signature: string): Promise<TransactionInfo>;

  /**
   * Three-layer proof verification:
   *   receipt hash  +  on-chain transaction  +  market identity.
   * Returns named reasons for every failure — never throws.
   */
  verifyProof(req: VerifyProofRequest): Promise<ProofCheck>;

  /**
   * Status sync. Subscriptions where the transport supports them;
   * efficient refresh otherwise. Unsubscribe frees all timers/sockets.
   */
  subscribeMarket(marketAddress: string, listener: MarketStatusListener): Unsubscribe;

  /** Read the current effective config (for pills and receipts). */
  config(): ReceiptsConfig;
}
