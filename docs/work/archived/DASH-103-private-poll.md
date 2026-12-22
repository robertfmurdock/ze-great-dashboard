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

The [private refresh](../../../scripts/widget-install/contracts.spec.mjs#L322)
starts observing traffic before loading the dashboard. Setup waits for
3 open and the team logo, then changes the service count. One clock tick
exercises polling.

## Evidence

Observe 3 open and the approved logo, then 7 open after a controlled tick.
Verify the path, original body and exact authorization on initial and refreshed
requests. Observe browser exposure from before navigation through refresh.
Demonstrate that a stale reading and a late bearer leak fail independently.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Complete. One private host and browser context now cover the successful refresh.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).

## Closeout review

### Evidence walkthrough

The renewed status and visible logo show what survives the tick. Every
upstream call must have the original body, exact bearer and no cookie.
A stale response left 3 open instead of 7. Exposing the fixture bearer only
on refresh passed the status check but failed the browser traffic check.

### Whole-change review

The initial reading and logo are required preconditions. Only the tick is
under exercise. Anonymous delivery and revocation still have separate
fixtures. Browser observation covers requests, response headers, API and
navigation bodies and console messages, not arbitrary internal state.

## Result

See the [installed run findings](../../logs/browser-test-audit.md#inside-the-installed-run) for measurements and limits.
