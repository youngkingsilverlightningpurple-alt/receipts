/* ── Receipts · Social Market Engine · the world ─────────────────────
   Deterministic seed of the living floor: markets, evidence, debate,
   resolutions. Pure functions only — the tick loop lives in store.tsx.
   The world persists to localStorage so a judge refresh lands back in
   the same living room, minutes later.                                */

import type {
  Category,
  CrowdJoiner,
  DiscussionThread,
  EvidenceCard,
  EvidenceKind,
  FeedMarket,
  Profile,
  TimelineNode,
  World,
} from "./types";
import { CROWD_NAMES, ROSTER } from "./roster";

/* ── deterministic randomness ──────────────────────────────────────── */

export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/* ── formatting helpers ────────────────────────────────────────────── */

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function fmtSOL(n: number): string {
  return n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2);
}

export function compact(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function relTime(ts: number, now: number): string {
  const d = Math.max(0, now - ts);
  const s = Math.floor(d / 1000);
  if (s < 5) return "now";
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export function stampOf(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${MONTHS[d.getUTCMonth()]} ${p(d.getUTCDate())} · ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}

export function dateBadgeOf(ts: number): string {
  const d = new Date(ts);
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function countdown(msLeft: number): string {
  if (msLeft <= 0) return "settling";
  const s = Math.floor(msLeft / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  if (d > 0) return `${d}d ${p(h)}:${p(m)}:${p(sec)}`;
  return `${p(h)}:${p(m)}:${p(sec)}`;
}

/* ── derived market facts ──────────────────────────────────────────── */

export function joinsOf(m: FeedMarket): number {
  return 2 + m.crowd.length;
}

export function heatOf(m: FeedMarket, now: number): number {
  const recency = Math.max(0, 1 - (now - m.lastActivityAt) / (1000 * 60 * 45));
  const timeLeft = m.endsAt - now;
  const endingSoon = timeLeft > 0 && timeLeft < 1000 * 60 * 60 * 3 ? 8 : 0;
  const resolvedDamp = m.status === "RESOLVED" ? 0.45 : 1;
  return (
    (m.poolSOL * 1.0 + joinsOf(m) * 0.5 + discussionCountOf(m) * 0.3 + recency * 6 + endingSoon) *
    resolvedDamp
  );
}

export function topSupporterOf(m: FeedMarket): CrowdJoiner | null {
  if (m.crowd.length === 0) return null;
  return m.crowd.reduce((a, b) => (b.stakeSOL > a.stakeSOL ? b : a));
}

export function crowdStakeOf(m: FeedMarket): number {
  return m.crowd.reduce((s, c) => s + c.stakeSOL, 0);
}

export function discussionCountOf(m: FeedMarket): number {
  return m.discussion.reduce((s, t) => s + 1 + t.replies.length, 0);
}

/* ── the cinematic argument timeline ───────────────────────────────── */

export function timelineOf(m: FeedMarket, now: number): TimelineNode[] {
  const rng = mulberry32(hashStr(m.id + "tl"));
  const negMs = (18 + Math.floor(rng() * 30)) * 60 * 1000;
  const negAt = m.createdAt + negMs;
  const lockAt = negAt + (6 + Math.floor(rng() * 10)) * 60 * 1000;
  const liveAt = lockAt + (3 + Math.floor(rng() * 6)) * 60 * 1000;
  const resolvedAt = m.resolved?.at ?? null;
  const challenged = hashStr(m.id) % 2 === 1;
  const appealOpen = resolvedAt !== null && now - resolvedAt < 1000 * 60 * 60 * 24;

  const done = (at: number | null): "done" | "future" => (at !== null ? "done" : "future");

  const nodes: TimelineNode[] = [
    {
      key: "BIRTH",
      label: "Birth",
      title: "Argument forged",
      detail: `Forged by ${m.creatorHandle} · rules drafted by the engine`,
      at: m.createdAt,
      state: "done",
    },
    {
      key: "NEGOTIATION",
      label: "Negotiation",
      title: "Two people named their number",
      detail: `${2 + (hashStr(m.id) % 3)} offers each · the gap breathed`,
      at: negAt,
      state: m.status === "NEGOTIATING" ? "current" : "done",
    },
    {
      key: "LOCKED",
      label: "Locked",
      title: "Reality locked",
      detail: `Agreed at ${Math.round(m.yesProb)}% · commitment vault seeded`,
      at: m.status === "NEGOTIATING" ? null : lockAt,
      state: m.status === "NEGOTIATING" ? "future" : "done",
    },
    {
      key: "LIVE",
      label: "Live",
      title: "Market live",
      detail: `Pool at ${fmtSOL(m.poolSOL)} SOL · ${joinsOf(m)} participants`,
      at: m.status === "NEGOTIATING" ? null : liveAt,
      state: m.status === "NEGOTIATING" ? "future" : done(liveAt),
    },
    {
      key: "EVIDENCE",
      label: "Evidence",
      title: "Evidence arriving",
      detail: `${m.evidence.length} entries anchored · sources on the record`,
      at: m.evidence.length > 0 ? m.evidence[0].time : null,
      state: m.status === "LIVE" ? "current" : m.status === "RESOLVED" ? "done" : "future",
    },
    {
      key: "CHALLENGE",
      label: "Challenge",
      title: challenged ? "Challenge posted" : "No challenge posted",
      detail: challenged
        ? "A challenger bonded 0.05 SOL — and was dismissed by quorum"
        : "The window stays quiet — noise has a price",
      at: challenged ? (m.status === "RESOLVED" ? (resolvedAt ?? now) - 3600_000 : now - 3600_000) : null,
      state:
        m.status === "RESOLVED"
          ? "done"
          : m.status === "LIVE" && challenged
            ? "current"
            : "future",
    },
    {
      key: "RESOLUTION",
      label: "Resolution",
      title: m.resolved ? m.resolved.verdict : "Guards pending",
      detail: m.resolved
        ? m.resolved.method.replace(/_/g, " ").toLowerCase() + " · refund invariant held"
        : "Payout only when every guard passes — or nobody is paid",
      at: resolvedAt,
      state: m.status === "RESOLVED" ? "done" : "future",
    },
    {
      key: "APPEAL",
      label: "Appeal",
      title: m.status === "RESOLVED" ? (appealOpen ? "Appeal window open" : "Appeal window closed") : "Appeal window awaits",
      detail: m.status === "RESOLVED"
        ? appealOpen
          ? "24h to challenge the verdict — bonds required"
          : "Settled beyond dispute"
        : "Opens after settlement — challenging a verdict costs a bond",
      at: null,
      state: m.status === "RESOLVED" ? (appealOpen ? "current" : "done") : "future",
    },
    {
      key: "RECEIPT",
      label: "Receipt",
      title: m.resolved ? `Receipt Nº ${m.resolved.receiptNo} minted` : "Receipt pending truth",
      detail: m.resolved
        ? "Immutable · permanent · proof-sealed"
        : "Mints only when truth settles",
      at: resolvedAt !== null ? resolvedAt + 60_000 : null,
      state: m.status === "RESOLVED" ? "done" : "future",
    },
  ];

  return nodes;
}

/* ── content factories ─────────────────────────────────────────────── */

function anchorFor(id: string, salt: string): string {
  const h = hashStr(id + salt).toString(16).padStart(8, "0");
  return `0x${h}${hashStr(salt + id).toString(16).padStart(8, "0")}`.slice(0, 18);
}

function evidenceFor(
  id: string,
  kind: EvidenceKind,
  title: string,
  detail: string,
  source: string,
  time: number,
  verified: boolean,
): EvidenceCard {
  return {
    id: `${id}-ev-${hashStr(title) % 10000}`,
    kind,
    title,
    detail,
    source,
    time,
    verified,
    anchor: anchorFor(id, title),
  };
}

function reactions(rng: () => number): { insight: number; shield: number; flame: number } {
  return { insight: Math.floor(rng() * 9) + 1, shield: Math.floor(rng() * 5), flame: Math.floor(rng() * 7) };
}

function thread(
  id: string,
  handle: string,
  body: string,
  time: number,
  rng: () => number,
  opts: { pinned?: boolean; mod?: boolean; quotesEvidence?: string | null; replies?: DiscussionThread["replies"] } = {},
): DiscussionThread {
  const p = ROSTER.find((r) => r.handle === handle);
  return {
    id,
    handle,
    name: p?.name ?? handle.replace("@", ""),
    body,
    time,
    pinned: opts.pinned ?? false,
    mod: opts.mod ?? false,
    quotesEvidence: opts.quotesEvidence ?? null,
    reactions: opts.mod ? { insight: 12, shield: 9, flame: 0 } : reactions(rng),
    replies: opts.replies ?? [],
  };
}

function reply(
  id: string,
  handle: string,
  body: string,
  time: number,
  rng: () => number,
  quotesEvidence: string | null = null,
): DiscussionThread["replies"][number] {
  const p = ROSTER.find((r) => r.handle === handle);
  return {
    id,
    handle,
    name: p?.name ?? handle.replace("@", ""),
    body,
    time,
    quotesEvidence,
    reactions: reactions(rng),
  };
}

function crowdFor(id: string, now: number, base: number, rng: () => number): CrowdJoiner[] {
  const n = base + Math.floor(rng() * 4);
  const out: CrowdJoiner[] = [];
  for (let i = 0; i < n; i++) {
    const person = pick(rng, CROWD_NAMES);
    out.push({
      handle: person.handle,
      name: person.name,
      side: rng() > 0.5 ? "YES" : "NO",
      stakeSOL: Math.round((0.02 + rng() * rng() * 1.4) * 100) / 100,
      joinedAt: now - Math.floor(rng() * 1000 * 60 * 60 * 40),
    });
  }
  return out.sort((a, b) => b.joinedAt - a.joinedAt);
}

/* ── the seed ──────────────────────────────────────────────────────── */

const H = 3600_000;
const D = 24 * H;

interface MarketSeed {
  id: string;
  argument: string;
  category: Category;
  creator: string;
  a: [string, "YES" | "NO", number]; // handle, side, stake
  b: [string, "YES" | "NO", number];
  yesProb: number;
  ageH: number; // hours ago created
  endsH: number; // hours from now it ends (negative = past)
  crowdN: number;
  kind: "LIVE" | "NEGOTIATING" | "RESOLVED";
  build?: (id: string, now: number, rng: () => number, m: FeedMarket) => Partial<FeedMarket>;
}

const SEEDS: MarketSeed[] = [
  {
    id: "m-1001",
    argument: "Bitcoin prints $150k before 2027.",
    category: "Crypto",
    creator: "@taycharts",
    a: ["@alexhunt", "YES", 0.5],
    b: ["@jonasbrr", "NO", 0.5],
    yesProb: 38,
    ageH: 216,
    endsH: -28.8,
    crowdN: 6,
    kind: "RESOLVED",
    build: (id, now, rng) => ({
      resolved: {
        kind: "PAYOUT",
        verdict: "NO — the ceiling held",
        winnerHandle: "@jonasbrr",
        winnerName: "Jonas",
        loserHandle: "@alexhunt",
        loserName: "Alex",
        payoutLabel: "+0.94 SOL",
        method: "SOURCE_VERIFIED",
        confidence: 91,
        at: now - 1.1 * D,
        receiptNo: "0041",
      },
      evidence: [
        evidenceFor(id, "chart", "Price snapshot", "BTC sat at $98.2k at the deadline block — source archived on-chain", "CoinGecko", now - 1.4 * D, true),
        evidenceFor(id, "doc", "Rule semantics review", "Third-party checker confirmed the $150k close-price rule", "Arbiter quorum", now - 1.3 * D, true),
        evidenceFor(id, "tweet", "The call, timestamped", "Alex's original claim — preserved, quoted, settled", "X", now - 8.8 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@rafaquorum", "Quorum note: settlement verified against two independent price feeds. No challenge stood. Paid clean.", now - 1.1 * D, rng, { pinned: true, mod: true }),
        thread(id + "-t1", "@taycharts", "This is why we timestamp every call. Alex, respect for paying instantly.", now - 1.0 * D, rng, {
          replies: [reply(id + "-r0", "@alexhunt", "Truth tax paid. The wall remembers. Run it back at $200k.", now - 0.9 * D, rng)],
        }),
        thread(id + "-t2", "@novastake", "91% confidence from quorum — the cleanest NO I've seen this month.", now - 0.8 * D, rng, { quotesEvidence: `${id}-ev-${hashStr("Price snapshot") % 10000}` }),
      ],
    }),
  },
  {
    id: "m-1002",
    argument: "The final ends 3–1 or higher.",
    category: "Sports",
    creator: "@kofiwins",
    a: ["@kofiwins", "YES", 0.4],
    b: ["@efeargs", "NO", 0.4],
    yesProb: 71,
    ageH: 168,
    endsH: -57.6,
    crowdN: 5,
    kind: "RESOLVED",
    build: (id, now, rng) => ({
      resolved: {
        kind: "PAYOUT",
        verdict: "YES — it ended 4–1",
        winnerHandle: "@kofiwins",
        winnerName: "Kofi",
        loserHandle: "@efeargs",
        loserName: "Efe",
        payoutLabel: "+0.72 SOL",
        method: "QUORUM_ATTESTED",
        confidence: 100,
        at: now - 2.3 * D,
        receiptNo: "0040",
      },
      evidence: [
        evidenceFor(id, "screenshot", "Full-time scoreboard", "4–1. The receipt wrote itself.", "League feed", now - 2.35 * D, true),
        evidenceFor(id, "link", "Match report", "Official report archived before quorum", "Federation", now - 2.3 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@efeargs", "I said 2–1 would be a good game. The universe said 4–1. Bond paid, no appeal.", now - 2.0 * D, rng),
        thread(id + "-t1", "@kofiwins", "The name is the record.", now - 1.9 * D, rng, {
          replies: [reply(id + "-r0", "@lunavotes", "Kofi you are UNBEATABLE on scorelines", now - 1.8 * D, rng)],
        }),
      ],
    }),
  },
  {
    id: "m-1003",
    argument: "Layer-2 fees drop below $0.01 average by Q1.",
    category: "Tech",
    creator: "@priyalogs",
    a: ["@priyalogs", "YES", 0.3],
    b: ["@zedline", "NO", 0.3],
    yesProb: 84,
    ageH: 120,
    endsH: -96,
    crowdN: 4,
    kind: "RESOLVED",
    build: (id, now, rng) => ({
      resolved: {
        kind: "PAYOUT",
        verdict: "YES — $0.004 average for 14 straight days",
        winnerHandle: "@priyalogs",
        winnerName: "Priya",
        loserHandle: "@zedline",
        loserName: "Zed",
        payoutLabel: "+0.55 SOL",
        method: "SOURCE_VERIFIED",
        confidence: 78,
        at: now - 3.9 * D,
        receiptNo: "0039",
      },
      evidence: [
        evidenceFor(id, "chart", "30-day fee curve", "Median fee crossed $0.01 on Nov 20 and never came back", "Explorer stats", now - 4.1 * D, true),
        evidenceFor(id, "doc", "Gas methodology", "Rule defined as 7-day rolling average — quorum verified the window", "Arbiter quorum", now - 4.0 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@priyalogs", "The logs were the argument. Everyone else was the noise.", now - 3.7 * D, rng),
        thread(id + "-t1", "@zedline", "Paying the truth tax with grace. Priya called it in October.", now - 3.5 * D, rng, {
          replies: [reply(id + "-r0", "@deshdev", "Zed, the wall now has a collection of your optimism", now - 3.3 * D, rng)],
        }),
      ],
    }),
  },
  {
    id: "m-1004",
    argument: "Server uptime stays at 100% for 30 days.",
    category: "Tech",
    creator: "@deshdev",
    a: ["@deshdev", "YES", 0.25],
    b: ["@marabuilds", "NO", 0.25],
    yesProb: 17,
    ageH: 288,
    endsH: -144,
    crowdN: 5,
    kind: "RESOLVED",
    build: (id, now, rng) => ({
      resolved: {
        kind: "PAYOUT",
        verdict: "NO — 42 minutes of downtime on day 19",
        winnerHandle: "@marabuilds",
        winnerName: "Mara",
        loserHandle: "@deshdev",
        loserName: "Desh",
        payoutLabel: "+0.46 SOL",
        method: "SOURCE_VERIFIED",
        confidence: 83,
        at: now - 5.9 * D,
        receiptNo: "0037",
      },
      evidence: [
        evidenceFor(id, "screenshot", "Incident report #2211", "42 minutes degraded — the log entry Desh hoped nobody would find", "Status page", now - 6.1 * D, true),
        evidenceFor(id, "tweet", "The brag, preserved", "“100% or I pay” — timestamped Oct 24", "X", now - 12 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@marabuilds", "Ship first. Brag never. The vault did the talking.", now - 5.7 * D, rng),
      ],
    }),
  },
  {
    id: "m-1005",
    argument: "The trailer drops before Friday.",
    category: "Fun",
    creator: "@alexhunt",
    a: ["@alexhunt", "YES", 0.1],
    b: ["@kofiwins", "NO", 0.1],
    yesProb: 12,
    ageH: 216,
    endsH: -192,
    crowdN: 4,
    kind: "RESOLVED",
    build: (id, now, rng) => ({
      resolved: {
        kind: "PAYOUT",
        verdict: "NO — Friday came and went, twice",
        winnerHandle: "@kofiwins",
        winnerName: "Kofi",
        loserHandle: "@alexhunt",
        loserName: "Alex",
        payoutLabel: "+0.19 SOL",
        method: "QUORUM_ATTESTED",
        confidence: 87,
        at: now - 7.9 * D,
        receiptNo: "0035",
      },
      evidence: [
        evidenceFor(id, "link", "Studio press page", "No trailer. Not Friday. Not the Friday after.", "Studio", now - 8.2 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@kofiwins", "Alex, that's three truth taxes this quarter. The vault thanks you for your service.", now - 7.7 * D, rng, {
          replies: [reply(id + "-r0", "@alexhunt", "I'm building a portfolio of receipts", now - 7.6 * D, rng)],
        }),
      ],
    }),
  },
  {
    id: "m-2001",
    argument: "Solana fee market stays under $0.001 average for a full month.",
    category: "Crypto",
    creator: "@sanaonsun",
    a: ["@sanaonsun", "YES", 0.75],
    b: ["@ivopreds", "NO", 0.75],
    yesProb: 63,
    ageH: 30,
    endsH: 108,
    crowdN: 7,
    kind: "LIVE",
    build: (id, now, rng) => ({
      evidence: [
        evidenceFor(id, "chart", "Day 12 fee curve", "Running average $0.0007 — inside the rule", "Explorer stats", now - 6 * H, true),
        evidenceFor(id, "doc", "Rule definition", "Monthly window = 30 consecutive days, verified daily snapshots", "Arbiter quorum", now - 28 * H, true),
        evidenceFor(id, "tweet", "Sana's original call", "Timestamped at forge time — receipts don't lie", "X", now - 29 * H, true),
      ],
      discussion: [
        thread(id + "-t0", "@rafaquorum", "Quorum note: snapshots verified daily. This one resolves clean either way — the rule leaves no room.", now - 20 * H, rng, { pinned: true, mod: true }),
        thread(id + "-t1", "@ivopreds", "I took NO at 55. The congestion event last cycle started exactly like this.", now - 18 * H, rng, {
          replies: [reply(id + "-r0", "@taycharts", "This cycle has 4x the capacity. Not the same tape.", now - 16 * H, rng, `${id}-ev-${hashStr("Day 12 fee curve") % 10000}`)],
        }),
        thread(id + "-t2", "@novastake", "Evidence is verified, pool is honest, odds are alive. This is what the product is for.", now - 9 * H, rng),
      ],
    }),
  },
  {
    id: "m-2002",
    argument: "The derby ends scoreless in the first half.",
    category: "Sports",
    creator: "@efeargs",
    a: ["@efeargs", "YES", 0.2],
    b: ["@lunavotes", "NO", 0.2],
    yesProb: 44,
    ageH: 20,
    endsH: 47 / 60,
    crowdN: 9,
    kind: "LIVE",
    build: (id, now, rng) => ({
      evidence: [
        evidenceFor(id, "screenshot", "Team sheets", "Both sides start their full XI — attacking lineups", "League feed", now - 2 * H, true),
        evidenceFor(id, "chart", "Last 6 derbies", "Four of six were 0–0 at the break", "Match archive", now - 14 * H, true),
      ],
      discussion: [
        thread(id + "-t0", "@jonasbrr", "Six-derby sample says the derby script is written at half-time. Efe read it right.", now - 10 * H, rng, { quotesEvidence: `${id}-ev-${hashStr("Last 6 derbies") % 10000}` }),
        thread(id + "-t1", "@kofiwins", "Ending soon — this pool is about to pay somebody's weekend.", now - 1 * H, rng),
      ],
    }),
  },
  {
    id: "m-2003",
    argument: "The election debate draws 80M live viewers.",
    category: "Politics",
    creator: "@lunavotes",
    a: ["@lunavotes", "YES", 0.6],
    b: ["@rafaquorum", "NO", 0.6],
    yesProb: 57,
    ageH: 60,
    endsH: 72,
    crowdN: 6,
    kind: "LIVE",
    build: (id, now, rng) => ({
      evidence: [
        evidenceFor(id, "link", "Broadcast projections", "Pre-event forecasts at 74M — the rule needs 80M verified", "Ratings desk", now - 2 * D, true),
        evidenceFor(id, "tweet", "Network announcement", "Simulcast across nine networks confirmed", "X", now - 2.2 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@rafaquorum", "Reminder from quorum: verified numbers only. Vibes don't count toward the 80M.", now - 1.5 * D, rng, { pinned: true, mod: true }),
        thread(id + "-t1", "@lunavotes", "Nine networks, one night. The number is there if people show up.", now - 1.1 * D, rng),
      ],
    }),
  },
  {
    id: "m-2004",
    argument: "Zero-knowledge proofs ship in a mainstream wallet this quarter.",
    category: "Tech",
    creator: "@marabuilds",
    a: ["@marabuilds", "YES", 1.2],
    b: ["@deshdev", "NO", 1.2],
    yesProb: 69,
    ageH: 96,
    endsH: 216,
    crowdN: 8,
    kind: "LIVE",
    build: (id, now, rng) => ({
      evidence: [
        evidenceFor(id, "doc", "Roadmap page (archived)", "Q1 flag named in the public roadmap — archived at forge time", "Vendor", now - 3.5 * D, true),
        evidenceFor(id, "screenshot", "Testflight build", "Proof mode toggle present in the latest beta", "Community", now - 1.2 * D, true),
        evidenceFor(id, "tweet", "The dev's own thread", "“Shipping before the quarter ends” — Mara quoted it in the rules", "X", now - 3.8 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@marabuilds", "The toggle is in the beta. Ship it or pay me.", now - 1.0 * D, rng, {
          replies: [reply(id + "-r0", "@deshdev", "Betas are not ships. See my uptime receipt for how this ends.", now - 0.9 * D, rng)],
        }),
        thread(id + "-t1", "@priyalogs", "Verified testflight screenshot is the strongest evidence type on this floor.", now - 0.6 * D, rng, { quotesEvidence: `${id}-ev-${hashStr("Testflight build") % 10000}` }),
      ],
    }),
  },
  {
    id: "m-2005",
    argument: "The keynote runs past its two-hour slot.",
    category: "Fun",
    creator: "@zedline",
    a: ["@zedline", "YES", 0.15],
    b: ["@alexhunt", "NO", 0.15],
    yesProb: 52,
    ageH: 72,
    endsH: 22,
    crowdN: 11,
    kind: "LIVE",
    build: (id, now, rng) => ({
      evidence: [
        evidenceFor(id, "link", "Agenda v3", "Published agenda: 120 minutes. The agenda is the rule.", "Event desk", now - 2.5 * D, true),
        evidenceFor(id, "tweet", "Zed's history", "Keynotes average +38 minutes over agenda since 2023", "X", now - 2.8 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@alexhunt", "Agendas are aspirational documents. I've seen four overruns in a row.", now - 1.8 * D, rng),
        thread(id + "-t1", "@novastake", "This pool has the most joyful energy on the floor. Everyone wins either way.", now - 0.7 * H, rng),
      ],
    }),
  },
  {
    id: "m-2006",
    argument: "Token-gated group chats replace Discord for the top 20 DAOs.",
    category: "Crypto",
    creator: "@novastake",
    a: ["@novastake", "YES", 0.8],
    b: ["@sanaonsun", "NO", 0.8],
    yesProb: 31,
    ageH: 120,
    endsH: 288,
    crowdN: 5,
    kind: "LIVE",
    build: (id, now, rng) => ({
      evidence: [
        evidenceFor(id, "doc", "Migration tracker", "Three of twenty DAOs running token-gated chats as primary", "Community index", now - 4 * D, true),
      ],
      discussion: [
        thread(id + "-t0", "@sanaonsun", "Discord is muscle memory. Tooling never replaces it, it stacks on top.", now - 3 * D, rng, {
          replies: [reply(id + "-r0", "@ivopreds", "Twenty DAOs is a low bar. Three down, seventeen to go.", now - 2.7 * D, rng)],
        }),
      ],
    }),
  },
  {
    id: "m-3001",
    argument: "Both sides stake 0.4 SOL that the altcoin season index flips before February.",
    category: "Crypto",
    creator: "@ivopreds",
    a: ["@ivopreds", "YES", 0.4],
    b: ["@taycharts", "NO", 0.4],
    yesProb: 49,
    ageH: 2,
    endsH: 0, // filled below — negotiating markets don't end
    crowdN: 0,
    kind: "NEGOTIATING",
  },
  {
    id: "m-3002",
    argument: "The pace car leads lap one of the showcase race.",
    category: "Sports",
    creator: "@efeargs",
    a: ["@efeargs", "YES", 0.3],
    b: ["@jonasbrr", "NO", 0.3],
    yesProb: 26,
    ageH: 1.2,
    endsH: 0,
    crowdN: 0,
    kind: "NEGOTIATING",
  },
];

const QUEUE_SEEDS: Array<{
  argument: string;
  category: Category;
  creator: string;
  a: [string, "YES" | "NO", number];
  b: [string, "YES" | "NO", number];
  yesProb: number;
}> = [
  {
    argument: "Firmware 2.0 ships before New Year.",
    category: "Tech",
    creator: "@zedline",
    a: ["@zedline", "YES", 0.35],
    b: ["@priyalogs", "NO", 0.35],
    yesProb: 58,
  },
  {
    argument: "The documentary drops before the album.",
    category: "Fun",
    creator: "@alexhunt",
    a: ["@alexhunt", "YES", 0.2],
    b: ["@miramarks", "NO", 0.2],
    yesProb: 64,
  },
  {
    argument: "A top-5 exchange lists the token before the summit.",
    category: "Crypto",
    creator: "@taycharts",
    a: ["@taycharts", "YES", 0.9],
    b: ["@rafaquorum", "NO", 0.9],
    yesProb: 41,
  },
  {
    argument: "The striker moves clubs before deadline day.",
    category: "Sports",
    creator: "@kofiwins",
    a: ["@kofiwins", "YES", 0.5],
    b: ["@lunavotes", "NO", 0.5],
    yesProb: 55,
  },
];

function personOf(handle: string, side: "YES" | "NO", stake: number) {
  const p = ROSTER.find((r) => r.handle === handle);
  return { name: p?.name ?? handle.replace("@", ""), handle, side, stakeSOL: stake };
}

export function seedWorld(now: number): World {
  const rng = mulberry32(0x5eed42);
  const markets: FeedMarket[] = SEEDS.map((s, si) => {
    const id = s.id;
    const createdAt = now - s.ageH * H;
    const endsAt = s.kind === "NEGOTIATING" ? now + (20 + si * 6) * H : now + s.endsH * H;
    const participants: FeedMarket["participants"] = [
      personOf(s.a[0], s.a[1], s.a[2]),
      personOf(s.b[0], s.b[1], s.b[2]),
    ];
    const pool = s.a[2] + s.b[2];
    const base: FeedMarket = {
      id,
      argument: s.argument,
      category: s.category,
      creatorHandle: s.creator,
      participants,
      crowd: crowdFor(id, now, s.crowdN, rng),
      poolSOL: pool,
      yesProb: s.yesProb,
      momentum: (rng() * 2 - 1) * 0.7,
      createdAt,
      endsAt,
      status: s.kind,
      evidence: [],
      discussion: [],
      resolved: null,
      lastActivityAt: now - Math.floor(rng() * 1000 * 60 * 25),
    };
    const extra = s.build?.(id, now, rng, base) ?? {};
    const merged: FeedMarket = { ...base, ...extra };
    merged.poolSOL = pool + crowdStakeOf(merged);
    return merged;
  });

  const queue = QUEUE_SEEDS.map((q, i) => {
    const createdAt = now + i * 60_000; // stamp set when it actually arrives
    return {
      argument: q.argument,
      category: q.category,
      creatorHandle: q.creator,
      participants: [personOf(q.a[0], q.a[1], q.a[2]), personOf(q.b[0], q.b[1], q.b[2])] as FeedMarket["participants"],
      crowd: [] as CrowdJoiner[],
      poolSOL: q.a[2] + q.b[2],
      yesProb: q.yesProb,
      momentum: (rng() * 2 - 1) * 0.6,
      createdAt,
      endsAt: createdAt + (18 + i * 9) * H,
      status: (i % 2 === 0 ? "NEGOTIATING" : "LIVE") as FeedMarket["status"],
      evidence: [] as EvidenceCard[],
      discussion: [] as DiscussionThread[],
      resolved: null,
      lastActivityAt: createdAt,
    };
  });

  return {
    markets,
    following: ["@alexhunt", "@marabuilds", "@priyalogs", "@kofiwins"],
    queue,
    statsBase: { participantsToday: 1268, receiptsToday: 3 },
  };
}

/* ── persistence ───────────────────────────────────────────────────── */

/** The settled-receipts floor the world is seeded on top of. One number,
    one home — every "RECEIPTS MINTED" surface adds its live deltas to it. */
export const RECEIPTS_MINTED_BASE = 41;

const STORAGE_KEY = "receipts.social.v1";

export function saveWorld(w: World): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(w));
  } catch {
    /* storage unavailable — the world just lives in memory */
  }
}

export function loadWorld(): World | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const w = JSON.parse(raw) as World;
    if (!Array.isArray(w.markets) || !Array.isArray(w.queue)) return null;
    const now = Date.now();
    // sanity gate: a snapshot from an older build (or corrupted clock)
    // is discarded — the world re-seeds rather than showing nonsense.
    const sane = w.markets.every(
      (m) =>
        Number.isFinite(m.endsAt) &&
        m.endsAt - now < 60 * D &&
        now - m.createdAt < 60 * D,
    );
    if (!sane) return null;
    // keep the floor alive: anything that expired while away gets an
    // extension — the crowd voted. Nothing ever silently "disappears".
    for (const m of w.markets) {
      if (m.status === "LIVE" && m.endsAt < now) m.endsAt = now + 2 * H;
      if (m.status === "NEGOTIATING" && m.endsAt < now) m.endsAt = now + 6 * H;
    }
    return w;
  } catch {
    return null;
  }
}

export function resetWorld(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
}
