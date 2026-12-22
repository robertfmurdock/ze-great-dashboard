---

area: test-architecture
review: design
---

# DASH-122 — Count work inside selected browser cases

## Outcome

Distinguish a costly assertion from expensive browser activity.

## Trust boundary

Apply [evidence over assertion](../../implementation-status.md#product-principles).
An expensive case is a lead. Attribute work only after controlling for the observer and workload.

## Feature flow

Use [running animations](../../../e2e/running-animations.spec.ts) to compare a full board against the same setup and single-panel controls.

## Evidence

Record Testmints phases, Playwright operations, requests, React commits and browser rendering activity. Remove probes after measurement.

## Delivery

`[none]` Investigation only. Leave quiet-machine timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Use fixed observation windows on the ten-panel board.

## Execution log

Opened from [the loaded-run investigation](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished).

## Closeout review

### Evidence walkthrough

[Temporary measurements](../../logs/browser-test-audit.md#counting-work-on-the-animation-board) found far more React commits than frames on the full board. The geometry and resize cases made the same 57 requests, including ten panel reads.

### Whole-change review

The geometry case takes longer to observe than the demos. Freeze observation length before attributing cost to an animation. Keep probes out of the gate.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished) for measurements and limits.
