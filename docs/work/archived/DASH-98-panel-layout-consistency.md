---

area: layout
review: design
---

# DASH-98 — Decide how a panel should adapt to its available space

## Outcome

Decide when two equally sized panels showing the same reading should display
the same information. Preserve legibility at viewing distance and the board
author’s density choice.

## Trust boundary

The board allocates a rectangle. A viewer may need larger text on a wall.
Respect explicit text scaling even when less evidence fits. Forcing a chart to appear can push it onto another line.

## Feature flow

[The board grid](../../../packages/client/src/App.module.css#L87) sets the
outer size. [Body text](../../../packages/client/src/styles.css#L34) and
[panel padding](../../../packages/client/src/PanelFrame.module.css#L18)
scale with the viewport. [The trend chart](../../../packages/client/src/TestDirectionSummary.module.css#L58)
hides at a content width of 22rem or less, or a height of 10rem or less.

## Evidence

The [chart test](../../../e2e/board-interactions.spec.ts#L130) supplies readings
of 100 and 120. In a temporary Chromium probe, use eight rows, vary the
column span as below and adjust viewport height until the panel measures
378 × 360 CSS pixels within half a pixel. Keep density and motion settings
constant. Record the content width, font size, wrapping and visible evidence.

| Viewport width | Columns | Horizontal inset per side | Content width | Count font | Chart   |
| -------------: | ------: | ------------------------: | ------------: | ---------: | ------- |
|           1198 |       4 |                       9.6 |         356.8 |       28.6 | Visible |
|           1592 |       3 |                      12.7 |         350.5 |       27.6 | Hidden  |
|           2380 |       2 |                      16.0 |         344.0 |       30.2 | Hidden  |

With only the inset held at 10px, all three showed the chart. The count
button wrapped at the two larger viewports. This isolates one cause of
the visibility change. It does not establish the desired scaling policy.

## Delivery

`[none]` for the review. A visible correction needs a reproduced failure
against the agreed behavior, owner review and a separately verified change.

## Plan

Review complete. [DASH-133](../active/DASH-133-test-count-chart-fit.md)
owns the test-count correction.

## Execution log

The [standalone pilot](../../logs/browser-test-audit.md#what-a-standalone-panel-left-out)
changed the available space. A second experiment held outer size steady on
the actual board and reproduced the table above twice. No layout change
was made. [DASH-59](DASH-59-widget-viewport-stability.md) separately tracks
movement inside a live widget as host warnings change.

The [threshold review](../../logs/shape-adaptive-panels-log.md#2026-12-22--when-the-test-count-gains-a-chart)
reproduced the table. The 22rem boundary changes both chart visibility and
type size. The second line fit without clipping in the tall example. Explicit
compact density kept the chart inline at both widths. No product change.

## Closeout review

### Evidence walkthrough

The grid comparison above isolates the difference at equal outer size.
The threshold review varied the width across 22rem and then repeated with
explicit compact density. Tapping the count opened the explanation fully
inside the viewport even without the chart.

### Whole-change review

On the tall panel the chart could wrap without clipping the observation
age. The phone had only 96px of panel height. A fixed inset or a forced
chart everywhere would ignore that difference. The probe measured fit,
leaving verification with explicit text scaling for the correction.

## Result

RoB decided that equal panels at the same density should preserve the same
evidence across screens when it fits, respecting explicit text scaling.
The [panel guide](../../agents/panels.md#visual-review) records the rule.
Existing users see no change from this review.
