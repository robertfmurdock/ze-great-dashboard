---

area: test-architecture
review: design
---

# DASH-123 — Trace expensive browser work to its owner

## Outcome

Determine what work the application would still do without a test observing it.

## Trust boundary

Apply [evidence over assertion](../../implementation-status.md#product-principles).
An expensive case is a lead. Attribute work only after controlling for the observer and workload.

## Feature flow

[Adapters](../../../packages/server/src/adapters/run-precedence.ts) preserve run start timestamps after completion. [PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) supplied that timestamp to its progress clock even when no progress was displayed.

## Evidence

Hold observation length steady and vary the animation and run state. Name a counterexample that would disprove the suspected cause.

## Delivery

`[none]` Investigation only. Leave quiet-machine timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Gate visual timing on active animation and protect age rollover.

## Execution log

Opened from [the loaded-run investigation](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished).

## Closeout review

### Evidence walkthrough

Two finished-board samples produced 152 commits each. Omitting start times from the same failed readings produced zero. Disabling animation on running builds still produced 150.

### Whole-change review

The counterexample rules out polling or the measurement hook alone. Active animation remains a separate cost. Prioritize the idle clock over shortening a browser motion observation.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished) for measurements and limits.
