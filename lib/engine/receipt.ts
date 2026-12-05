/* ── Receipts · Truth Engine · Receipt generator ─────────────────────
   The receipt is the product. Immutable by construction:

     · content  — canonical JSON committing every material fact
     · proof    — deterministic signature-like id over that content
     · verify() — recomputes the proof; any tampering breaks it

   The existing beautiful Receipt UI consumes this object.              */

import type { Market, Receipt, ReceiptParticipant } from "./types";
import { signatureLike, shortProof } from "./hash";
import { transition } from "./stateMachine";

export class ReceiptError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReceiptError";
  }
}

function participantOf(market: Market, id: string): ReceiptParticipant {
  const p = market.participants.find((x) => x.id === id);
  if (!p) throw new ReceiptError(`Participant ${id} missing from market.`);
  return {
    name: p.name,
    handle: p.handle,
    side: p.side,
    initialBelief: p.openOdds,
    stakeSOL: p.stake,
  };
}

/**
 * RESOLVED → RECEIPT_GENERATED. Freezes the market's truth into an
 * immutable artifact. The proof commits to the canonical content —
 * recompute it any time with `verifyReceipt`.
 */
export function generateReceipt(market: Market, at: number = Date.now()): { market: Market; receipt: Receipt } {
  if (market.status !== "RESOLVED") {
    throw new ReceiptError(`Receipts mint only from RESOLVED markets (got ${market.status}).`);
  }
  if (!market.resolution) {
    throw new ReceiptError("Cannot mint a receipt without a resolution.");
  }

  const r = market.resolution;
  const [p0, p1] = market.participants;

  const winner = r.kind === "PAYOUT" && r.winnerId ? participantOf(market, r.winnerId) : null;
  const loser =
    r.kind === "PAYOUT" && r.winnerId
      ? participantOf(market, market.participants.find((p) => p.id !== r.winnerId)!.id)
      : null;

  const sources = Array.from(new Set(market.evidence.map((e) => e.source)));
  const timestamp = new Date(r.at).toISOString();

  // Canonical content — every material fact, in a fixed field order.
  const content = JSON.stringify({
    v: 1,
    no: market.no,
    marketId: market.id,
    argument: market.argument,
    category: market.category,
    participants: market.participants.map((p) => ({ id: p.id, name: p.name, handle: p.handle, side: p.side, openOdds: p.openOdds, stake: p.stake })),
    initialOdds: market.initialOdds,
    finalOdds: market.finalOdds,
    negotiationMode: market.negotiation.mode,
    closedBy: market.negotiation.closedBy,
    vault: market.vault ? { amountEachSOL: market.vault.amountEachSOL, address: market.vault.address } : null,
    evidence: market.evidence.map((e) => ({ id: e.id, source: e.source, anchor: e.anchor, verified: e.verified })),
    challenges: market.challenges.map((c) => ({ challenger: c.challenger, bondSOL: c.bondSOL, status: c.status })),
    quorum: market.quorum,
    resolution: { kind: r.kind, method: r.method, winnerId: r.winnerId, at: r.at, guards: r.guards.map((g) => ({ id: g.id, passed: g.passed })) },
    rules: market.rules,
    expiryLabel: market.expiryLabel,
    scenarioId: market.scenarioId,
  });

  const proof = signatureLike(`RCP|${content}`);

  const receipt = Object.freeze({
    no: market.no,
    id: `RCP-${market.no}` as const,
    marketId: market.id,
    argument: market.argument,
    category: market.category,
    participants: [
      participantOf(market, p0.id),
      participantOf(market, p1.id),
    ] as [ReceiptParticipant, ReceiptParticipant],
    initialOdds: { ...market.initialOdds },
    finalOdds: {
      yes: market.finalOdds ?? 50,
      lockedAt: market.negotiation.agreedAt ?? market.creationTimestamp,
      mode: market.negotiation.mode ?? "FALLBACK_SEEDED",
    },
    outcome: {
      verdict: r.verdictLabel,
      kind: r.kind,
      winner: winner
        ? {
            name: winner.name,
            handle: winner.handle,
            payout: r.payout ? `${r.payout.amountSOL.toFixed(4)} SOL` : "—",
          }
        : null,
      loser: loser
        ? { name: loser.name, handle: loser.handle, note: "PAID THE TRUTH TAX — RESPECT EARNED." }
        : null,
    },
    evidence: { count: market.evidence.length, sources },
    resolutionMethod: r.method,
    timestamp,
    proof,
    content,
  });

  // Explicit final transition: RESOLVED → RECEIPT_GENERATED.
  const t = transition(market, "RECEIPT_GENERATED", `Receipt ${receipt.id} minted — proof ${shortProof(receipt.proof)}.`, at);
  return { market: { ...t, receipt }, receipt };
}

/** Integrity check: recompute the proof from the committed content. */
export function verifyReceipt(receipt: Receipt): { ok: boolean; expected: string } {
  const expected = signatureLike(`RCP|${receipt.content}`);
  return { ok: expected === receipt.proof, expected };
}

/** Short display form for the UI ("5Kd9xR7vN2pQz…aQf7Y" shape). */
export function proofLabel(receipt: Receipt): string {
  return shortProof(receipt.proof);
}
