---

area: remote-panels
review: design
---

# DASH-57 — Make widget failures easier to spot from across the room

## Outcome

A teammate can pick out the unreliable reading on a busy wall display.
Keep routine age readable but quiet. Make waiting, failed, stale and blocked
states recognizable in words and symbols even beside a reassuring widget.

## Trust boundary

Dashboard can report a failed exchange, the last response time or a problem
with its own signal. The publisher interprets a request result. A fresh
response can contain an application error. Keep display-only content
explicitly unverified and preserve the existing warning and diagnostic paths.

## Feature flow

[RequestSession](../../../packages/client/src/WidgetRequestPanel.tsx) tracks
failure and age. [WidgetShell and WidgetFrame](../../../packages/client/src/RemotePanel.tsx)
receive source and startup evidence. Review their visual emphasis together
with [TimeAge](../../../packages/client/src/TimeAge.tsx). Use the vacant
body for a readable startup failure and a useful next step when one exists.
Keep a working frame visible after a failed refresh.

## Evidence

Use controlled replies and a clock. Compare loading, waiting, fresh,
first failure, failure after success, stale plus failed, and recovery at
796 × 194 and 360 × 194. Keep “All clear” in the fixture through failure.
Verify the warning and last successful age remain visible, recovery clears
obsolete warnings and a first failure shows no invented age. Compare a
blocked page with a failed signal and a display-only page. Review at wall
scale in grayscale with motion paused and inspect accessible names.

## Delivery

`[patch]` for presentation using existing evidence and thresholds.
[Viewport stability](DASH-59-widget-viewport-stability.md) is independently
measurable. Never hide a warning to keep a frame still.

## Plan

1. Capture the mixed board, identify the least distinguishable states and
   ship the revised hierarchy with controlled state and visual comparisons.

## Execution log

DASH-54 removed contradictory status text. The relative prominence of
warnings across widget types remains unreviewed.
