---

area: test-architecture
review: design
---

# DASH-128 — Try browser interpolation on a running field

## Outcome

Can the browser advance progress between readings without a React tick?

## Trust boundary

Follow [evidence over assertion](../../implementation-status.md#product-principles).
Keep the reading authoritative and respect [motion preferences](../../motion-design.md).

## Feature flow

The temporary [running animation spec](../../../e2e/running-animations.spec.ts) drove the built [Bloom field](../../../packages/client/src/TelemetryBloomField.tsx) with fixed starts and changing estimates. Compare measured frontier width with elapsed text from [running timing](../../../packages/client/src/running-timing.ts).

## Evidence

Compare one treatment before and after isolation with a reversible native prototype. Check timing changes, pauses, reduced motion and lifecycle risks. Retain only with equivalent evidence.

## Delivery

`[none]` Investigation only. Keep quiet timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Compare one treatment under the same browser workload and discard the prototype if the evidence disagrees.

## Execution log

See [the clock investigation](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard).

## Closeout review

### Evidence walkthrough

The native frontier advanced with zero inline style writes. Both versions handled a revised estimate and motion preferences. A simulated wall-clock jump left native progress ten percentage points behind the readout. Physical suspend and background behavior remain unverified.

### Whole-change review

Removed the prototype. It would require a clock correction policy and further evidence on continuity and overdue changes. No permanent harness.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard) for measurements and limits.
