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

Today the [request session](../../../packages/client/src/widget-session.ts#L163)
starts a page with its resource. Provide the current pause state before a
page or module starts motion, including changes during startup. Let authors
distinguish an unpaused host from one without support. Send later changes
over the live session without replacing the frame or restarting requests.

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

Agree how authors detect support and receive changes, then ship the session
behavior, working examples, compatibility checks and author guidance together.
