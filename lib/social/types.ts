/* ── Receipts · Social Market Engine · data models ───────────────────
   Phase 4. A pure layer ABOVE the Truth Engine: the living network of
   arguments, people, pools and proofs that makes the product feel
   inhabited. Nothing here touches the engine or the market adapter —
   the engine stays the single-market source of truth; this is the
   world around it.                                                    */

export type Category = "Crypto" | "Sports" | "Politics" | "Tech" | "Fun";

export const CATEGORIES: Category[] = ["Crypto", "Sports", "Politics", "Tech", "Fun"];

export type SocialBadge = "FOUNDER" | "VERIFIER" | "WHALE" | "STREAK" | "EARLY" | "QUORUM";

export interface Profile {
  handle: string; // with @
  name: string;
  bio: string;
  /** Deterministic avatar gradient seed (0–7). */
  tone: number;
  wallet: string;
  reputation: number; // 0–100 trust score
  streak: number;
  followers: number;
  following: number;
  marketsCreated: number;
  wins: number;
  losses: number;
  profitSOL: number;
  receiptsMinted: number;
  favoriteCategories: Category[];
  badges: SocialBadge[];
  joinedLabel: string;
}

export interface FeedSide {
  name: string;
  handle: string;
  side: "YES" | "NO";
  stakeSOL: number;
}

export interface CrowdJoiner {
  handle: string;
  name: string;
  side: "YES" | "NO";
  stakeSOL: number;
  joinedAt: number;
}

export type FeedStatus = "NEGOTIATING" | "LIVE" | "RESOLVED";

/* ── Timeline (cinematic) ──────────────────────────────────────────── */

export type TimelineKey =
  | "BIRTH"
  | "NEGOTIATION"
  | "LOCKED"
  | "LIVE"
  | "EVIDENCE"
  | "CHALLENGE"
  | "APPEAL"
  | "RESOLUTION"
  | "RECEIPT";

export interface TimelineNode {
  key: TimelineKey;
  label: string;
  title: string;
  detail: string;
  /** Unix ms, or null when the node hasn't happened (future). */
  at: number | null;
  state: "done" | "current" | "future";
}

/* ── Evidence (social presentation layer) ──────────────────────────── */

export type EvidenceKind = "chart" | "tweet" | "link" | "doc" | "screenshot";

export interface EvidenceCard {
  id: string;
  kind: EvidenceKind;
  title: string;
  detail: string;
  source: string;
  /** Unix ms timestamp. */
  time: number;
  verified: boolean;
  /** Short deterministic anchor — the "proof" the card carries. */
  anchor: string;
}

/* ── Discussion ────────────────────────────────────────────────────── */

export type ReactionKind = "insight" | "shield" | "flame";

export interface DiscussionReply {
  id: string;
  handle: string;
  name: string;
  body: string;
  time: number;
  /** Evidence id quoted by this reply, if any. */
  quotesEvidence: string | null;
  reactions: Record<ReactionKind, number>;
}

export interface DiscussionThread {
  id: string;
  handle: string;
  name: string;
  body: string;
  time: number;
  pinned: boolean;
  /** Moderation / quorum note tone. */
  mod: boolean;
  quotesEvidence: string | null;
  reactions: Record<ReactionKind, number>;
  replies: DiscussionReply[];
}

/* ── The living market ─────────────────────────────────────────────── */

export interface ResolutionCard {
  kind: "PAYOUT" | "REFUND";
  verdict: string;
  winnerHandle: string | null;
  winnerName: string | null;
  loserHandle: string | null;
  loserName: string | null;
  payoutLabel: string | null;
  method: string;
  confidence: number;
  at: number;
  receiptNo: string | null;
}

export interface FeedMarket {
  id: string;
  argument: string;
  category: Category;
  creatorHandle: string;
  participants: [FeedSide, FeedSide];
  /** Crowd beyond the two principals — the social layer. */
  crowd: CrowdJoiner[];
  poolSOL: number;
  /** Probability of YES, 0–100, alive. */
  yesProb: number;
  /** Drift direction −1..1 — drives the random walk. */
  momentum: number;
  createdAt: number;
  endsAt: number;
  status: FeedStatus;
  evidence: EvidenceCard[];
  discussion: DiscussionThread[];
  resolved: ResolutionCard | null;
  /** Last time anything happened on this market (drives activity pulse). */
  lastActivityAt: number;
}

/* ── Activity events ───────────────────────────────────────────────── */

export type ActivityKind =
  | "JOIN"
  | "CHALLENGE"
  | "EVIDENCE"
  | "RESOLVED"
  | "RECEIPT"
  | "MILESTONE"
  | "NEW_ARGUMENT"
  | "ODDS";

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  /** Bold lead, e.g. "Priya just entered the pool". */
  lead: string;
  /** Market context, e.g. "Layer-2 fees drop below $0.01". */
  context: string;
  marketId: string | null;
  at: number;
}

/* ── The world ─────────────────────────────────────────────────────── */

export interface World {
  markets: FeedMarket[];
  /** Handles the visitor follows (friends sort reads this). */
  following: string[];
  /** Pending arguments that "arrive" during the session. */
  queue: Omit<FeedMarket, "id">[];
  /** Monotonic counters for the live stats strip. */
  statsBase: { participantsToday: number; receiptsToday: number };
}
