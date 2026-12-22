---

area: test-architecture
review: standard
---

# DASH-104 — Measure immutable dependency reuse in the installed consumer

## Outcome

Decide whether repeated public module loads justify reusing bytes within
one installed worker. Stop with a measured finding if they cost little.

## Trust boundary

Keep a real cold delivery and all provenance and changed-dependency checks.
Never share pages, cookies, hosts, keys, issuers, grants or mutable responses.
Keep the consumer independent of repository imports and the public starter unchanged.

## Feature flow

[Installed contracts](../../../scripts/widget-install/contracts.spec.mjs)
exercise a temporary consumer. The [main suite helper](../../../e2e/dashboard-modules.ts)
already limits reuse to eligible immutable dependency responses. Its main
suite savings do not establish a benefit here.

## Evidence

Count eligible repeated requests and time on the critical path. For a pilot,
check a cold miss and warm hit, prove an ineligible response stays out and
verify changed dependencies still fail visibly. Compare alternating local
runs with identical scenarios and one worker, including process overhead.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

1. Inspect actual requests first. If few qualify or transfers overlap other
   work, record the result and stop.
2. Pilot the existing eligibility policy only if it can be reused without
   copying its logic or weakening installed package isolation.
3. Remove the pilot unless the gain is repeatable above local variation and
   worth the added setup. Record the decision and remaining cost in the audit.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).
