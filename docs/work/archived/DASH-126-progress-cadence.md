---

area: test-architecture
review: design
---

# DASH-126 — Update capped and unknown progress at elapsed seconds

## Outcome

Keep elapsed labels accurate while avoiding unnecessary animation ticks.

## Trust boundary

Follow [evidence over assertion](../../implementation-status.md#product-principles).
Keep the reading authoritative and respect [motion preferences](../../motion-design.md).

## Feature flow

[Running timing](../../../packages/client/src/running-timing.ts) derives elapsed time from the source timestamp. Progress can advance until the estimate is exceeded. The text continues to count whole seconds after that.

## Evidence

Check unknown, overdue, estimate changes, exact boundaries and resuming after a gap. Show the idle regression before editing. Preserve smooth advancing progress.

## Delivery

`[patch]` Client rendering only. Keep quiet timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Use display cadence for advancing progress and timestamp-aligned seconds when capped or indeterminate.

## Execution log

See [the clock investigation](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard).

## Closeout review

### Evidence walkthrough

The [fractional second rows](../../../packages/client/test/animation/running-timing.test.ts#L9) caught an early update and a missed boundary on the prior clock. The estimate-extension test caught a disabled cadence switch. The browser retained both timing strings per panel.

### Whole-change review

The clock still uses wall time on render, including after delays. No interpolation change or polling change. [Marker continuity](../../../e2e/running-animations.spec.ts#L403) remains a browser contract.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard) for measurements and limits.
