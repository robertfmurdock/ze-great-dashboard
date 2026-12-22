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
and toppling transform. [The toppling test](../../../packages/client/test/animation/snowman.test.ts#L377)
first simulates a launch, hop and landing. [The hop case](../../../packages/client/test/animation/snowman.test.ts#L576)
already exercises that journey and checks the attached hat.

## Evidence

Start with a nonzero hat angle and asymmetric coordinates around a known pivot.
Work out the expected position and angle by hand. Dropping the original angle
or rotating the wrong way must fail. Retain real assembly, trajectory, attachment,
material and replay assertions including late mounting.

## Delivery

`[none]` Client Vitest only. No production changes, stored snapshots or shared
mutable simulation.

## Plan

Start at the duplicated hop. Correct the hop title to match its evidence.
Use direct poses only for similarly independent projections if found. Compare
focused cost with equivalent inputs and identify the faults each retained
simulation still catches.

## Execution log

The [review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
found 5.38s of summed snowman cases in CI, 0.50s in hat toppling alone.
