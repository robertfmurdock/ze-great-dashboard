---

area: test-architecture
review: standard
---

# DASH-76 — Inventory the faults widget tests can actually detect

## Outcome

Give maintainers a reproducible account of the evidence and cost of the
current widget scenarios, including checks that look similar but fail for
different reasons.

## Trust boundary

Evidence over assertion. A visible warning alone cannot establish absence
of network contact. A refusal needs an otherwise eligible input. Identify
checks that could pass even if the subject action never happened.

## Feature flow

Use the [original count](../../logs/browser-test-audit.md#december-22-2026-follow-up)
at `79be634` as a cross-check. The five `widget-*.spec.ts` files and
[remote-panel](../../../e2e/remote-panel.spec.ts) account for 121 main cases.
Enumerate actual registrations including generated rows. Reconcile drift.
Trace related component, server, hosted and installed evidence separately.

## Evidence

For each case or explicitly enumerated equivalent group, link the assertions
and identify the arranged state, action, failing observation and realistic
fault. Separate what uses Chromium from what needs a board, origin, package
or deployment. Record overlap, unproven claims and where costs recur.

Use the [existing reports](../../agents/testing.md#verification-cost). Match
Testmints phases to case names and count actual board starts, including reloads.
Keep elapsed, summed durations and any available CPU measurements separate.
Record unknowns. Exclude secrets and raw traces from the card.

## Delivery

`[none]` Review and documentation only. Leave production, tests and runners unchanged.

## Plan

Use a fresh reviewer without the other reviewer's map or a reduction target.
Start from tests and follow helpers to real callers. Use one comparable local
run where available. Record the revision, workers, conditions and inventory
under Result. Keep the original observations intact for comparison.

## Execution log

Opened for the independent widget test review.
