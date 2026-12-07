# Security Policy

Receipts is a hackathon reference implementation of a trust-based
prediction market. Its full threat model, defenses and honest edges
live in [`docs/SECURITY.md`](docs/SECURITY.md) — read that first.

## The one-sentence model

The protocol can fail to pay; it can never wrongfully pay — every
payout passes four named guards, every receipt is a frozen,
content-hashed artifact whose proof recomputes from its content.

## Reporting a vulnerability

Please open a [GitHub issue](../../issues) describing the behavior,
the reproduction path and what you expected. For anything you believe
should not be public before a fix, mark the issue clearly and keep the
reproduction minimal.

This build makes no warranties; it holds nothing of value by design:

- the demo escrow keypair is a synthetic, browser-local artifact;
- the demo adapter is always labeled as a simulated ledger;
- live-chain payouts **refuse by design** when identity cannot be
  proved — a refund is the honest settlement, not a bug.

## What is in scope

Anything in the shipped code: receipt integrity, the guard ledger,
the adapter layer, the wallet layer, input handling, the guest
receipt path.

## What is explicitly out of scope

Documented in [docs/SECURITY.md](docs/SECURITY.md) → "What is
explicitly out of scope" — sybil resistance, audit-grade signatures
(the current proof is a deterministic content hash, signature-shaped
for a drop-in swap), and deployment-level hardening (headers are
recommended in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
