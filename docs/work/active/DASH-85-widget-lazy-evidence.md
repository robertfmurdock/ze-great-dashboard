---

area: test-architecture
review: standard
---

# DASH-85 — Prove when the chart transfers and which reading it reuses

## Outcome

Catch an extra history request on expansion and an upgrade that downloads the chart before
selection.

## Trust boundary

One JavaScript evaluation can still accompany repeated data requests. A final transfer list
alone cannot establish order.

## Feature flow

[Summary](../../../examples/widgets/history/summary.js#L17) fills the snapshot. [Cases
112–115](../../../e2e/widget-upgrades.spec.ts#L146) observe eager, deferred, reopened and
upgraded charts.

## Evidence

Capture calls to the history proxy from before initial launch through reopen. Require one per
mounted summary. Take a transfer snapshot at visible readiness before clicking on a warm
upgrade, then verify the single chart revalidation after expansion. Preserve the marker,
rendered days and header checks. Keep the eager positive control.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Force a duplicate read and eager loading separately and require the respective assertion to
fail. Evaluate folding 113 into the unmodified first load of 115, retaining exact initial
transfers and controls. Keep 113 if the traced fixture or upgrade alters the initial
contract. Use the existing publisher log without intercepting cache traffic.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
