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

The [summary](../../../examples/widgets/history/summary.js#L17) requests
history and saves the days. The [upgrade cases](../../../e2e/widget-upgrades.spec.ts)
observe proxy reads separately from publisher transfers. The evaluation
marker belongs to the traced example only.

## Evidence

Capture calls to the history proxy from before initial launch through reopen. Require one per
mounted summary. Take a transfer snapshot at visible readiness before clicking on a warm
upgrade, then verify the single chart revalidation after expansion. Preserve the marker,
rendered days and header checks. Keep the eager positive control.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Folded 113 into the unmodified first load of 115.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

With one browser worker, the four selected tests took 2.3 s before and the
three retained tests took 4.0 s after. The unchanged eager control also
roughly doubled in time. No elapsed saving established.

## Result

Five board starts became four. Reopening a chart must use the same
snapshot. The upgraded chart must wait for selection to revalidate.

## Closeout review

### Test walkthrough

112 still loads the chart eagerly. In 114 the trace marker confirms one
evaluation and the rendered days and private-header checks remain. Adding
a request on each expansion produced three calls instead of one. In 115
the History heading and cold transfer set precede expansion. Loading the
chart eagerly on Latest added a 304 to the pre-click snapshot and failed
verification. After the click only the chart should revalidate.

### Whole-change review

The cold snapshot uses the original release and URL. The request observer
also serves 108 without intercepting or disabling browser caching. The
traced package remains separate because its chart has different bytes.
