/* ── Receipts · canonical demo data ─────────────────────────────── */

export type ReceiptStatus = "resolved" | "pending" | "challenged";

export interface WallReceipt {
  no: string;
  topic: string;
  a: { name: string; handle: string; side: string };
  b: { name: string; handle: string; side: string };
  status: ReceiptStatus;
  result?: string;
  winner?: string;
  loser?: string;
  confidence?: number; // 0-100
  date: string;
}

export const DEMO = {
  no: "0042",
  argument: "Solana will flip Ethereum this year.",
  category: "MARKETS",
  a: {
    name: "Alex",
    handle: "@alexhunt",
    side: "YES",
    openOdds: 70,
    stake: "0.05 SOL",
  },
  b: {
    name: "Mara",
    handle: "@marabuilds",
    side: "NO",
    openOdds: 40,
    stake: "0.05 SOL",
  },
  lockedOdds: 55,
  resolutionRule:
    "Resolve YES if Solana's fully diluted market cap exceeds Ethereum's for 24 consecutive hours, verified via CoinGecko snapshots. Expires Dec 31, 23:59 UTC.",
  evidence: [
    {
      time: "DEC 05 · 14:02 UTC",
      title: "Snapshot taken",
      detail: "SOL FDV $118.4B · ETH FDV $512.7B — source archived on-chain",
      source: "CoinGecko",
    },
    {
      time: "DEC 06 · 09:31 UTC",
      title: "Second snapshot",
      detail: "No 24h crossover window detected in trailing data",
      source: "CoinGecko",
    },
    {
      time: "DEC 06 · 15:20 UTC",
      title: "Independent attestation",
      detail: "Third-party checker confirmed rule semantics before quorum",
      source: "Arbiter quorum",
    },
  ],
  outcome: {
    verdict: "NO — Ethereum holds the line",
    winner: { name: "Mara", handle: "@marabuilds", payout: "0.0995 SOL" },
    loser: { name: "Alex", handle: "@alexhunt", note: "PAID THE TRUTH TAX" },
    stamp: "DEC 07 2026 · 23:41 UTC",
    tx: "5Kd9xR7vN2pQz…aQf7Y",
  },
};

export const WALL: WallReceipt[] = [
  {
    no: "0042",
    topic: "Solana will flip Ethereum this year.",
    a: { name: "Alex", handle: "@alexhunt", side: "YES" },
    b: { name: "Mara", handle: "@marabuilds", side: "NO" },
    status: "pending",
    confidence: 55,
    date: "DEC 05",
  },
  {
    no: "0041",
    topic: "Bitcoin hits $150k before 2027.",
    a: { name: "Alex", handle: "@alexhunt", side: "YES" },
    b: { name: "Jonas", handle: "@jonasbrr", side: "NO" },
    status: "resolved",
    result: "Resolved NO",
    winner: "Jonas",
    loser: "Alex",
    confidence: 91,
    date: "DEC 03",
  },
  {
    no: "0040",
    topic: "The final ends 3–1 or higher.",
    a: { name: "Mara", handle: "@marabuilds", side: "YES" },
    b: { name: "Kofi", handle: "@kofiwins", side: "NO" },
    status: "resolved",
    result: "Resolved YES",
    winner: "Mara",
    loser: "Kofi",
    confidence: 64,
    date: "DEC 02",
  },
  {
    no: "0039",
    topic: "Layer-2 fees drop below $0.01 by Q1.",
    a: { name: "Priya", handle: "@priyalogs", side: "YES" },
    b: { name: "Desh", handle: "@deshdev", side: "NO" },
    status: "resolved",
    result: "Resolved YES",
    winner: "Priya",
    loser: "Desh",
    confidence: 78,
    date: "NOV 29",
  },
  {
    no: "0038",
    topic: "The keynote runs past its 2-hour slot.",
    a: { name: "Kofi", handle: "@kofiwins", side: "YES" },
    b: { name: "Alex", handle: "@alexhunt", side: "NO" },
    status: "challenged",
    confidence: 42,
    date: "NOV 27",
  },
  {
    no: "0037",
    topic: "Server uptime stays at 100% for 30 days.",
    a: { name: "Desh", handle: "@deshdev", side: "YES" },
    b: { name: "Mara", handle: "@marabuilds", side: "NO" },
    status: "resolved",
    result: "Resolved NO",
    winner: "Mara",
    loser: "Desh",
    confidence: 83,
    date: "NOV 24",
  },
  {
    no: "0036",
    topic: "The patch notes mention rollback nets.",
    a: { name: "Jonas", handle: "@jonasbrr", side: "YES" },
    b: { name: "Priya", handle: "@priyalogs", side: "NO" },
    status: "resolved",
    result: "Resolved YES",
    winner: "Jonas",
    loser: "Priya",
    confidence: 69,
    date: "NOV 21",
  },
  {
    no: "0035",
    topic: "The trailer drops before Friday.",
    a: { name: "Alex", handle: "@alexhunt", side: "YES" },
    b: { name: "Kofi", handle: "@kofiwins", side: "NO" },
    status: "resolved",
    result: "Resolved NO",
    winner: "Kofi",
    loser: "Alex",
    confidence: 87,
    date: "NOV 18",
  },
  {
    no: "0034",
    topic: "More than 12 forks ship this quarter.",
    a: { name: "Priya", handle: "@priyalogs", side: "YES" },
    b: { name: "Jonas", handle: "@jonasbrr", side: "NO" },
    status: "resolved",
    result: "Resolved NO",
    winner: "Jonas",
    loser: "Priya",
    confidence: 74,
    date: "NOV 15",
  },
];

export const JOURNEY = [
  "Argument",
  "Curiosity",
  "Tension",
  "Commitment",
  "Truth",
  "Proof",
  "Memory",
];
