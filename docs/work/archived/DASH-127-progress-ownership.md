---

area: test-architecture
review: design
---

# DASH-127 — Keep animation ticks inside the running treatment

## Outcome

Keep status and check reports independent of progress updates.

## Trust boundary

Follow [evidence over assertion](../../implementation-status.md#product-principles).
Keep the reading authoritative and respect [motion preferences](../../motion-design.md).

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) and the [demo](../../../packages/client/src/PipelineAnimationDemoPanel.tsx) pass start and estimate to [RunningTreatment](../../../packages/client/src/RunningTreatment.tsx). Its field owns visual ticks, its readout owns elapsed seconds and its inline variant combines both. [Timing](../../../packages/client/src/running-timing.ts) uses wall time for all three.

## Evidence

Observe real check rendering and changing progress together. Preserve layout, readout, demo, reduced motion and marker continuity.

## Delivery

`[patch]` Client rendering only. Keep quiet timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Move time updates below the check report, preserve the demo field key and compare browser work with the original fixture.

## Execution log

See [the clock investigation](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard).

## Closeout review

### Test walkthrough

The [Bloom and Signal Field rows](../../../packages/client/test/PipelinePanel.test.tsx#L176) failed on a second report render before isolation. They require advancing progress and visible report text. [Field text](../../../packages/client/test/animation/running-timing.test.ts#L9) caught a missed overdue change between seconds. [Browser scenarios](../../../e2e/running-animations.spec.ts#L403) cover marker continuity during progress.

### Whole-change review

Panel layout, polling and motion settings remain with their existing owners. No memoization or new suite. Active visual ticks still write styles.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard) for measurements and limits.
