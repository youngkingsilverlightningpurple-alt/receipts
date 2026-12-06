/* ── Receipts · Truth Engine · Negotiation ───────────────────────────
   Two participants. Each names a number. Max two counter offers each.
   Agreement locks the midpoint. No agreement? The engine seeds the
   pm-AMM custom odds and the market still locks — the demo cannot
   die from an awkward negotiation.

   All functions are pure: (market, …) → market, or throw.              */

import type { Market, Offer } from "./types";
import { transition } from "./stateMachine";
import { signatureLike } from "./hash";

/** Meet-point tolerance, in percentage points. */
export const AGREEMENT_THRESHOLD = 8;

/** Hard cap of counter offers per participant. */
export const MAX_COUNTERS = 2;

export class NegotiationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NegotiationError";
  }
}

/** Each side's live position: latest offer if any, otherwise their open belief. */
export function currentPositions(market: Market): { a: number; b: number } {
  const latest = (participantId: string, open: number): number => {
    const offers = market.negotiation.offers.filter((o) => o.participantId === participantId);
    return offers.length ? offers[offers.length - 1].probability : open;
  };
  return {
    a: latest(market.participants[0].id, market.participants[0].openOdds),
    b: latest(market.participants[1].id, market.participants[1].openOdds),
  };
}

export function countersRemaining(market: Market, participantId: string): number {
  const used = market.negotiation.countersUsed[participantId] ?? 0;
  return Math.max(0, MAX_COUNTERS - used);
}

export function canAgree(market: Market): boolean {
  const { a, b } = currentPositions(market);
  return Math.abs(a - b) <= AGREEMENT_THRESHOLD;
}

export function meetPoint(market: Market): number {
  const { a, b } = currentPositions(market);
  return Math.round((a + b) / 2);
}

/**
 * Submit an offer. First offer from a participant is an OPENING;
 * anything after is a COUNTER and burns one of the two allowed.
 * Falls back to the seeded odds is handled by `fallbackToSeed`.
 */
export function submitOffer(
  market: Market,
  participantId: string,
  probability: number,
  at: number = Date.now(),
): Market {
  if (market.status !== "NEGOTIATING") {
    throw new NegotiationError(`Offers are closed in status ${market.status}.`);
  }
  const p = market.participants.find((x) => x.id === participantId);
  if (!p) throw new NegotiationError(`Unknown participant ${participantId}.`);
  if (probability < 0 || probability > 100) throw new NegotiationError("Offer must be 0–100.");

  const prior = market.negotiation.offers.filter((o) => o.participantId === participantId);
  const kind: Offer["kind"] = prior.length === 0 ? "OPENING" : "COUNTER";
  if (kind === "COUNTER") {
    if (countersRemaining(market, participantId) <= 0) {
      throw new NegotiationError(
        `Counter-offer cap reached for ${participantId} — fallback to seeded odds is next.`,
      );
    }
  }

  const offer: Offer = { participantId, probability, at, kind };
  return {
    ...market,
    negotiation: {
      ...market.negotiation,
      offers: [...market.negotiation.offers, offer],
      countersUsed: {
        ...market.negotiation.countersUsed,
        [participantId]: kind === "COUNTER" ? (market.negotiation.countersUsed[participantId] ?? 0) + 1 : 0,
      },
    },
  };
}

/**
 * MUTUAL AGREEMENT — both sides accept the meet point. The market
 * LOCKS at the negotiated midpoint, with explicit acceptance state.
 */
export function agree(market: Market, at: number = Date.now()): Market {
  if (market.status !== "NEGOTIATING") {
    throw new NegotiationError(`Cannot agree in status ${market.status}.`);
  }
  if (!canAgree(market)) {
    throw new NegotiationError("Positions are further apart than the meet-point tolerance.");
  }
  const locked = meetPoint(market);
  const [a, b] = market.participants.map((p) => p.id);

  const withAcceptance: Market = {
    ...market,
    negotiation: {
      ...market.negotiation,
      mode: "NEGOTIATED",
      acceptedBy: { [a]: true, [b]: true },
      agreedOdds: locked,
      agreedAt: at,
      closedBy: "MUTUAL_AGREEMENT",
    },
    finalOdds: locked,
  };

  return transition(
    withAcceptance,
    "LOCKED",
    `Mutual agreement at ${locked}% — both sides accepted the meet point.`,
    at,
  );
}

/**
 * TAKE-IT-OR-LEAVE-IT — negotiation stalled, so the engine seeds the
 * market at the custom pm-AMM odds. The market still LOCKS.
 */
export function fallbackToSeed(market: Market, at: number = Date.now()): Market {
  if (market.status !== "NEGOTIATING") {
    throw new NegotiationError(`Cannot fallback in status ${market.status}.`);
  }
  const seed = market.seededOdds;
  const [a, b] = market.participants.map((p) => p.id);

  const seeded: Market = {
    ...market,
    negotiation: {
      ...market.negotiation,
      mode: "FALLBACK_SEEDED",
      acceptedBy: { [a]: false, [b]: false },
      agreedOdds: seed,
      agreedAt: at,
      closedBy: "SEEDED_FALLBACK",
    },
    finalOdds: seed,
  };

  return transition(
    seeded,
    "LOCKED",
    `Negotiation exhausted — engine seeded pm-AMM custom odds at ${seed}%.`,
    at,
  );
}

/**
 * COMMIT — both stakes enter the commitment vault. LOCKED → LIVE.
 * This is the cold-start solution: the market is born liquid.
 */
export function commitToVault(market: Market, at: number = Date.now()): Market {
  if (market.status !== "LOCKED") {
    throw new NegotiationError(`Cannot commit in status ${market.status}.`);
  }
  const [a, b] = market.participants;
  const live = {
    ...market,
    vault: {
      seededAt: at,
      amountEachSOL: a.stake,
      participants: [a.id, b.id] as [string, string],
      address: signatureLike(`${market.id}:vault:${at}`).slice(0, 32),
    },
  };
  return transition(live, "LIVE", `Commitment vault seeded — ${a.stake} SOL each. Market is live.`, at);
}

/**
 * VAULT RECORD (pm-AMM path, Phase 3) — records the real vault address
 * from the market adapter WITHOUT transitioning. The transition to LIVE
 * happens only after the pool publication confirms, so an interrupted
 * publication leaves a valid LOCKED market with its funding recorded.
 */
export function seedVault(
  market: Market,
  vault: { seededAt: number; amountEachSOL: number; participants: [string, string]; address: string },
): Market {
  if (market.status !== "LOCKED") {
    throw new NegotiationError(`Cannot record a vault in status ${market.status}.`);
  }
  return {
    ...market,
    vault: {
      seededAt: vault.seededAt,
      amountEachSOL: vault.amountEachSOL,
      participants: vault.participants,
      address: vault.address,
    },
  };
}
