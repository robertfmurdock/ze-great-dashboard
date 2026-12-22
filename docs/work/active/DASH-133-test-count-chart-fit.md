---

area: layout
review: design
---

# DASH-133 — Keep the test-count chart when it fits across screen sizes

## Outcome

A viewer sees the same count, change and trend at equal panel size and
density when they fit. Respect explicit text scaling and preserve access
to the explanation even where the chart needs to disappear.

## Trust boundary

The board author chooses density. Dashboard owns text and chart layout.
Never defeat a viewer’s text scale to fit another mark.

## Feature flow

[Grid allocation and inset](../archived/DASH-98-panel-layout-consistency.md#feature-flow)
determine the available rectangle. At 22rem the [count scale](../../../packages/client/src/PanelFrame.module.css#L264)
and [trend visibility](../../../packages/client/src/TestDirectionSummary.module.css#L58)
change together. Let the chart wrap where there is room without clipping
the reading or observation age.

## Evidence

Reproduce the [equal-size comparison](../archived/DASH-98-panel-layout-consistency.md#evidence)
with the existing [100 to 120 readings](../../../e2e/board-interactions.spec.ts#L130).
Check the chart is visible in both a passing and a failing grid allocation.
Two hidden charts must fail. Compare [both sides of the threshold](../../logs/shape-adaptive-panels-log.md#2026-12-22--when-the-test-count-gains-a-chart)
and inspect explicit compact density, larger user text and a short phone
panel. Check text bounds and tap for the explanation.

## Delivery

`[patch]` for a verified layout correction. Review rendered layouts with
RoB before shipping. Keep the correction local to the test-count reading
unless a shared change has evidence for affected panels.

## Plan

Start with the red grid comparison, then adjust chart fit and review the
same views. Reuse the phone scenario for the short-panel safeguard.

## Execution log

Opened from RoB’s [layout decision](../archived/DASH-98-panel-layout-consistency.md#result).
