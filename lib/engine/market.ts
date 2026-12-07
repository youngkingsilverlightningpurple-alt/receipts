/* ── Receipts · Truth Engine · Market factory ────────────────────────
   The single place a Market is born. DRAFT → CREATED is the mint
   moment: rules drafted, number assigned, audit trail started.         */

import type { Market, Participant, Scenario } from "./types";
import { transition } from "./stateMachine";
import { signatureLike } from "./hash";

/** The longest claim the engine accepts — beyond this the argument is a
 *  manifesto, not a market. Enforced at the front door, not in the UI. */
export const MAX_ARGUMENT_LENGTH = 280;

export class MarketError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MarketError";
  }
}

export interface CreateOpts {
  /** Receipt number — the next open slot on the wall. Assigned by the store. */
  no?: string;
  at?: number;
}

export function createMarket(scenario: Scenario, opts: CreateOpts = {}): Market {
  const at = opts.at ?? Date.now();
  const participants = scenario.participants.map((p: Participant) => ({ ...p })) as [
    Participant,
    Participant,
  ];

  const draft: Market = {
    id: `MKT-${signatureLike(`${scenario.id}:${at}`).slice(0, 10)}`,
    no: opts.no ?? "0042",
    argument: scenario.argument,
    category: scenario.category,
    creator: scenario.creator,
    participants,
    creationTimestamp: at,
    expiry: at + 30 * 24 * 60 * 60 * 1000,
    expiryLabel: scenario.expiryLabel,
    initialOdds: { yes: participants[0].openOdds, no: participants[1].openOdds },
    seededOdds: scenario.seededOdds,
    finalOdds: null,
    status: "DRAFT",
    rules: scenario.rules,
    negotiation: {
      mode: null,
      offers: [],
      countersUsed: {},
      acceptedBy: {},
      agreedOdds: null,
      agreedAt: null,
      closedBy: null,
    },
    evidence: [],
    challengeWindowMs: scenario.challengeWindowMs,
    challengeWindowOpensAt: null,
    challenges: [],
    quorum: { required: scenario.quorum.required, total: scenario.quorum.total, attested: 0 },
    vault: null,
    resolution: null,
    receipt: null,
    verdictProposal: { ...scenario.verdict },
    history: [],
    scenarioId: scenario.id,
  };

  return transition(draft, "CREATED", "Argument parsed, resolution rules drafted, market minted.", at);
}

/**
 * A free-typed argument that matches no engine preset. The engine
 * drafts generic rules and — critically — attaches NO verdict
 * proposal. If nothing verifiable emerges, resolution refunds
 * instead of guessing. The invariant starts at the front door.
 */
export function createCustomMarket(argument: string, opts: CreateOpts = {}): Market {
  const trimmed = argument.trim();
  if (!trimmed) {
    throw new MarketError("The engine mints nothing from silence — name the disagreement.");
  }
  if (trimmed.length > MAX_ARGUMENT_LENGTH) {
    throw new MarketError(
      `A claim must fit in ${MAX_ARGUMENT_LENGTH} characters — this one is ${trimmed.length}.`,
    );
  }
  const at = opts.at ?? Date.now();
  const participants = [
    {
      id: "you",
      name: "You",
      handle: "@you",
      side: "YES" as const,
      claim: trimmed.replace(/\.$/, ""),
      openOdds: 62,
      stake: 0.05,
    },
    {
      id: "them",
      name: "The Room",
      handle: "@theroom",
      side: "NO" as const,
      claim: "Not convinced",
      openOdds: 42,
      stake: 0.05,
    },
  ] as [Participant, Participant];

  const draft: Market = {
    id: `MKT-${signatureLike(`custom:${trimmed}:${at}`).slice(0, 10)}`,
    no: opts.no ?? "0042",
    argument: trimmed,
    category: "OPEN",
    creator: "@you",
    participants,
    creationTimestamp: at,
    expiry: at + 30 * 24 * 60 * 60 * 1000,
    expiryLabel: "DEC 31 · 23:59 UTC",
    initialOdds: { yes: participants[0].openOdds, no: participants[1].openOdds },
    seededOdds: 52,
    finalOdds: null,
    status: "DRAFT",
    rules:
      "Resolve YES if the claim is verified by two independent public sources archived and verifiable before expiry. If no source can verify the claim, the protocol refunds — it can fail to pay; it can never wrongfully pay.",
    negotiation: {
      mode: null,
      offers: [],
      countersUsed: {},
      acceptedBy: {},
      agreedOdds: null,
      agreedAt: null,
      closedBy: null,
    },
    evidence: [],
    challengeWindowMs: 2 * 60 * 60 * 1000,
    challengeWindowOpensAt: null,
    challenges: [],
    quorum: { required: 5, total: 7, attested: 0 },
    vault: null,
    resolution: null,
    receipt: null,
    verdictProposal: null,
    history: [],
    scenarioId: "custom",
  };

  return transition(draft, "CREATED", "Argument parsed, resolution rules drafted, market minted.", at);
}
