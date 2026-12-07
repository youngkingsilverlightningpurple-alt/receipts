---
name: Bug report
about: Something is broken. Bring evidence.
title: "[bug] "
labels: bug
assignees: ""
---

**Rule Zero applies.** Please reproduce before reporting — claims
without reproduction get questions, not fixes.

## What happened

One or two sentences. What did you expect the protocol to do, and
what did it do instead?

## Reproduction

Steps, minimal and numbered:

1. Go to `…`
2. Do `…`
3. See `…`

If the bug touches settlement, negotiation or receipts, state whether
it reproduces in **demo mode** (deterministic in-memory ledger) or
only with a connected wallet on **devnet** — and paste any console
output or page error.

## Evidence

Screenshots, screen recordings, or a failing test sketch. If you can,
name the state the market was in (`DRAFT → CREATED → NEGOTIATING →
LOCKED → LIVE → RESOLVING → RESOLVED → RECEIPT_GENERATED`).

## Environment

- Route: `…`
- Browser / OS: `…`
- Adapter + network (the pill in the header): `demo / development`,
  `pmamm / devnet`, or `…`
- Wallet (if connected): `…`
