---

area: test-architecture
review: standard
---

# DASH-103 — Prove private delivery through the first refresh

## Outcome

See whether one private widget journey can cover successful delivery and
refresh without a second host, service and browser launch.

## Trust boundary

The browser must never receive the bearer. The approved upstream must receive
it on both requests. Keep anonymous delivery, revocation and refusal examples
independent with their own state.

## Feature flow

[Private delivery](../../../scripts/widget-install/contracts.spec.mjs#L323)
checks the first reading and logo. [Polling](../../../scripts/widget-install/contracts.spec.mjs#L402)
loads the same reading again before changing the upstream count.

## Evidence

Observe 3 open and the approved logo, then 7 open after a controlled tick.
Verify the path, original body and exact authorization on initial and refreshed
requests. Observe browser exposure from before navigation through refresh.
Demonstrate that a stale reading and a late bearer leak fail independently.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

1. Use the adjacent anonymous refresh as a readability reference. Keep
   first-render failures identifiable and the clock advance explicit.
2. Compare against both predecessors together. Retain separate examples if
   combining them obscures the failure or requires shared state across tests.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).
