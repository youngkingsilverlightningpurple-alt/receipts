---
name: Feature proposal
about: Suggest an improvement. Argue for it.
title: "[proposal] "
labels: enhancement
assignees: ""
---

## The problem, in the product's terms

What can a user not do today, or what feels wrong? One paragraph.

## The proposal

What should happen instead? Keep it small enough to review.

## Why it belongs in Receipts

The house rules rank concerns:

1. The refund invariant outranks everything — the protocol can fail
   to pay; it can never wrongfully pay. Proposals that weaken a guard
   will be rejected.
2. The layering is law — UI → stores → engine/adapter. Components
   never import blockchain code; motion observes, never mutates.
3. Evidence first — if you have measured something (bundle, paint,
   a11y, UX), cite it.

## Alternatives considered

What else could solve the same problem, including "do nothing"?

## Scope

Does this touch the state machine, the adapters, the design tokens,
the motion engine, or only components? The smaller the blast radius,
the faster the review.
