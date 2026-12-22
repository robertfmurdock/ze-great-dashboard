---

area: test-architecture
review: standard
---

# DASH-81 — Isolate which deferred imports require a warm cache

## Outcome

Reduce repeated chart setup while retaining native module resolution and protection against
stale cached code.

## Trust boundary

Changing the cache state can hide fallback to previously accepted bytes. A 304 requires a
real cached response. Keep real origin, transfer and execution observations.

## Feature flow

[Six failure cases](../../../e2e/widget-upgrades.spec.ts#L231) load a working chart and
another board before expansion. [Publisher
behavior](../../../scripts/widget-upgrades.mjs#L264) distinguishes redirects, changed
content, missing files and conditional replies. Review the [original failure
controls](../archived/DASH-23-widget-lazy-loading.md#closeout-review).

## Evidence

Preserve 115 and 121 warm. Keep a warm withdrawal and any redirect, replacement or undeclared
identity where cached success could mask a refusal. Compare cold and warm transfer paths for
116–120. A reduction must still catch forbidden contact, changed execution and loss of the
existing summary. An unchanged error label is insufficient.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Measure the cost of warming separately. Try removing the extra board for one independent
variation first. Verify a reversible fault at the relevant boundary, including a stale
success if applicable. If warmth is part of each contract, retain it and document why. Do not
share mutable profiles across tests.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
