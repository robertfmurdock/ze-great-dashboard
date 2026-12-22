---

area: test-architecture
review: standard
---

# DASH-65 — Isolate widget browser scenarios that can run independently

## Outcome

Independent widget checks can finish concurrently without one publisher changing another
scenario’s result.

## Trust boundary

Browser cache, origin and transfer history are evidence. Shared mode files or logs can
manufacture a pass or failure. Keep a warm sequence in one browser context.

## Feature flow

[Widget upgrades](../../../e2e/widget-upgrades.spec.ts) drives the [incident fixture](../../../scripts/incident-fixture.mjs). Separate ownership of publisher modes,
withdrawal state and request logs before scheduling independent groups together.

## Evidence

Run a successful load alongside a withdrawal and verify each sees only its own traffic. Repeat
with one worker and normal concurrency. Retain actual 304 responses, changed pins, redirects,
credential omissions and absence of forbidden contact. A crossed log or ignored withdrawal
must fail.

## Delivery

`[none]` Browser tests and fixtures only. Preserve the shared packaged dashboard and distinct
origin behavior.

## Plan

Map shared writes first. Separate independent package, page, directory and release scenarios
where isolation permits. Review the [avatar matrix](../../../e2e/widget-upgrades.spec.ts#L440)
for repeated network rules at two widths. Keep distinct geometry evidence. Compare last-worker
time and suite elapsed time.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
