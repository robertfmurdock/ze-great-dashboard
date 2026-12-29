---

area: remote-panels
review: design
---

# DASH-173 — Show a build widget in place of the contributors button

## Outcome

A board author can show one compact credit block beside the build status
without a second widget below it or a native button and popover.
[#136](https://github.com/robertfmurdock/ze-great-dashboard/issues/136)
needs the reported names when a lookup by commit SHA finds nobody.
Existing boards keep their layout and contributor controls.

## Trust boundary

Preserve evidence over assertion. Dashboard owns the build status and
reported credits. The module owns its lookup and fallback. Keep service
failures visible even when the module can display names. Hiding the control
must neither disable collection nor authorize a transfer. Names still
require contributors enabled and the administrator's exact transfer grant.

## Feature flow

Today [PipelinePanel](../../../packages/client/src/PipelinePanel.tsx)
puts the native control in `detailAction` and the request in `supplement`.
Compare that baseline with a board that hides the native control alone,
then one that also selects its position for the existing detail widget.
Mount the widget once. Retain keyboard access to Details and Security.
Agree with RoB on the [board options](../../../packages/shared/src/board-config.ts)
and what to show when the widget cannot start.

## Evidence

- Reuse the [installed two-build fixture](../../../scripts/widget-install/contracts.spec.mjs).
  Share one roster, look up two different SHAs and fail one lookup.
  Verify that its frame received the displayed head's `headSha`, `author`
  and `coAuthors` and can show those credits beside the status.
- Compare unchanged and opted-in boards at laptop and wall sizes with
  running animation, checks, test results, duration and age. Check the
  block's position, a single frame and absence of the native popover.
  Restore the old placement to prove the position check catches it.
- From the working board disable contributors and require validation to
  refuse the names. Separately remove one transfer grant and verify no
  transfer or upstream service call for that panel.

## Delivery

Proposed `[minor]` preview feature. Reject new options with preview off.
With `ENABLE_PRERELEASE_FEATURES=true` verify the opt-in and unchanged
defaults. RoB reviews the contract and rendered evidence before graduation.

## Plan

1. Reproduce the duplicate presentation with a fixture module. Review the
   baseline, proposed placement and failure state with RoB.
2. Deliver the approved options, rendering, examples and regression checks
   together. Keep existing transfer and shared read permissions intact.
