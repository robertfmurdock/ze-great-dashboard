---

area: pipeline-motion
review: design
---

# DASH-152 — Trial useEffectEvent for falling shapes

## Outcome

Determine whether React's [useEffectEvent](https://react.dev/reference/react/useEffectEvent)
simplifies animation updates while preserving continuous movement and Pause.

## Trust boundary

A stale timer can animate the wrong progress. Restarting the simulation
on every reading can hide progress too. Status must remain legible when
motion is paused or reduced.

## Feature flow

[FallingShapesField](../../../packages/client/src/FallingShapesField.tsx)
copies progress and seed into refs for later callbacks. Trace the timer,
geometry resets and static field separately. Trial an Effect Event for
reading current inputs on a tick. Keep true lifecycle dependencies explicit
and distinguish simulation state from copies of props.

## Evidence

- Advance a controlled timer across a prop update between ticks. Show
  the next step uses the new input and retains the running simulation.
  Freeze the callback on initial values to prove the example detects it.
- Check resize, Pause, resume, reduced motion and unmount. Verify the
  static field and readable status, with no continued ticking after teardown.
  Reuse [packaged motion scenarios](../../../e2e/running-animations.spec.ts)
  for visible movement and framing in the compiled build.
- Compare the remaining refs, effects and reset rules with the original.
  Record any compiler or lint limitations and whether ownership got clearer.

## Delivery

`[none]` for equivalent behavior or a documented decision to keep the
original. Limit the trial to this animation. Avoid a shared timer abstraction.

## Plan

Characterize the current transitions, trial the event and compare rendered
wide and compact fields. Keep the simpler verified implementation.

## Execution log

Opened after [compiler adoption](../archived/DASH-149-react-compiler.md).
The existing synchronization is a simplification candidate, with no confirmed defect.
