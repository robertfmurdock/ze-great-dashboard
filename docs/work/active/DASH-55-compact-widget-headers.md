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

[PanelFrame styles](../../../packages/client/src/PanelFrame.module.css) put
title and evidence side by side only for wide request panels after
[DASH-54](../archived/DASH-54-widget-panel-space.md).
Trace [WidgetShell](../../../packages/client/src/RemotePanel.tsx) and
[PublisherPagePanel](../../../packages/client/src/WidgetRequestPanel.tsx)
through the same frame. Let their headers share a row where they fit and
wrap intentionally where they don’t. Keep the contributor slot inside its
pipeline layout.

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

1. Capture the baseline and identify which rows cost space. Ship the shared
   layout with the failing browser case and review the mixed board at both sizes.

## Execution log

Opened from the request-panel review. Measurements for other panel types are pending.
