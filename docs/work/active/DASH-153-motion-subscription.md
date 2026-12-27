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

[useReducedMotion](../../../packages/client/src/motion-preference.ts)
reads matchMedia, mirrors changes into state and combines that value
with MotionPaused. Trial a boolean snapshot and change subscription.
Compare with the [existing clocks and diagnostic snapshots](../archived/DASH-147-react-inputs.md).
Briefly identify other external sources with a readable current value and
a change notification. Leave polling and event-only effects with their owners.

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

Map current external subscriptions, then compare the motion hook variants
under the same preference changes. Review moving and static fields in the
compiled client. This can proceed independently of the falling-shapes trial.

## Execution log

Opened after [compiler adoption](../archived/DASH-149-react-compiler.md)
to check whether the earlier snapshot approach helps other browser inputs.
