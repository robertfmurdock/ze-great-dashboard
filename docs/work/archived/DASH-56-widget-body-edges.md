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

[PanelFrame](../../../packages/client/src/PanelFrame.module.css) keeps its
density inset for the header and container queries. When a widget panel
has a direct [remote frame](../../../packages/client/src/RemotePanel.tsx)
in its content, the scroll area expands into the side and bottom padding.
The iframe stretches across the side padding. Square lower corners keep
the entire publisher viewport reachable. The nested contributor row and
ordinary signal panels retain their existing layout.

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

Complete. Shipped the host spacing change and strengthened the existing
browser checks.

## Execution log

The original ten-pixel corner probes missed clipping. The first wide
request module probe also expanded the second panel beyond the viewport.
Repeated with the same module on the single-panel names board.

## Closeout review

The [signal header](../../../e2e/remote-panel.spec.ts#L265),
[failed first request](../../../e2e/widget-upgrades-pages.spec.ts#L402) and
[display header](../../../e2e/widget-upgrades-deployments.spec.ts#L196) scenarios
size real packaged panels and place a reading near the bottom.
[Shared assertions](../../../e2e/widget-space.ts#L13) compare the frame
with the inner border and hit-test the last half pixel at each lower
corner. The baseline failed width and missed both corners. Checking
scroll and reading visibility guards against gaining width at the
expense of height. Signal source clearance remains independently checked.

Paired Chromium renders showed the padded weather background meeting the
border, the bright module below the same header and the failed page with
its warning border intact. Temporary probes also exercised request modules,
transparent bodies, Tab to both corner controls and clicks at both ends.
Three-pixel rings placed inside the viewport remained whole. Unpadded
content can now touch the border. Publishers own any breathing room and
must keep focus rings inside their own viewport.

## Result

At 194px tall, usable widths grew from 774 to 794 and 338 to 358 CSS
pixels (rounded). Wide signal height grew from 125 to 135, request and
display from 143 to 153. Narrow signal and request grew from 124 to 137,
display from 122 to 136. None required host scrolling. No grant, board
setting or publisher code changed.
