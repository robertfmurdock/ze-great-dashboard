---

area: client
review: design
---

# DASH-151 — Keep the board readable when a React view throws

## Outcome

When one panel fails to render, viewers can identify the unavailable
panel and continue following live readings elsewhere on the board.

## Trust boundary

A rendering exception says nothing about upstream health. Never present
a failed view as healthy or expose exception text, stacks or credentials.
Preserve authentication, security notices and permission withdrawal.

## Feature flow

[Startup](../../../packages/client/src/main.tsx) still catches synchronous
configuration failures. [App](../../../packages/client/src/App.tsx) keeps
deployment blocking and OIDC outside recovery. Dashboard owns Pause above a
[ViewBoundary](../../../packages/client/src/ViewBoundary.tsx) keyed by board
name. If the shell fails, viewers still see any unauthenticated warning.
Retry remounts the board and reacquires its configuration.

Inside the grid, each panel ID has its own boundary. Polling stays above it.
[PanelFrame](../../../packages/client/src/PanelFrame.tsx) preserves the label
and placement without a reading or source link. Retry renders the current
[PanelRenderer](../../../packages/client/src/panel-registry.tsx) children,
including the latest permission decision. Diagnostics has its own fallback
in the footer. Caught errors never enter boundary state or the diagnostic
store. Startup suppresses React's default logging of caught exceptions.

## Evidence

- Start with two healthy panels. Make one renderer throw on an update.
  Reproduce the loss on current code, then show a named failure in its
  slot while the other panel advances on the next poll.
- Throw from Diagnostics and separately from the board shell. Verify
  the surviving readings or board-level message respectively. Include
  a private sentinel in the thrown error and check the fallback omits it.
- Demonstrate recovery on corrected input or explicit retry. A persistent
  fault must stay visible without a retry loop. Check that switching boards
  clears the old failure and cannot restore withdrawn content.

## Delivery

`[patch]` for visible failure handling. Keep fault injection in tests.
No changes to proxy authority or upstream status semantics.

## Plan

Closed with explicit retry. Only changing boards resets all failures automatically.

## Execution log

Opened during the [React adoption](../archived/DASH-149-react-compiler.md)
review. The failure scope on a running board still needs reproduction.

Before adding boundaries, all three injected render faults escaped to the
root, including an update after two healthy readings. The first board
retry implementation also lost Pause. Its pressed state changed to false
until we moved that state above the remount.

## Closeout review

### Test walkthrough

- [Two live panels](../../../packages/client/test/render-failures.test.tsx#L66)
  start at v1 and v2. Rendering v3 throws. The next poll displays v4
  alongside a named failure without another render attempt or private text.
  [Retry](../../../packages/client/test/render-failures.test.tsx#L88) displays
  corrected v5. [Switching boards](../../../packages/client/test/render-failures.test.tsx#L102)
  reuses IDs without carrying readings or failures across boards.
- [Diagnostics and shell failures](../../../packages/client/test/render-failures.test.tsx#L119)
  distinguish the remaining live reading from a board-level message, retain
  the security warning and exclude the thrown sentinel.
  [Retry after Pause](../../../packages/client/test/render-failures.test.tsx#L148)
  checks the viewer's choice survives a board change and shell failure.
- [Grant withdrawal](../../../e2e/widget-upgrades-deployments.spec.ts#L12)
  exercises the real frame independently. The retry test distinguishes
  current from captured props. It does not simulate a publisher deployment.

### Whole-change review

A temporary packaged browser scenario compared two healthy HTTP tiles with
a throwing fact label at 800×600 and 1920×1080. The same two-row slots
showed Build, a warning glyph, failure text and a fully visible Retry
button beside unchanged Deploy. No motion or color was required.
Keeping Pause above recovery was the only state exception needed.
Event handlers, asynchronous failures and protocol errors retain their
existing owners. A failing fallback escalates to its enclosing boundary.

## Result

A failed view stays visibly unavailable until retry or board replacement.
No change to upstream status, proxy permissions or widget grants.
