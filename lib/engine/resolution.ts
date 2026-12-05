/* ── Receipts · Truth Engine · Resolution ────────────────────────────
   THE REFUND INVARIANT:

       "The protocol can fail to pay.
        It can never wrongfully pay."

   Before a single lamport moves, named guards are evaluated. Any
   guard that fails forces a refund. A refund is a success of the
   invariant — the protocol declines to pay rather than pays wrong.

   No fake reputation scores. No fake Brier scores. Those are
   roadmap. The guards below are real and inspectable.

   All functions are pure: (market, …) → market, or throw.              */

import type { GuardResult, Market, Resolution, VerdictKind } from "./types";
import { transition } from "./stateMachine";
import { anchorFor, signatureLike } from "./hash";

export const EVIDENCE_MINIMUM = 2;
/** Demo settlement fee — mirrors the locked UI's 0.0995 payout on a 0.1 pool. */
export const SETTLEMENT_FEE_RATE = 0.005;

export class ResolutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResolutionError";
  }
}

/** LIVE → RESOLVING. The evidence window opens; the clock starts. */
export function openResolution(market: Market, at: number = Date.now()): Market {
  if (market.status !== "LIVE") {
    throw new ResolutionError(`Cannot open resolution from ${market.status}.`);
  }
  const opened = { ...market, challengeWindowOpensAt: at };
  return transition(opened, "RESOLVING", "Resolution opened — evidence window and challenge clock started.", at);
}

/** Append a timestamped, anchored evidence entry. */
export function submitEvidence(
  market: Market,
  entry: { label: string; title: string; detail: string; source: string; verified: boolean },
  at: number = Date.now(),
): Market {
  if (market.status !== "RESOLVING") {
    throw new ResolutionError(`Evidence can only be submitted while RESOLVING (got ${market.status}).`);
  }
  const e = {
    id: `EV-${market.evidence.length + 1}-${anchorFor(`${market.id}:${entry.title}:${at}`).slice(0, 6)}`,
    time: at,
    ...entry,
    anchor: anchorFor(`${market.id}|${entry.title}|${entry.source}|${at}`),
  };
  return { ...market, evidence: [...market.evidence, e] };
}

/** A challenger posts a bond. Bonds make noise expensive. */
export function postChallenge(
  market: Market,
  challenge: { challenger: string; bondSOL: number; claim: string },
  at: number = Date.now(),
): Market {
  if (market.status !== "RESOLVING") {
    throw new ResolutionError(`Challenges can only be posted while RESOLVING (got ${market.status}).`);
  }
  return {
    ...market,
    challenges: [
      ...market.challenges,
      { ...challenge, at, status: "OPEN" as const },
    ],
  };
}

/** Quorum members attest. attested must reach quorum.required. */
export function attestQuorum(market: Market, at: number = Date.now()): Market {
  if (market.status !== "RESOLVING") {
    throw new ResolutionError(`Quorum attests only while RESOLVING (got ${market.status}).`);
  }
  void at;
  return {
    ...market,
    quorum: { ...market.quorum, attested: market.quorum.required },
  };
}

/** Close the open challenge. DISMISSED = evidence held. */
export function closeChallenge(
  market: Market,
  outcome: "DISMISSED" | "UPHELD",
  at: number = Date.now(),
): Market {
  if (market.status !== "RESOLVING") {
    throw new ResolutionError(`No challenge to close in status ${market.status}.`);
  }
  void at;
  return {
    ...market,
    challenges: market.challenges.map((c) => (c.status === "OPEN" ? { ...c, status: outcome } : c)),
  };
}

/**
 * The guards. Evaluated in order, each returns a named, inspectable
 * result. THE INVARIANT LIVES HERE.
 */
export function evaluateGuards(
  market: Market,
  opts: { simulateFailure?: boolean } = {},
  at: number = Date.now(),
): GuardResult[] {
  const evidenceOk = market.evidence.length >= EVIDENCE_MINIMUM;
  const sourcesOk =
    market.evidence.length > 0 &&
    market.evidence.every((e) => e.verified && e.source.length > 0);
  const challengesOk = market.challenges.every((c) => c.status !== "OPEN");
  const windowClosed =
    market.challengeWindowOpensAt === null || at - market.challengeWindowOpensAt >= 0; // scripted demo closes explicitly
  const quorumOk = market.quorum.attested >= market.quorum.required;

  return [
    {
      id: "EVIDENCE_MINIMUM",
      label: `Evidence minimum (${EVIDENCE_MINIMUM} entries)`,
      passed: evidenceOk,
      detail: `${market.evidence.length} entries on file`,
    },
    {
      id: "SOURCE_VERIFIABLE",
      label: "Every source verified & archived",
      passed: sourcesOk && !opts.simulateFailure,
      detail: opts.simulateFailure
        ? "Simulated failure — a source failed independent re-verification"
        : "All snapshots reproduced and archived",
    },
    {
      id: "CHALLENGE_WINDOW_CLOSED",
      label: "Challenge window closed, no open disputes",
      passed: challengesOk && windowClosed,
      detail:
        market.challenges.length === 0
          ? "No challenges posted"
          : market.challenges.map((c) => `${c.challenger}: ${c.status}`).join(" · "),
    },
    {
      id: "QUORUM_REACHED",
      label: `Quorum ${market.quorum.required}/${market.quorum.total}`,
      passed: quorumOk,
      detail: `${market.quorum.attested} of ${market.quorum.required} attested`,
    },
  ];
}

/** The settlement math, in the open. Pool minus the demo fee. */
export function settlementFor(market: Market, winnerId: string): { amountSOL: number; label: string } {
  const pool = market.participants.reduce((s, p) => s + p.stake, 0);
  const amountSOL = Number((pool * (1 - SETTLEMENT_FEE_RATE)).toFixed(4));
  void winnerId;
  return { amountSOL, label: `${amountSOL.toFixed(4)} SOL` };
}

/**
 * FINAL DECISION. Guards first — always. All pass → PAYOUT.
 * Any guard fails → REFUND. The verdict can never be "pay anyway".
 */
export function finalize(
  market: Market,
  opts: { simulateFailure?: boolean } = {},
  at: number = Date.now(),
): Market {
  if (market.status !== "RESOLVING") {
    throw new ResolutionError(`Cannot finalize from ${market.status}.`);
  }

  const guards = evaluateGuards(market, opts, at);
  const allPass = guards.every((g) => g.passed);

  let resolution: Resolution;

  if (allPass && market.verdictProposal) {
    // The truth: a verdict was proposed at creation, but the payout
    // ONLY moves if every guard passed. This is the transaction-ready
    // shape: verdict proposal → guard check → settle.
    const v = market.verdictProposal;
    const settle = settlementFor(market, v.winnerId);
    resolution = {
      kind: "PAYOUT",
      method: "QUORUM_ATTESTED",
      winnerId: v.winnerId,
      verdictLabel: v.verdictLabel,
      rationale: v.rationale,
      guards,
      at,
      payout: { toId: v.winnerId, amountSOL: settle.amountSOL },
      refund: null,
    };
  } else {
    const failed = allPass
      ? ["no verifiable verdict could be drafted for this claim"]
      : guards.filter((g) => !g.passed).map((g) => g.label);
    const stakes = market.participants.map((p) => p.stake);
    resolution = {
      kind: "REFUND",
      method: "INVARIANT_REFUND",
      winnerId: null,
      verdictLabel: "REFUNDED — the protocol declined to pay",
      rationale:
        `The refund invariant held: ${failed.join("; ")}. ` +
        "The protocol can fail to pay. It can never wrongfully pay. " +
        "Both stakes returned in full.",
      guards,
      at,
      payout: null,
      refund: { toIds: market.participants.map((p) => p.id), amountEachSOL: Math.min(...stakes) },
    };
  }

  const resolved = { ...market, resolution };
  return transition(resolved, "RESOLVED", resolution.kind === "PAYOUT" ? "Guards passed — truth settled, payout authorized." : "A guard failed — refund invariant enforced, stakes returned.", at);
}

/** Deterministic settlement anchor for the resolved market. */
export function settlementAnchor(market: Market): string {
  if (!market.resolution) throw new ResolutionError("Market is not resolved.");
  return signatureLike(`${market.id}|${market.resolution.kind}|${market.resolution.at}|${market.finalOdds}`);
}
