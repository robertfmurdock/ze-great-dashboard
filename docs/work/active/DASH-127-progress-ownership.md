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

Trace [pipeline panels](../../../packages/client/src/PipelinePanel.tsx) through [timing](../../../packages/client/src/running-timing.ts) to the [browser](../../../e2e/running-animations.spec.ts).

## Evidence

Observe real check rendering and changing progress together. Preserve layout, readout, demo, reduced motion and marker continuity.

## Delivery

`[patch]` Client rendering only. Keep quiet timing on [DASH-120](DASH-120-quiet-machine.md).

## Plan

Observe real check rendering and changing progress together. Preserve layout, readout, demo, reduced motion and marker continuity.

## Execution log

See [the clock investigation](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard).
