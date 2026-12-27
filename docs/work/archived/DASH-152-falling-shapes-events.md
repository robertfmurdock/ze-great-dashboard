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

[RunningField](../../../packages/client/src/RunningField.tsx#L72) supplies
progress, seed, duration and overdue state to the decorative field. Its
[resize observer](../../../packages/client/src/FallingShapesField.tsx#L39)
keeps the first direction and updates the grid. A new grid or change in
[motion preference](../../../packages/client/src/motion-preference.ts)
starts a [fresh simulation](../../../packages/client/src/FallingShapesField.tsx#L56).
The Effect Event reads the latest committed inputs once for a static field
or every 50 ms for a moving field. Only the moving branch owns an interval.
[Placement and pacing](../../../packages/client/src/falling-simulation.ts)
stay independent of React.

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

Complete. Keep the Effect Event local to this field.

## Execution log

Opened after [compiler adoption](DASH-149-react-compiler.md).
The existing synchronization is a simplification candidate, with no confirmed defect.

The adopted React Compiler preset run directly on this TSX reported an
unsupported destructured seed default on the original and an additional
`??=` skip in the trial. Moving the default to the input read and using
an explicit direction check yielded `CompileSuccess` for FallingShapesField.
Biome accepted the effect dependencies. Neither check proves callback freshness.

## Closeout review

### Test walkthrough

- [Admits another piece on the next tick](../../../packages/client/test/animation/FallingShapesField.test.tsx#L41)
  holds progress at 1% until one piece has settled and the next is due.
  Raising it to 40% halfway between ticks gave a settled piece and a new
  arrival 25 ms later on both implementations. Reading inputs only at timer
  creation left the settled piece alone.
- [Stops ticking on Pause](../../../packages/client/test/animation/FallingShapesField.test.tsx#L62)
  follows entry through a static field, fresh entry on resume and unmount.
  Omitting cleanup let an entering piece replace a paused piece. The timer
  count also returns to zero after teardown. [System reduction](../../../packages/client/test/animation/FallingShapesField.test.tsx#L114)
  starts with only settled pieces.
- [Packaged running fields](../../../e2e/running-animations.spec.ts#L181)
  checks horizontal framing. A temporary packaged comparison at 1440 × 900
  tracked the first piece from travel to settlement on wide and compact
  panels before and after. Both resumed moving after a resize in the trial.
  Pause left three settled pieces per panel at half progress. The wide label,
  compact glyph and timing stayed visible. Both status elements contained Running.

### Whole-change review

The observer owns direction. One effect owns the simulation, start time and
cleanup. This leaves one DOM ref and two effects in place of seven refs and
four effects. A resize now restarts the interval with the simulation.
Duration and overdue updates reach the next tick without rearming the timer.
That can shift a tick within its 50 ms window. No frame-perfect comparison
or speed improvement is claimed.

## Result

Keep the smaller implementation. Readings continue to change independently
of movement. No shared timer, status, configuration or authority changes.
