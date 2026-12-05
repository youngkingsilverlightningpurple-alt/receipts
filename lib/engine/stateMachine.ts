/* ── Receipts · Truth Engine · State machine ─────────────────────────
   Every transition is explicit, typed, and audited.
   Illegal transitions throw — the UI can never show a state the
   engine did not authorize. No hidden state.                           */

import type { Market, MarketStatus, Transition } from "./types";
import { anchorFor } from "./hash";

/** The only legal edges in the lifecycle. */
const TRANSITIONS: Record<MarketStatus, MarketStatus[]> = {
  DRAFT: ["CREATED"],
  CREATED: ["NEGOTIATING"],
  NEGOTIATING: ["LOCKED"],
  LOCKED: ["LIVE"],
  LIVE: ["RESOLVING"],
  RESOLVING: ["RESOLVED"],
  RESOLVED: ["RECEIPT_GENERATED"],
  RECEIPT_GENERATED: [],
};

export function canTransition(from: MarketStatus, to: MarketStatus): boolean {
  return (TRANSITIONS[from] ?? []).includes(to);
}

export function allowedNext(from: MarketStatus): MarketStatus[] {
  return TRANSITIONS[from] ?? [];
}

export class IllegalTransitionError extends Error {
  constructor(from: MarketStatus, to: MarketStatus) {
    super(`Illegal transition ${from} → ${to}. Allowed: ${(TRANSITIONS[from] ?? []).join(", ") || "none"}`);
    this.name = "IllegalTransitionError";
  }
}

/**
 * Assert the edge is legal and append a signed audit entry to
 * market.history. Returns a NEW market object (pure).
 */
export function transition(
  market: Market,
  to: MarketStatus,
  reason: string,
  at: number = Date.now(),
): Market {
  const from = market.status;
  if (!canTransition(from, to)) throw new IllegalTransitionError(from, to);

  const t: Transition = {
    from,
    to,
    at,
    reason,
    anchor: anchorFor(`${market.id}|${from}|${to}|${reason}|${at}`),
  };

  return { ...market, status: to, history: [...market.history, t] };
}
