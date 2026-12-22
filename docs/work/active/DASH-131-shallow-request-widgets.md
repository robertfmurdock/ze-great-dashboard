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

Compare that stack with title and status on the left, a full-height frame
in the middle and Details on the right. Choose using the panel’s measured
width and height. Find where the extra height stops justifying the lost
width. Keep the stack where it fits better. Reflow the same elements
without changing density, board configuration or session ownership.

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

1. Reproduce the clipped labels in the existing page suite, compare the two
   arrangements at the measured sizes and ship the smallest layout change
   that passes the visibility and continuity checks.
