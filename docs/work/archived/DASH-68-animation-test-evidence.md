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

The [shared marker](../../../packages/client/src/PhasedProgressMarker.tsx) positions the
anchor by live progress. Its [CSS](../../../packages/client/src/PhasedProgressMarker.module.css)
animates the body independently. The browser can measure both movements in the same frame.

## Evidence

Observe each marker around its own reversal relative to its moving anchor. A frozen marker or
a restart on progress change must fail even with unchanged CSS names. Keep real panel
containment, reduced motion and readability evidence. Changing decorative part counts alone
should leave those results intact.

## Delivery

`[none]` Test changes only. Keep real frame synchronization when simulated time would conceal
the behavior.

## Plan

Complete. Keep movement and framing checks in Chromium and camera math in Vitest.

## Result

The browser checks each marker against its own moving anchor. Weather and aircraft
artwork can change without maintaining inventories of layers, clouds or aircraft parts.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

## Closeout review

### Test walkthrough

- [Renders panel-scale running fields behind readable content](../../../e2e/running-animations.spec.ts#L138)
  checks the status fits, compact weather retains haze without extra motion and the
  plane remains centered above the runway with visible ground movement. The
  [resize and reduced motion case](../../../e2e/running-animations.spec.ts#L333)
  still checks that marker and flight motion stop while elapsed time stays visible.
- [Signal and bloom markers reverse without restarting as progress advances](../../../e2e/running-animations.spec.ts#L403)
  starts from live animations and follows a phased lane in each treatment. Each
  marker must travel more than one pixel into and out of its turn while the anchor
  advances, staying within the field with the same animation and start time. The
  frame loop ends one fifth of an iteration past that marker's predicted turn.
  Overriding the signal transform gave zero incoming travel. Resetting its animation
  time on progress updates failed the start-time assertion. Both faults were removed.

### Whole-change review

[RunningField](../../../packages/client/test/animation/RunningField.test.tsx) covers
inertness and overdue state. [Flight positions](../../../packages/client/test/animation/flight-path.test.ts)
cover camera math. Neither proves actual framing or direction of travel in Chromium.
The two browser scenarios passed three times each with two workers. Marker cases
took 1.9–2.1s each, including startup and sampling. The earlier 4.3s gate observation
had different concurrency, so the difference cannot establish a gate speedup.
