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

Trace [pipeline panels](../../../packages/client/src/PipelinePanel.tsx) through [timing](../../../packages/client/src/running-timing.ts) to the [browser](../../../e2e/running-animations.spec.ts).

## Evidence

Compare one treatment before and after isolation with a reversible native prototype. Check timing changes, pauses, reduced motion and lifecycle risks. Retain only with equivalent evidence.

## Delivery

`[none]` Investigation only. Keep quiet timing on [DASH-120](DASH-120-quiet-machine.md).

## Plan

Compare one treatment before and after isolation with a reversible native prototype. Check timing changes, pauses, reduced motion and lifecycle risks. Retain only with equivalent evidence.

## Execution log

See [the clock investigation](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard).
