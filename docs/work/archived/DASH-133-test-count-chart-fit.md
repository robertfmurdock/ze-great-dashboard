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
determine the available rectangle. The [count scale](../../../packages/client/src/PanelFrame.module.css#L264)
changes at 22rem. A standalone [trend](../../../packages/client/src/TestDirectionSummary.module.css#L58)
can keep wrapping down to the next type step above 15rem when content
height exceeds 10rem.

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

Complete. RoB reviewed and approved the rendered layouts.

## Execution log

Opened from RoB’s [layout decision](../archived/DASH-98-panel-layout-consistency.md#result).

The [rendered comparison](../../logs/shape-adaptive-panels-log.md#2026-12-22--making-room-for-a-standalone-trend)
found a phone regression in the first width-only fix.

## Closeout review

### Test walkthrough

[The trend fits a 378 × 360 panel](../../../e2e/board-interactions.spec.ts#L178)
advances to the second reading on two actual grids. Both require the same
panel dimensions within half a pixel, a fully intersecting chart and
contained summary and age text. On prior CSS four columns passed and
three had zero chart intersection. The [wall to phone case](../../../e2e/board-interactions.spec.ts#L201)
caught the extra chart on the phone and checks the explanation after a tap.

### Whole-change review

Only the standalone count gets the extra space. Embedded workflow counts
share a metadata row with competing evidence. The temporary comparisons
kept fonts and padding under the original panel rules. This estimates fit
for ordinary totals and cannot promise space for arbitrary labels or
additional warnings.

## Result

The trend fits all three equal-sized grid allocations. The 328 × 96
phone card keeps the reading and explanation without the trend.
