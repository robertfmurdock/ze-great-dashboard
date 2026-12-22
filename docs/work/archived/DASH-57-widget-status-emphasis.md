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
receive source and startup evidence. They share a failure treatment in
[widget styles](../../../packages/client/src/RemotePanel.module.css) beside [TimeAge](../../../packages/client/src/TimeAge.tsx). WidgetAlert uses the vacant
body for a readable startup failure and a useful next step when one exists.
A failed refresh leaves the working frame in place.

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
[Viewport stability](../active/DASH-59-widget-viewport-stability.md) is independently
measurable. Never hide a warning to keep a frame still.

## Plan

Complete. See [viewport stability](../active/DASH-59-widget-viewport-stability.md)
for header movement.

## Execution log

On the original mixed board “All clear” drew the eye above the plain
failure text. The blocked page looked much like a display disclosure.
Filled labels distinguish failed and stale readings from outlined waiting
states. Larger centered alerts use the vacant body for startup failures.
The first narrow alert was smaller than the header. Increased its size
and scoped the age contrast change to observed times to preserve update
health colors.

## Closeout review

The [failed first request](../../../e2e/widget-upgrades-pages.spec.ts#L402)
checks the named status contains only the failure and the page remains
usable. Both widths failed on the old unnamed region. The
[lost exchange and silence cases](../../../e2e/widget-requests.spec.ts#L402)
exercise retained age and the existing two-minute threshold.
[Recovery](../../../e2e/widget-upgrades-pages.spec.ts#L111) keeps the same page.

A temporary packaged Chromium comparison at 1920 × 1080 with motion
paused and grayscale applied used the two panel sizes and all states
above. A button reading “All clear” kept sending controlled requests
without changing its text. After success, rejection and a 130-second
clock advance, both warnings and the age remained visible. The accessible
status included “Response 2m ago” even with the short visual age.
Success cleared both warnings. A blocked page pointed to Warnings,
a failed signal retained its frame and the external display remained
explicitly unverified.

## Result

The host emphasizes its own evidence without judging reply contents.
Combined warnings still wrap. The visual comparison covers the browser
rendering, with no physical viewing-distance study.
