---

area: remote-panels
review: design
---

# DASH-55 — Give every full-panel widget a compact header

## Outcome

A viewer scanning a mixed board sees the widget’s answer first. A signal-fed
module and a display-only page get the same opportunity as a request widget
to use most of a shallow panel.

## Trust boundary

Dashboard owns the source link, signal status, observation time, update
warnings and unverified-data notice. A display-only page has no verified
reading. Keep “External display · Content unverified” visible outside it.
Never invent freshness for a page that merely loaded.

## Feature flow

[PanelFrame styles](../../../packages/client/src/PanelFrame.module.css) use a
two-column header from 38rem of panel content width. The title gets up to
45%. [WidgetShell](../../../packages/client/src/RemotePanel.tsx) supplies
wrapping signal evidence and a notice. The source link keeps its corner
and a minimum header height. [PublisherPagePanel and request sessions](../../../packages/client/src/WidgetRequestPanel.tsx)
supply the external display warning or request evidence. The direct iframe
spans both columns. Narrow panels stack. Contributor slots stay inside
their pipeline layout.

## Evidence

Compare packaged signal, display and request fixtures at 796 × 194 and
360 × 194. Measure visible height with ordinary titles and a bottom-edge
reading. Aim for a majority at full content width without host scrolling.
Check long labels, keyboard access to the source and notice, delayed updates
and rejected pipeline updates. A header tucked beneath the source link fails
even if the iframe grows. Record any size where warnings need more room.

## Delivery

`[patch]` for header layout within existing grants and preview modes.
Keep the current body insets for comparison unless [DASH-56](DASH-56-widget-body-edges.md)
has already changed them.

## Plan

Complete. Retained body insets and the existing request breakpoint.

## Execution log

Opened from the request-panel review. Measurements for other panel types are pending.

## Closeout review

The [signal](../../../e2e/remote-panel.spec.ts#L265) and
[display](../../../e2e/widget-upgrades-deployments.spec.ts#L196) cases failed the wide
row assertion before the change. Sharing the grid alone let the source
target extend five pixels into the frame. The signal case caught that
overlap. Reserving two em for linked headers clears it. The
[failed request](../../../e2e/widget-upgrades-pages.spec.ts#L402) shares the
[bottom reading, corner and scroll checks](../../../e2e/widget-space.ts).
The weather fixture occupies its own row below the failed pipeline so both
corners remain inside the browser.

## Result

Packaged Chromium, 194px tall, visible iframe heights rounded to CSS pixels.

| Panel              | 796px before → after | 360px before → after |
| ------------------ | -------------------- | -------------------- |
| Signal with source | 113 → 125            | 124 → 124            |
| External display   | 110 → 143            | 122 → 122            |
| Failed request     | 143 → 143            | 124 → 124            |

All ordinary cases used the full content width without host scrolling.
Temporary pipeline probes at 796 and 360 confirmed Tab from source to
notice and Enter to open it. A missed poll left 118 and 105 pixels.
Rejecting an older update left 118 and 84. With a long deployment title
and rejection, only 93 and 63 were visible and the narrow host scrolled.
Use taller panels for those combinations. Warnings stay readable.
