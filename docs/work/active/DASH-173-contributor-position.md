---

area: remote-panels
review: design
---

# DASH-173 — Let build detail blocks share a row with status when they fit

## Outcome

A viewer can read the build status and a related detail together on a
roomy panel and still reach the same evidence when space runs short.
Give native and widget presentations the same rules for sharing a row,
wrapping and yielding space. Existing boards keep their layout and controls.

The first example is [#136](https://github.com/robertfmurdock/ze-great-dashboard/issues/136).
A board author can keep collecting contributor names, hide the native button
and popover, and place one compact credit block beside status. When it fits,
there is no duplicate control or second widget section below.

## Trust boundary

Legibility over decoration. Dashboard keeps status, source, age, warnings
and accessible build evidence available even if the publisher disappears.
The widget owns its artwork and lookup. Show exchange failure even when it
can display reported names. Placement changes no collection or permissions.
Names still require contributors enabled and the exact transfer grant.

## Feature flow

Start with [DASH-160's findings](../archived/DASH-160-build-panel-blocks.md#result).
Today [PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) sends
the native action to `detailAction` and the request to `supplement`.
Try the existing component order and intrinsic sizing first. The panel
decides which groups can share a line. Each block adapts within its space.

1. Start stacked. Share a row only when status and detail both fit.
   Let native facts wrap. For a frame, check the usable rectangle after
   the external label, longest warning and Details control take their space.
2. When space shrinks, try the same block below status. Keep one instance
   and preserve focus across reflow. If even the stacked frame cannot fit,
   follow the [existing fallback rules](../../build-panel-widgets.md#what-fits).
   Keep plain evidence available, disclose unavailable service content and
   stop hidden work. Return focus to a stable host control on removal.
3. Keep presentation independent of data selection. Try hiding the native
   control alone, then placing the widget. Provide a host route to reported
   names, their self-reported origin and incomplete or unavailable states
   in both cases. Review that route and the smallest necessary
   [board options](../../../packages/shared/src/board-config.ts) with RoB.

## Evidence

- Compare the current board with the proposed layout at wall, laptop and
  narrow widths. Resize through the point where a warning fits but the
  frame clips. Check running activity, failed checks, test results, duration
  and age. Measure actual content bounds. Force the row to stay side by
  side to show the check detects lost evidence.
- Use a native detail and a widget in the same available space. Show which
  group wraps and why. With enlarged text, keyboard and a screen reader,
  reach the reported credits and warnings after resize and publisher failure.
  Keep Details and Security reachable. Check that reflow alone causes no
  duplicate lookup or frame.
- Reuse the [installed two-build fixture](../../../scripts/widget-install/contracts.spec.mjs).
  Share one roster, look up two different SHAs and fail one lookup.
  Verify that its frame received the displayed head's `headSha`, `author`
  and `coAuthors` and can show those credits beside the status.
  Check the single block's position and absence of the old button and
  popover. Restore the old placement to prove the position check catches it.
- From the working board disable contributors and require validation to
  refuse the names. Separately remove one transfer grant and verify no
  transfer or upstream service call for that panel.

## Delivery

`[none]` for layout findings. Proposed `[minor]` preview feature for
opt-in placement. Reject any new options with preview off.
With `ENABLE_PRERELEASE_FEATURES=true` verify the opt-in and unchanged
defaults. RoB reviews the contract and rendered evidence before graduation.

## Plan

1. Reproduce the duplicate presentation and compare native and widget
   blocks on the same board. Show RoB the baseline, the first size that
   loses evidence and the proposed fallback. Identify what the existing
   layout can express before proposing any new configuration.
2. Deliver the reviewed layout rules and contributor example together with
   regression checks and guidance. Keep one external block and existing
   grant semantics. Verify unchanged boards in both preview modes.
