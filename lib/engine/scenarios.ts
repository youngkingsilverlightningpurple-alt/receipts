/* ── Receipts · Truth Engine · Demo scenarios ────────────────────────
   Realistic argument markets. The canonical scenario is the one the
   locked UI was designed around; the second is the spec's worked
   example (Auren 65% vs Alex 40%). Two different winners on purpose —
   the engine decides, the scenario does not.                           */

import type { Scenario } from "./types";

export const CANONICAL_SCENARIO: Scenario = {
  id: "sol-eth-flip",
  argument: "Solana will flip Ethereum this year.",
  category: "MARKETS",
  creator: "@alexhunt",
  participants: [
    {
      id: "alex",
      name: "Alex",
      handle: "@alexhunt",
      side: "YES",
      claim: "Solana flips Ethereum",
      openOdds: 70,
      stake: 0.05,
    },
    {
      id: "mara",
      name: "Mara",
      handle: "@marabuilds",
      side: "NO",
      claim: "Ethereum holds the line",
      openOdds: 40,
      stake: 0.05,
    },
  ],
  seededOdds: 55,
  rules:
    "Resolve YES if Solana's fully diluted market cap exceeds Ethereum's for 24 consecutive hours, verified via CoinGecko snapshots. Expires Dec 31, 23:59 UTC.",
  expiryLabel: "DEC 31 · 23:59 UTC",
  challengeWindowMs: 2 * 60 * 60 * 1000, // 2 hours — displayed as a real countdown
  quorum: { required: 5, total: 7 },
  evidenceScript: [
    {
      offsetMs: 0,
      label: "DEC 05 · 14:02 UTC",
      title: "Snapshot taken",
      detail: "SOL FDV $118.4B · ETH FDV $512.7B — source archived on-chain",
      source: "CoinGecko",
      verified: true,
    },
    {
      offsetMs: 1600,
      label: "DEC 06 · 09:31 UTC",
      title: "Second snapshot",
      detail: "No 24h crossover window detected in trailing data",
      source: "CoinGecko",
      verified: true,
    },
    {
      offsetMs: 3200,
      label: "DEC 06 · 15:20 UTC",
      title: "Independent attestation",
      detail: "Third-party checker confirmed rule semantics before quorum",
      source: "Arbiter quorum",
      verified: true,
    },
  ],
  verdict: {
    winnerId: "mara",
    verdictLabel: "NO — Ethereum holds the line",
    rationale:
      "Across every 24-hour window in the trailing data, ETH FDV stayed above SOL FDV. The claim's own rule was never met.",
  },
};

export const QUARTERLY_SCENARIO: Scenario = {
  id: "sol-eth-quarter",
  argument: "Will SOL outperform ETH this quarter?",
  category: "MARKETS",
  creator: "@auren",
  participants: [
    {
      id: "auren",
      name: "Auren",
      handle: "@auren",
      side: "YES",
      claim: "SOL outperforms ETH this quarter",
      openOdds: 65,
      stake: 0.05,
    },
    {
      id: "alex",
      name: "Alex",
      handle: "@alexhunt",
      side: "NO",
      claim: "ETH holds the crown this quarter",
      openOdds: 40,
      stake: 0.05,
    },
  ],
  seededOdds: 55,
  rules:
    "Resolve YES if SOL's price return over the quarter exceeds ETH's return over the same window, measured from quarter open to close, verified via CoinGecko quarterly snapshots. Expires at quarter close, 23:59 UTC.",
  expiryLabel: "DEC 31 · 23:59 UTC",
  challengeWindowMs: 2 * 60 * 60 * 1000,
  quorum: { required: 5, total: 7 },
  evidenceScript: [
    {
      offsetMs: 0,
      label: "DEC 31 · 23:59 UTC",
      title: "Quarter-close snapshot",
      detail: "SOL Q4 return +38.2% · ETH Q4 return +11.7% — spread of +26.5 pts",
      source: "CoinGecko",
      verified: true,
    },
    {
      offsetMs: 1600,
      label: "JAN 01 · 00:41 UTC",
      title: "Cross-source check",
      detail: "Second independent source reproduces the +26.5 pt spread within tolerance",
      source: "DefiLlama",
      verified: true,
    },
    {
      offsetMs: 3200,
      label: "JAN 01 · 01:12 UTC",
      title: "Independent attestation",
      detail: "Arbiter quorum confirmed the rule semantics and both snapshots",
      source: "Arbiter quorum",
      verified: true,
    },
  ],
  verdict: {
    winnerId: "auren",
    verdictLabel: "YES — SOL outperformed ETH",
    rationale:
      "Both sources agree: SOL returned +38.2% against ETH's +11.7% for the quarter. The rule was met, plainly.",
  },
};

export const BTC_SCENARIO: Scenario = {
  id: "btc-150k",
  argument: "Bitcoin hits $150k before 2027.",
  category: "MARKETS",
  creator: "@alexhunt",
  participants: [
    {
      id: "alex",
      name: "Alex",
      handle: "@alexhunt",
      side: "YES",
      claim: "BTC prints $150k",
      openOdds: 68,
      stake: 0.05,
    },
    {
      id: "jonas",
      name: "Jonas",
      handle: "@jonasbrr",
      side: "NO",
      claim: "The ceiling holds",
      openOdds: 38,
      stake: 0.05,
    },
  ],
  seededOdds: 52,
  rules:
    "Resolve YES if BTC spot trades at or above $150,000 on any top-tier exchange for 1 hour before Jan 1, 2027, 00:00 UTC, verified via exchange snapshots. Expires Jan 1, 2027, 00:00 UTC.",
  expiryLabel: "JAN 01 2027 · 00:00 UTC",
  challengeWindowMs: 2 * 60 * 60 * 1000,
  quorum: { required: 5, total: 7 },
  evidenceScript: [
    {
      offsetMs: 0,
      label: "DEC 31 · 23:41 UTC",
      title: "Final window snapshot",
      detail: "BTC spot $96,180 — the $150k line was never traded through",
      source: "Coinbase",
      verified: true,
    },
    {
      offsetMs: 1600,
      label: "JAN 01 · 00:02 UTC",
      title: "Trailing-data audit",
      detail: "All-time high in window: $103,912. No 1-hour touch of $150k",
      source: "CoinGecko",
      verified: true,
    },
    {
      offsetMs: 3200,
      label: "JAN 01 · 00:31 UTC",
      title: "Independent attestation",
      detail: "Arbiter quorum confirmed the rule semantics and snapshots",
      source: "Arbiter quorum",
      verified: true,
    },
  ],
  verdict: {
    winnerId: "jonas",
    verdictLabel: "NO — the ceiling holds",
    rationale:
      "Every snapshot in the window sits far below the line. The rule was never met, and the number says so.",
  },
};

export const KEEPER_SCENARIO: Scenario = {
  id: "keeper-penalty",
  argument: "Our goalkeeper saves this penalty.",
  category: "SPORTS",
  creator: "@marabuilds",
  participants: [
    {
      id: "mara",
      name: "Mara",
      handle: "@marabuilds",
      side: "YES",
      claim: "She keeps it out",
      openOdds: 72,
      stake: 0.05,
    },
    {
      id: "kofi",
      name: "Kofi",
      handle: "@kofiwins",
      side: "NO",
      claim: "Bottom corner, no chance",
      openOdds: 45,
      stake: 0.05,
    },
  ],
  seededOdds: 58,
  rules:
    "Resolve YES if the recorded broadcast shows the penalty saved or deflated wide, verified by two independent replays. Expires at full-time whistle.",
  expiryLabel: "FULL-TIME WHISTLE",
  challengeWindowMs: 2 * 60 * 60 * 1000,
  quorum: { required: 5, total: 7 },
  evidenceScript: [
    {
      offsetMs: 0,
      label: "MATCH · 87:12",
      title: "Broadcast replay archived",
      detail: "Main angle: full stretch, glove to ball, deflected wide",
      source: "Match broadcast",
      verified: true,
    },
    {
      offsetMs: 1600,
      label: "MATCH · 87:29",
      title: "Second angle check",
      detail: "Tactical camera confirms contact — no goal given",
      source: "Stadium feed",
      verified: true,
    },
    {
      offsetMs: 3200,
      label: "FULL-TIME · FT",
      title: "Official record",
      detail: "Match sheet records a save, not a goal",
      source: "Arbiter quorum",
      verified: true,
    },
  ],
  verdict: {
    winnerId: "mara",
    verdictLabel: "YES — she kept it out",
    rationale:
      "Two angles and the official record agree: glove to ball. The save is on tape, forever.",
  },
};

/** Registry — order matters; index 0 is the demo default. */
export const SCENARIOS: Scenario[] = [
  CANONICAL_SCENARIO,
  QUARTERLY_SCENARIO,
  BTC_SCENARIO,
  KEEPER_SCENARIO,
];

/** Naive keyword match so a typed argument lands on the right engine preset. */
export function matchScenario(argument: string): Scenario | null {
  const q = argument.toLowerCase();
  if (q.includes("quarter") || q.includes("outperform")) return QUARTERLY_SCENARIO;
  if (q.includes("150") || q.includes("bitcoin") || q.includes("btc")) return BTC_SCENARIO;
  if (q.includes("goalkeeper") || q.includes("penalty") || q.includes("goal")) return KEEPER_SCENARIO;
  if (q.includes("flip") || q.includes("solana") || q.includes("ethereum") || q.includes("eth") || q.includes("sol"))
    return CANONICAL_SCENARIO;
  return null;
}

/* ── Generic draft for unrecognised arguments ────────────────────────
   No verdict proposal exists — the engine cannot know the truth of an
   arbitrary claim. So the resolution path refunds instead of guessing:
   the refund invariant applied to the front door.                      */

export const GENERIC_SCRIPT: Scenario["evidenceScript"] = [
  {
    offsetMs: 0,
    label: "WINDOW OPEN",
    title: "Public source snapshot",
    detail: "First independent source archived on-chain against the drafted rule",
    source: "Public archive",
    verified: true,
  },
  {
    offsetMs: 1600,
    label: "WINDOW MID",
    title: "Independent cross-check",
    detail: "Second source attempts to reproduce the first snapshot",
    source: "Public archive",
    verified: false,
  },
];

/** Evidence script for a market: scenario script, or the generic draft. */
export function scriptFor(scenarioId: string): Scenario["evidenceScript"] {
  const s = SCENARIOS.find((x) => x.id === scenarioId);
  return s ? s.evidenceScript : GENERIC_SCRIPT;
}

/** Scenario lookup by id. */
export function scenarioById(id: string): Scenario | null {
  return SCENARIOS.find((x) => x.id === id) ?? null;
}
