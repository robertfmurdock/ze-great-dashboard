---

area: remote-panels
review: design
---

# DASH-59 — Keep the widget viewport stable as host status changes

## Outcome

A viewer can continue reading or operating a widget while a response ages
or a refresh fails. A change in host wording should avoid making a chart
reflow or moving a focused control when the panel itself has stayed put.

## Trust boundary

Dashboard owns the available rectangle and its warnings. Publishers decide
how to respond to a resize. Preserve complete warnings and accessible
controls even when a narrow panel genuinely needs an extra line.

## Feature flow

[TimeAge](../../../packages/client/src/TimeAge.tsx) changes the age text.
[RequestSession](../../../packages/client/src/WidgetRequestPanel.tsx) and
[WidgetShell](../../../packages/client/src/RemotePanel.tsx) add warnings to
wrapping evidence above a flexible iframe. Measure how this affects the
same live frame. Prefer a stable header within each available width without
reserving the worst-case warning height on every healthy panel.

## Evidence

Use a responsive fixture with a focused control. Hold the slot at 796 × 194,
then repeat at 360 × 194 and near a measured wrap threshold. Drive waiting,
fresh, minute rollover, failed refresh, stale and recovery with a clock and
controlled replies. Compare the frame’s position and dimensions throughout,
including transient changes, and check focus and session continuity.
Where each state fits one row, expect no movement. Verify a real panel resize
still reaches the widget. Check narrow exceptions visually and retain
[DASH-54’s](../archived/DASH-54-widget-panel-space.md) majority-height case.

## Delivery

`[patch]` for demonstrated layout shifts. No lifecycle or protocol change.
The [status hierarchy](../archived/DASH-57-widget-status-emphasis.md) now wraps combined
warnings at both review widths. Include that transition.

## Plan

1. Find the first transition that moves a live frame unnecessarily. If
   reproduced, ship a focused layout fix with a browser regression and
   before/after review. Otherwise record the measured limits and close
   with evidence only (`[none]`).

## Execution log

The static viewport checks cover individual states. They do not establish
whether a running widget moves between them.
