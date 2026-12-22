---

area: remote-panels
review: design
---

# DASH-54 — Give the widget most of its panel

## Outcome

The board author allocates a rectangle to a widget. The widget should own
that space. A teammate walking past should see the widget’s answer first
and be able to tell at a glance when the dashboard couldn’t get fresh data.
Judge success by the usable viewport the publisher receives, even when a
request fails. Shrinking the host’s type or hiding overflow won’t achieve that.

## Trust boundary

The dashboard can verify request failure and response age. Only the widget
interprets the reply. A loaded page proves neither a successful request nor
a valid reading. Keep failures and staleness legible outside publisher control,
in words as well as symbols. Keep the source and exact resource inspectable
even on boards without Security details.

## Feature flow

Today [WidgetRequestPanel](../../../packages/client/src/WidgetRequestPanel.tsx)
stacks source, resource, exchange state and interpretation above the frame.
[RemotePanel](../../../packages/client/src/RemotePanel.tsx) adds “Page ready”.
In the Current Pairs screenshot those lines leave only a thin white strip
for “Pairs unavailable” and the panel scrolls.

Give request pages and modules the full remaining width and height after
a compact title and freshness line. Replace routine status with a clear
warning when needed. Drop “Page ready” and avoid pairing “Request failed”
with “No response yet”. Put source details, the full UUID and the explanation
of who interprets the reply in Security details or an accessible disclosure
where that view is unavailable.

## Evidence

Reproduce the screenshot’s roughly 796 × 194 CSS pixel slot with a fixture
page, long hostname, UUID and failed first request. Measure the visible,
unobscured frame against the panel before and after. Today the frame gets
less than half the height. Require a majority of the height at full content
width without scrolling the host, including on failure. Verify a fixture
reading near the bottom edge is visible so a clipped frame cannot pass.

Review the same slot and a narrower one with a module and a page. Exercise
waiting, fresh, stale, failure after success and blocked startup. Check that
warnings survive a reassuring widget reading, keyboard users can inspect
details on authenticated and public boards, and a long ID costs no space
when details are closed. Use controlled replies. No publisher change is needed.

## Delivery

`[patch]` for request widget presentation. Preserve grants, incubation and
the separate unverified-content warning on display-only pages. Independent
of [request widget graduation](DASH-24-graduate-request-widgets.md).

## Plan

1. Capture the failing browser baseline, then ship compact host framing,
   inspectable details and the viewport regression together. Review the
   rendered states side by side at unchanged panel sizes.

## Execution log

Opened from RoB’s Current Pairs screenshot. Browser measurements are pending.
