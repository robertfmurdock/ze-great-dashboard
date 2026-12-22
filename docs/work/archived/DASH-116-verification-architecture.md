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

Follow a widget and adapter edit through the [failure map](../evidence/DASH-116-verification-architecture.md). The [hook](../../../.githooks/pre-commit) calls the [fixed graph](../../../scripts/check.mjs). The [runner](../../../scripts/check-runner.mjs) collects results and owns temporary logs.

## Evidence

For each distinct proof, identify its artifact, observer, required state,
freshness, independent oracle and teardown owner. Include lint, types,
both builds, configuration, unit tests, packaged HTTP, browser behavior,
offline installation and release checks. Trace failure, skip and interruption
through nested commands to the developer. Record gaps in the map.

## Delivery

`[none]` Local verification only. Apply the [experiment rules](../../logs/browser-test-audit.md#how-to-judge-a-pilot).

## Plan

Compared independent fixtures with a single producer and selected [DASH-117](DASH-117-verification-packages.md) for the first pilot. No runner rewrite.

## Execution log

Opened from the [local verification architecture review](../../logs/browser-test-audit.md#local-verification-architecture-review).

## Closeout review

### Evidence walkthrough

Independent design and challenge converged on packaging. A built CLI is a real prerequisite for AWS tests. The browser and installed cases need distinct mutable state. Only the archive contents looked interchangeable.

### Whole-change review

Keep the graph. The [map](../evidence/DASH-116-verification-architecture.md) distinguishes a successful stage from live-provider and nested case evidence. The loaded local comparisons cannot predict cold CI behavior.

## Result

See the [verification design](../../logs/browser-test-audit.md#local-verification-architecture-review) for measurements and limits.
