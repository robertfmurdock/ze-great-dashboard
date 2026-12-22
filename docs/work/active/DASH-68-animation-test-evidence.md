---

area: test-architecture
review: standard
---

# DASH-68 — Verify visible motion and framing without counting artwork

## Outcome

Maintainers can change decorative artwork while retaining evidence that moving fields stay
legible and reverse continuously.

## Trust boundary

Viewers must retain readable pipeline evidence. CSS declarations and DOM part counts alone
cannot demonstrate the motion seen by a viewer.

## Feature flow

The [field scenario](../../../e2e/running-animations.spec.ts#L138) inspects artwork and
geometry. The [continuity scenario](../../../e2e/running-animations.spec.ts#L404) samples two
independently mounted markers but waits on one iteration.

## Evidence

Observe each marker around its own reversal relative to its moving anchor. A frozen marker or
a restart on progress change must fail even with unchanged CSS names. Keep real panel
containment, reduced motion and readability evidence. Changing decorative part counts alone
should leave those results intact.

## Delivery

`[none]` Test changes only. Keep real frame synchronization when simulated time would conceal
the behavior.

## Plan

Review structural assertions against
[RunningField](../../../packages/client/test/animation/RunningField.test.tsx) and
flight-position tests. Remove inventories without a distinct observable failure. Arrange live
animations before exercise and verify sampled movement, bounds and continuity. Measure any
remaining iteration wait.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
