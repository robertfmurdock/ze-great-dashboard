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

[WidgetRequestPanel](../../../packages/client/src/WidgetRequestPanel.tsx)
shows the last response age and any failed request or stale exchange above the
publisher frame. Before the first response, failure replaces waiting.
[PanelFrame](../../../packages/client/src/PanelFrame.module.css) puts the
title beside this line in wide panels and above it in narrow ones.
Details opens a native popover with the host, exact resource and who interprets
the response on both public and signed-in boards.
[RemotePanel](../../../packages/client/src/RemotePanel.tsx) keeps the unverified
warning for display-only pages. Request pages and modules share the same framing.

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
of [request widget graduation](../active/DASH-24-graduate-request-widgets.md).

## Plan

Complete. No publisher or configuration migration.

## Execution log

Opened from RoB’s Current Pairs screenshot. A forced width in a two-panel
fixture let the neighboring panel cover the right edge. Isolating the page
and checking both lower corners exposed the actual visible area.

## Closeout review

- [Failed first request at 796 and 360 pixels](../../../e2e/widget-upgrades-pages.spec.ts#L402)
  uses a long host, UUID and HTTP 403. Prior code failed the majority check
  and clipped the bottom reading. The test checks full width, no host scroll,
  corner hit targets and the reading itself.
- [Public](../../../e2e/widget-upgrades-pages.spec.ts#L391) and
  [signed-in](../../../e2e/oidc-session.spec.ts#L460) keyboard scenarios
  open Details with Enter. Blocking the module still leaves host evidence available.
- Reviewed waiting, fresh, stale, rejected and blocked states with local fixtures.
  [Lost exchange and silent module](../../../e2e/widget-requests.spec.ts#L402)
  preserve response age. The old history reply remains visible beside a stale
  warning. The dashboard owns these warnings independently of publisher text.

## Result

At 194 CSS pixels high, visible page height grew from 62 to 143 pixels at
796 wide and from 44 to 124 at 360 wide. Both used the full content width.
These are controlled Chromium measurements. Publisher layout and unusually
long panel titles can still affect what fits.
