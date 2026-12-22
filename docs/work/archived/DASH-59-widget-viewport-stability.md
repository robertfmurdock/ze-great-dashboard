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
wrapping evidence above a flexible iframe. The [request row](../../../packages/client/src/RemotePanel.module.css#L8)
centers one line of evidence and reserves space for the bordered pending
badge. It grows when needed. Short side-by-side panels still use their own
grid.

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

`[patch]` for request widget layout. No lifecycle or protocol change.

## Plan

Complete. Allow wrapping where a single row cannot hold all warnings.

## Execution log

The [live comparison](../../logs/remote-panels.md#2026-12-22--request-status-and-the-live-page)
found movement on first success even without wrapping. Visual review
caught an overlap in the first fix.

## Closeout review

### Test walkthrough

- [The first response keeps the 796px or 360px page in place](../../../e2e/widget-upgrades-pages.spec.ts#L417)
  measures the waiting page, requests history once and checks both the reply
  and unchanged frame bounds. Both rows failed on prior CSS, covering
  the grid and the stacked header.
- [Combined warnings leave the wrapped Details button above the page](../../../e2e/widget-upgrades-pages.spec.ts#L394)
  ages a failed refresh past the stale threshold. Both warnings must be
  visible and the button must end before the page starts. Allowing the row
  to shrink failed that comparison. Existing failed-first-request checks
  still protect majority height.

### Whole-change review

One CSS rule covers request pages and modules. The temporary comparison
covered focus, resize and intermediate states. Keep the lasting tests
on the two demonstrated faults. Viewport intersection alone misses
overlap, so use edge or hit checks where a sibling can cover a control.

## Result

The history page stays put across one-line status changes. Complete
warnings and Details take priority when they require another line.
