---

area: remote-panels
review: design
---

# DASH-56 — Let widget content reach the panel edges

## Outcome

Give publishers the full usable width beneath the header. A solid-background
widget should look like part of the panel, and an already padded widget
should avoid a second inset around its content.

## Trust boundary

Keep the host header, focus indicators, warning outline and source action
outside publisher control. The publisher owns spacing inside the frame.
Dashboard cannot infer safe margins by inspecting cross-origin content.

## Feature flow

[PanelFrame](../../../packages/client/src/PanelFrame.module.css) pads the
whole panel. [The iframe](../../../packages/client/src/RemotePanel.module.css)
adds its own margin and rounded corners. Compare the current treatment with
a padded header and a body reaching the inner side and bottom borders.
Check request modules and pages, signal-fed modules and external displays.
Leave the embedded contributor row and ordinary signal panels alone.

## Evidence

Review the same 796 × 194 and 360 × 194 slots with opaque, transparent and
already padded fixtures. Compare frame bounds to the inner border and hit-test
controls near both lower corners. Tab through first and last controls and
check their focus rings. Check the failure outline and header against a
bright page. A larger rectangle that clips controls fails. If outer rounding
clips them, measure the smallest safe inset and document that tradeoff.

## Delivery

`[patch]` for host spacing. No publisher CSS changes or new board setting.
Keep header composition independent of [DASH-55](../archived/DASH-55-compact-widget-headers.md).

## Plan

1. Capture paired renders with identical headers. Ship the spacing change
   with an edge-control regression if it gains space safely. If it cannot,
   retain the current inset and record the failing example for design review.

## Execution log

The host applies both treatments today. The benefit for transparent and
unpadded widgets still needs visual review.
