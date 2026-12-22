---

area: test-architecture
review: standard
---

# DASH-94 — Give snowman projection tests a known pose

## Outcome

Make the geometry examples readable without reconstructing how snow accumulated.
Keep simulation evidence where the path to that pose matters.

## Trust boundary

Building the scene with the same simulation can obscure the expected coordinates.
A synthetic pose alone cannot prove the hat was ever attached during assembly.

## Feature flow

[The hat projection](../../../packages/client/src/snowman.ts#L559) reads the hat
and pivot directly. [The toppling example](../../../packages/client/test/animation/snowman.test.ts#L377)
supplies both. [The hop](../../../packages/client/test/animation/snowman.test.ts#L564)
still runs the simulation and checks that the head lands and the hat attaches.

## Evidence

Start with a nonzero hat angle and asymmetric coordinates around a known pivot.
Work out the expected position and angle by hand. Dropping the original angle
or rotating the wrong way must fail. Retain real assembly, trajectory, attachment,
material and replay assertions including late mounting.

## Delivery

`[none]` Client Vitest only. No production changes, stored snapshots or shared
mutable simulation.

## Plan

Complete. Replaced only the redundant simulation and corrected the hop title.

## Execution log

The [review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
found 5.38s of summed snowman cases in CI, 0.50s in hat toppling alone.

Used a tilted hat instead of the upright hat produced by the simulation.
The previous input could not distinguish adding the original tilt from
discarding it.

## Result

The same 34 focused checks took 1.64s before and 1.50s after. The hat
case went from 116ms to below the reporter’s millisecond precision.
These are local samples.

## Closeout review

### Test walkthrough

Relative to (20, 30), the hat at (23, 22) starts three units right and
eight up. A quarter turn puts it eight right and three down, at (28, 33).
The tilt goes from 45° to 135°. Dropping the original tilt produced 90°.
Rotating the opposite way produced x = 12. Each fault failed verification.

### Whole-change review

The real assembly example still owns the journey to an upright hat.
Direct inputs isolate projection without a shared scene, cache or snapshots.
Retained simulation tests for material, motion, replay and late mounting.
