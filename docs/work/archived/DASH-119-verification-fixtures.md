---

area: test-architecture
review: design
---

# DASH-119 — Give each publisher scenario ownership of its state

## Outcome

Decide whether a simpler fixture can expose real browser behavior without
forcing unrelated scenarios to take turns resetting a publisher.

## Trust boundary

Keep real HTTP status, conditional requests, origin checks, private-header
observations and the dashboard layout. Do not mask a forbidden request by
discarding the wrong log entries.

## Feature flow

[Pages](../../../e2e/widget-upgrades-pages.spec.ts) and [modules](../../../e2e/widget-upgrades.spec.ts) reset separate groups in the [publisher](../../../scripts/widget-upgrades.mjs) started by the [incident fixture](../../../scripts/incident-fixture.mjs). See the [ownership comparison](../evidence/DASH-116-verification-architecture.md#ranked-alternatives).

## Evidence

Identify the contract needing a real browser and what could be observed
directly. For any isolation pilot, show two opposing outcomes cannot affect
each other in either order or during overlap. A substituted response must
fail the right observer. Keep the real 304 and zero-contact checks.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

Keep the existing groups. Revisit if one group repeatedly determines elapsed time or the publisher needs independent origins for product reasons.

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).

## Closeout review

### Evidence walkthrough

A reset within one group can erase evidence of contact or change an outstanding response. Keep real requests to observe 304 responses, transfers and private headers. The [last two workers](../../logs/browser-test-audit.md#where-the-last-workers-finish) finished within a second in four prior full checks.

### Whole-change review

A per-case server adds origin and shutdown work. Filtering logs could hide unexpected contact. Retain group ownership. No overlap introduced or isolation claim made.

## Result

See the [verification design](../../logs/browser-test-audit.md#local-verification-architecture-review) for measurements and limits.
