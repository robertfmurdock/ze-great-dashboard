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

Start with [publisher pages](../../../e2e/widget-upgrades-pages.spec.ts)
and [package upgrades](../../../e2e/widget-upgrades.spec.ts). Follow a
mode change and transfer log through the [publisher](../../../scripts/widget-upgrades.mjs)
and [incident fixture](../../../scripts/incident-fixture.mjs).

## Evidence

Identify the contract needing a real browser and what could be observed
directly. For any isolation pilot, show two opposing outcomes cannot affect
each other in either order or during overlap. A substituted response must
fail the right observer. Keep the real 304 and zero-contact checks.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

Compare the current shared files with a narrower fixture that owns its
responses and observations. Account for extra servers, setup and teardown.
Use the [prior tail measurements](../../logs/browser-test-audit.md#where-the-last-workers-finish)
to bound any scheduling benefit. Keep the existing grouping if the proposed
ownership costs more than it removes.

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).
