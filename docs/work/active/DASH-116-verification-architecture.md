---

area: test-architecture
review: design
---

# DASH-116 — Design the local gate from the failures it must catch

## Outcome

Choose the simplest architecture that gives a developer credible release
evidence on every commit. Produce a design and a ranked first experiment.
The existing process tree is one candidate.

## Trust boundary

Apply [evidence over assertion](../../implementation-status.md#product-principles).
A fast green result is misleading if the wrong build ran, a nested check
disappeared or a credentialed case silently skipped.

## Feature flow

Start with a developer changing a widget and a server adapter. Trace each
plausible failure to its closest reliable observer. Then compare that map
with [current coverage](../../test-architecture.md), the [hook](../../../.githooks/pre-commit),
[stage graph](../../../scripts/check.mjs) and [runner](../../../scripts/check-runner.mjs).

## Evidence

For each distinct proof, identify its artifact, observer, required state,
freshness, independent oracle and teardown owner. Include lint, types,
both builds, configuration, unit tests, packaged HTTP, browser behavior,
offline installation and release checks. Trace failure, skip and interruption
through nested commands to the developer. Record gaps in the map.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

1. Sketch a design from the required observations before reading the stage
   graph. Decide what could disappear, move closer to its owner or run once.
2. Draw current and proposed dependencies. Compare the current gate, narrower
   independent fixtures and one owner for immutable products per invocation.
   For each, name what gets deleted, which waits it adds and what can go stale.
3. Measure a small edit and a full run with warm and cold inputs where feasible.
   Separate elapsed wait from repeated work. Rank by likely local benefit,
   isolation risk and maintenance. Publish the map and select one pilot or
   explain why to stop. No runner rewrite in this slice.

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).
