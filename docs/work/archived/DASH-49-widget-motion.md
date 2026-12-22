---

area: remote-panels
review: design
---

# DASH-49 — Let request widgets follow Pause motion

## Outcome

A viewer can stop motion across the board with one control. An author can
omit a duplicate button when Dashboard supplies that control and keep a
fallback on older hosts. See [#125](https://github.com/robertfmurdock/ze-great-dashboard/issues/125).

## Trust boundary

Legibility depends on the widget cooperating. Dashboard can signal pause
but cannot guarantee a publisher stops animating. The widget must still
honor live system reduced motion and show fresh evidence while paused.
Keep display-only pages channel-free and preserve all existing session checks.

## Feature flow

[WidgetFrame](../../../packages/client/src/RemotePanel.tsx) forwards the
board's pause state to the [session](../../../packages/client/src/widget-session.ts)
without remounting. Only requests receive the initial boolean. The
[loader](../../../packages/server/src/widget-bootstrap.ts) subscribes before
import and reports the latest state synchronously to the module. The
[page](../../../examples/widgets/motion.html) subscribes directly. Both use
the same port as requests, with a replay at subscription. The
[example](../../../examples/widgets/motion.mjs) combines the signal with
live reduced motion and leaves reading updates independent.

## Evidence

- In packaged Chromium show the current gap with an animated fixture.
  Start paused and check for movement from the first frame. Start running,
  pause during a pending request, render the reply while still, then resume
  from the same position in the same frame. Check both request modes.
- Toggle system reduced motion while open. Releasing either constraint
  alone must leave motion stopped while the other applies.
- Exercise an old widget on the new host and the new widget with an old
  handshake. Verify replies still arrive and the fallback control appears
  only when needed. Review readable states at compact and wall sizes.

## Delivery

`[minor]` in request preview. With preview off reject request panels and
start no frame. With `ENABLE_PRERELEASE_FEATURES=true` demonstrate the
scenarios above. RoB reviews the author contract before graduation.

## Plan

Complete in preview. Retain owner review for graduation.

## Closeout review

### Test walkthrough

In [packaged Chromium](../../../e2e/widget-motion.spec.ts#L84), both
“pause during verification” rows moved on prior code. They check zero
steps, including the first, and no duplicate button. “Pause preserves a
pending reading” failed to stop on prior code. It now checks the count,
both release orders, the next position on the original marker and one
request. The download case isolates changes before render. The resource-only
host checks local control and a reply with the older handshake. Existing
[history pages](../../../e2e/widget-upgrades-pages.spec.ts#L139) and
[request modules](../../../e2e/widget-requests.spec.ts#L431) exercise
older widgets. The disabled-client scenario complements the
[schema refusal](../../../packages/shared/test/config/widget.test.ts#L222).

### Whole-change review

The fixtures substitute approved bindings and replies to test the viewer
experience. They cannot prove publisher cooperation or server authorization.
At 390×844 and 1920×1080 both modes showed the count separately from
the decorative marker with the board control visible. No new grant,
origin, readiness signal or display-only channel is involved.

## Result

[Author guidance](../../widget-author.md#follow-pause-motion) describes the
preview contract and fallback. Older widgets still own their motion.
See the [compatibility decision](../../logs/remote-panels.md#2026-12-22--dash-49-request-motion).
