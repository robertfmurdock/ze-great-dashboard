---

area: client
review: design
---

# DASH-153 — Review external subscriptions starting with reduced motion

## Outcome

Decide where React's [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore)
would simplify how the dashboard follows external changes. Verify the
decision on the system motion preference.

## Trust boundary

A viewer who requests less motion must keep that protection across
dashboard updates. The viewer's browser supplies the system preference.
The board's Pause control can independently stop movement.

## Feature flow

[Snowman](../../../packages/client/src/SnowmanField.tsx) and
[falling shapes](../../../packages/client/src/FallingShapesField.tsx)
each call [useReducedMotion](../../../packages/client/src/motion-preference.ts).
Each mounted hook uses one media query for both the current boolean and
change notifications. It keeps listening while the [board](../../../packages/client/src/App.tsx)
is paused. Either Pause or the system preference keeps the field still.
Without matchMedia, Pause alone controls the result.

## Evidence

- Start with reduced motion enabled. Toggle the system preference with
  two mounted consumers. Pause locally, change the preference again and
  resume. Check that movement returns only when both controls allow it.
- Drop a change notification to prove the test catches stale state.
  Check listener cleanup across remount and final unmount, and preserve
  the existing fallback when matchMedia is unavailable.
- Reuse the [packaged reduced-motion check](../../../e2e/running-animations.spec.ts#L355)
  to verify visible behavior. Compare subscription lifetime and complexity
  before deciding whether to keep the change.

## Delivery

`[none]` for a behavior-preserving change or findings. Keep implementation
local to the preference hook. Record any other justified work separately.
Avoid a general store layer or a new dependency.

## Plan

Keep the local subscription. No other migrations warranted.

## Execution log

Opened after [compiler adoption](DASH-149-react-compiler.md)
to check whether the earlier snapshot approach helps other browser inputs.

Both variants passed the same hook scenarios. The original queried at
initialization and again in an effect, then copied matches into state.
The trial memoizes a query with its subscribe and snapshot functions.
It keeps one listener per mounted consumer and removes the second read
path and state setter. No performance or bug fix claim.

## Closeout review

### Test walkthrough

- [Two mounted fields](../../../packages/client/test/animation/motion-preference.test.tsx#L30)
  started with reduced motion enabled. Dropping just the change notification
  left both readings true when both should have switched to false.
- [Resuming](../../../packages/client/test/animation/motion-preference.test.tsx#L47)
  after a change in either direction checked that Pause held and that
  the latest system preference governed the resumed fields.
- [Unmount](../../../packages/client/test/animation/motion-preference.test.tsx#L79)
  left one listener after remount and zero after final removal. Registering
  a different callback from the one removed left two after remount.
  [Missing matchMedia](../../../packages/client/test/animation/motion-preference.test.tsx#L96)
  still allowed movement by default.
- [Resizing and reduced motion](../../../e2e/running-animations.spec.ts#L355)
  checks the Snowman field's live preference, visible canvas and readable
  elapsed time. The [Pause button](../../../e2e/running-animations.spec.ts#L117)
  separately covers a running CSS animation and its status.

### Whole-change review

Like [clocks and diagnostics](DASH-147-react-inputs.md),
the preference has a readable snapshot and notifications. Its primitive
value needs no snapshot cache. [Layout motion](../../../packages/client/src/PanelLayoutMotion.tsx)
uses the same browser input to cancel in-flight animations directly.
[Contributor fit](../../../packages/client/src/ContributorSlot.tsx)
has dimensions and resize notifications, but the measurement itself
changes row visibility. Keep those imperative operations local. Poll
responses and widget messages remain with their existing owners.

## Result

Kept the boolean snapshot with unchanged Pause and fallback behavior.
All 13 packaged [running animation scenarios](../../../e2e/running-animations.spec.ts)
passed against the integrated build. The hook tests cover remount and
resume independently of the browser layout checks.
