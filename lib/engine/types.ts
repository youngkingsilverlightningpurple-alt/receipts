/* ── Receipts · Truth Engine · Core data models ──────────────────────
   Pure TypeScript. No React, no DOM, no UI imports — ever.
   The Market object is the single source of truth for the entire
   lifecycle. Every field the product spec demands lives here.          */

/* ── Lifecycle ─────────────────────────────────────────────────────── */

export type MarketStatus =
  | "DRAFT"
  | "CREATED"
  | "NEGOTIATING"
  | "LOCKED"
  | "LIVE"
  | "RESOLVING"
  | "RESOLVED"
  | "RECEIPT_GENERATED";

/** Ordered lifecycle — used by status rails and guards. */
export const STATUS_ORDER: MarketStatus[] = [
  "DRAFT",
  "CREATED",
  "NEGOTIATING",
  "LOCKED",
  "LIVE",
  "RESOLVING",
  "RESOLVED",
  "RECEIPT_GENERATED",
];

/* ── Participants ──────────────────────────────────────────────────── */

export type Side = "YES" | "NO";

export interface Participant {
  id: string;
  name: string;
  handle: string;
  side: Side;
  /** The claim this participant is defending, in their own words. */
  claim: string;
  /** Belief at the moment the argument was struck. 0–100 (%). */
  openOdds: number;
  /** Committed stake, in SOL (demo denominations). */
  stake: number;
}

/* ── Negotiation ───────────────────────────────────────────────────── */

export type NegotiationMode = "NEGOTIATED" | "FALLBACK_SEEDED";

export interface Offer {
  participantId: string;
  /** Proposed probability of YES, 0–100. */
  probability: number;
  at: number;
  /** OPENING when it is the participant's first offer; COUNTER otherwise. */
  kind: "OPENING" | "COUNTER";
}

export interface Negotiation {
  mode: NegotiationMode | null;
  /** Full offer ledger — every proposal, timestamped. Audit-visible. */
  offers: Offer[];
  /** Number of counter offers made per participant (hard cap enforced). */
  countersUsed: Record<string, number>;
  /** Explicit acceptance state per participant. */
  acceptedBy: Record<string, boolean>;
  /** Set once LOCKED. */
  agreedOdds: number | null;
  agreedAt: number | null;
  /** Why the market locked — real agreement, or the seeded fallback. */
  closedBy: "MUTUAL_AGREEMENT" | "SEEDED_FALLBACK" | null;
}

/* ── Evidence & resolution ─────────────────────────────────────────── */

export interface EvidenceEntry {
  id: string;
  time: number;
  /** Display time, e.g. "DEC 06 · 09:31 UTC" — rendered by the UI. */
  label: string;
  title: string;
  detail: string;
  source: string;
  /** Deterministic anchor for this entry (derived in hash.ts). */
  anchor: string;
  /** Set when an oracle/quorum check has verified this entry. */
  verified: boolean;
}

export type ResolutionMethod = "QUORUM_ATTESTED" | "SOURCE_VERIFIED" | "INVARIANT_REFUND";

export type VerdictKind = "PAYOUT" | "REFUND";

export interface Challenge {
  challenger: string;
  bondSOL: number;
  at: number;
  claim: string;
  /** Resolved challenges cannot wrongfully trigger payouts. */
  status: "OPEN" | "DISMISSED" | "UPHELD";
}

export interface Resolution {
  kind: VerdictKind;
  method: ResolutionMethod;
  /** Which participant the truth favored, when paid. */
  winnerId: string | null;
  verdictLabel: string;
  rationale: string;
  /** Guards that were evaluated before a single lamport moved. */
  guards: GuardResult[];
  at: number;
  payout: { toId: string; amountSOL: number } | null;
  refund: {
    toIds: string[];
    /** Uniform per-participant refund (display; equals each stake when equal). */
    amountEachSOL: number;
    /** Exact per-participant refund — participantId → their own stake.
     *  "Returned in full" is enforced here, never a silent minimum. */
    amountsSOL?: Record<string, number>;
  } | null;
}

export type GuardId =
  | "EVIDENCE_MINIMUM"
  | "SOURCE_VERIFIABLE"
  | "CHALLENGE_WINDOW_CLOSED"
  | "QUORUM_REACHED";

export interface GuardResult {
  id: GuardId;
  label: string;
  passed: boolean;
  detail: string;
}

/* ── Receipt ───────────────────────────────────────────────────────── */

export interface ReceiptParticipant {
  name: string;
  handle: string;
  side: Side;
  /** What they believed when the argument began. */
  initialBelief: number;
  stakeSOL: number;
}

export interface Receipt {
  /** Human receipt number, e.g. "0042". */
  no: string;
  /** Immutable receipt id, e.g. "RCP-0042". */
  id: string;
  marketId: string;
  argument: string;
  category: string;
  participants: [ReceiptParticipant, ReceiptParticipant];
  initialOdds: { yes: number; no: number };
  finalOdds: { yes: number; lockedAt: number; mode: NegotiationMode };
  outcome: {
    verdict: string;
    kind: VerdictKind;
    winner: { name: string; handle: string; payout: string } | null;
    loser: { name: string; handle: string; note: string } | null;
  };
  evidence: { count: number; sources: string[] };
  resolutionMethod: ResolutionMethod;
  /** ISO timestamp of settlement. */
  timestamp: string;
  /** Deterministic content identifier — recomputed on verify. */
  proof: string;
  /** Canonical JSON that the proof hash commits to. */
  content: string;
  /** On-chain facts (signature, explorer, addresses) — Phase 3 enrichment. */
  chain?: ReceiptChain;
}

/* ── The Market ────────────────────────────────────────────────────── */

export interface VaultEntry {
  seededAt: number;
  amountEachSOL: number;
  participants: [string, string];
  /** Commitment vault address placeholder — demo naming. */
  address: string;
}

/* ── Chain state (Phase 3 · additive, optional everywhere) ───────────
   The Truth Engine is pure and stays pure: chain facts ride along as
   optional metadata. A market created before Phase 3 (or on the
   simulated ledger) simply has `chain === undefined`.                */

export type ChainMarketStatus = "PENDING" | "LIVE" | "SETTLED" | "REFUNDED" | "CLOSED";

export interface MarketChainState {
  /** Which adapter produced these facts: "demo" | "pmamm". */
  adapter: string;
  /** "development" | "devnet" | "mainnet-beta". */
  network: string;
  marketAddress: string | null;
  vaultAddress: string | null;
  settlementAddress: string | null;
  signatures: {
    create?: string;
    lock?: string;
    seed?: string;
    publish?: string;
    settle?: string;
    refund?: string;
    close?: string;
  };
  chainStatus: ChainMarketStatus | null;
  /** Unix ms of the latest confirmed operation. */
  confirmedAt: number | null;
}

export interface ReceiptChain {
  network: string;
  adapter: string;
  marketAddress: string;
  settlementAddress: string | null;
  transactionSignature: string;
  createSignature: string | null;
  seedSignature: string | null;
  publishSignature: string | null;
  /** Explorer link, or null on the simulated development ledger. */
  explorerUrl: string | null;
  /** Unix ms of settlement confirmation. */
  confirmationTime: number;
  /** The on-chain proof identifier (memo commitment prefix). */
  proofIdentifier: string;
}

export interface Transition {
  from: MarketStatus;
  to: MarketStatus;
  at: number;
  reason: string;
  /** Deterministic anchor for this transition. */
  anchor: string;
}

export interface Market {
  id: string;
  /** Receipt number, "0042" — the next number on the wall. */
  no: string;
  argument: string;
  category: string;
  creator: string;
  participants: [Participant, Participant];
  creationTimestamp: number;
  expiry: number;
  /** Display expiry, e.g. "DEC 31 · 23:59 UTC". */
  expiryLabel: string;
  initialOdds: { yes: number; no: number };
  /** Fallback odds the engine seeds when negotiation stalls (pm-AMM custom seed). */
  seededOdds: number;
  finalOdds: number | null;
  status: MarketStatus;
  /** Resolution rules — drafted by the engine at creation. */
  rules: string;
  negotiation: Negotiation;
  evidence: EvidenceEntry[];
  challengeWindowMs: number;
  challengeWindowOpensAt: number | null;
  challenges: Challenge[];
  quorum: { required: number; total: number; attested: number };
  vault: VaultEntry | null;
  resolution: Resolution | null;
  receipt: Receipt | null;
  /**
   * The verdict the rules + evidence propose. Explicit, inspectable —
   * but a payout only moves if every resolution guard passes.
   */
  verdictProposal: { winnerId: string; verdictLabel: string; rationale: string } | null;
  /** Full explicit transition history. No hidden state. */
  history: Transition[];
  scenarioId: string;
  /** On-chain facts, when this market is anchored by a market adapter. */
  chain?: MarketChainState;
}

/* ── Scenarios (demo data) ─────────────────────────────────────────── */

export interface EvidenceScriptEntry {
  offsetMs: number;
  label: string;
  title: string;
  detail: string;
  source: string;
  verified: boolean;
}

export interface Scenario {
  id: string;
  argument: string;
  category: string;
  creator: string;
  participants: [Participant, Participant];
  /** Where the engine seeds if negotiation stalls. */
  seededOdds: number;
  rules: string;
  expiryLabel: string;
  /** Real-time length of the challenge window in the demo. */
  challengeWindowMs: number;
  evidenceScript: EvidenceScriptEntry[];
  /** The truth the evidence supports. */
  verdict: {
    winnerId: string;
    verdictLabel: string;
    rationale: string;
  };
  quorum: { required: number; total: number };
}
