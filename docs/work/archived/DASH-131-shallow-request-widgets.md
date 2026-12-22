---

area: remote-panels
review: design
---

# DASH-131 — Keep request widget readings visible on short panels

## Outcome

At 1366 × 768 a viewer can read all six names in three groups on a compact
5 × 2 request panel without scrolling. Resizing the board keeps the
reading and session alive.
[#127](https://github.com/robertfmurdock/ze-great-dashboard/issues/127)
reports that widening the panel to twelve columns still clipped the frame.

## Trust boundary

Legibility includes knowing when a reading is stale. Dashboard owns the
visible frame, title, request status and Details control. The publisher
owns how names fit inside the frame. Keep warnings readable without color
or motion. Never cover the reading or reach into publisher content to size it.

## Feature flow

[PanelFrame](../../../packages/client/src/PanelFrame.tsx) marks two rows
as shallow even on a tall display. The [widget styles](../../../packages/client/src/PanelFrame.module.css)
change the header at 38rem but still put the frame below it.

The [request layout](../../../packages/client/src/RemotePanel.module.css#L80)
uses the measured content box when an iframe is present. At least 30rem
wide and at most 8rem tall, the panel places title and status on the
left, the same frame in the middle and Details on the right. The
[roster](../../../e2e/roster.html) owns its three groups and refresh.
The host never reads their dimensions.

## Evidence

- Use the packaged request page with a controlled reply and six synthetic
  names. Place it at x=0, y=10 on a representative twelve-row board. Record
  actual bounds before editing CSS. The report saw a 547 × 81 panel with
  only 28 px of an 83 px frame visible. If geometry differs, account for
  the board allocation before drawing conclusions.
- On a fresh laptop load, compare every label against the frame viewport
  and its translated bounds against the visible panel and clipping ancestors.
  Show the existing host hides labels that fit inside the frame. The
  [existing check](../../../e2e/widget-space.ts) forces 194 px of height
  and moves a reading to the bottom. It misses this board allocation.
- Resize from 1720 × 1440 to 1366 × 768 and back with a refresh pending.
  Verify the same frame and one handshake, retained names and delivery of
  the pending reply. Review both sides of the switch and the desktop layout.
  Give equally wide panels different heights to catch a width-only rule.
- Review loading, stale and failed replies at the short size. Open Details
  by keyboard and check focus. At narrow mobile width allow scrolling
  when needed and reach every group. Check a module too if shared styles change.

## Delivery

`[patch]` for the host layout and regression together. Keep existing preview
gates. [DASH-59](DASH-59-widget-viewport-stability.md) covers status changes
at fixed size. Neither that work nor a general layout policy blocks this fix.

## Plan

Complete. Keep fixed-size status transitions on DASH-59.

## Execution log

[The first clipped label](../../logs/remote-panels.md#2026-12-22--clipped-names-on-a-two-row-board)
exposed a gap between the isolated check and the real board. Kept both
because the full-width and flush-bottom contract still matters in taller slots.

## Closeout review

### Test walkthrough

- [All three groups fit without scrolling on a laptop](../../../e2e/widget-upgrades-pages.spec.ts#L521)
  loads the packaged board with a controlled JSON reply. Full intersection
  for each name tests both publisher and ancestor clipping. The first
  label failed on prior CSS, even with shorter names.
- [A pending refresh stays connected through a round trip to laptop size](../../../e2e/widget-upgrades-pages.spec.ts#L532)
  starts with a held request. At equal viewport width the taller board gives
  the frame more width. At laptop height the six names remain. Restoring
  desktop size returns the original width and delivers the new name to
  the original frame. Reloading detached that frame and dropping only the
  second reply failed the new-name assertion in a separate control.

### Whole-change review

A packaged Chromium review found 270 × 84px available on the laptop.
At 1366 × 1030 the side layout gave 300 × 127px. At 1366 × 1090 the
stack already gave 545 × 94px, enough for both rows. At 1720 × 1440 the
frame was 692 × 159px. This keeps the wide stacked header useful while
giving very short panels more height. A separate probe saw one greeting
across the loading resize. The original pending reply provides stronger
evidence of continuity than a greeting count alone.

Loading, failed and combined failed/stale states kept readable status and
Details. Enter opened Details and Escape returned focus. A 547 × 86 module
kept its button visible. A 360 × 900 phone showed all groups in the stack.

## Result

Preview request pages and modules share the change. At 494 × 87 the
side layout fit the short names. At 486 × 87 the stack still requires
scrolling. Wider publisher content can also require scrolling inside the
frame. No changes to grants, request protocol or board input.
