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

The existing [browser connection](../../../e2e/widget-upgrade-support.ts) serves
three spec files selected by `widget-upgrades`. The [publisher](../../../scripts/widget-upgrades.mjs#L81)
groups its fault settings and transfers by asset. The [incident fixture](../../../scripts/incident-fixture.mjs#L165)
distinguishes page and module history requests by endpoint path on the same origin.
Each panel and grant uses the same scoped endpoint. The display has no request grant.

## Evidence

Run a successful load alongside a withdrawal and verify each sees only its own traffic. Repeat
with one worker and normal concurrency. Retain actual 304 responses, changed pins, redirects,
credential omissions and absence of forbidden contact. A crossed log or ignored withdrawal
must fail.

## Delivery

`[none]` Browser tests and fixtures only. Preserve the shared packaged dashboard and distinct
origin behavior.

## Plan

Complete. Keep tests serial within each file. Shared mutable state still rules out
arbitrary per-test parallelism.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

2026-12-22 — The page boards also load the names module. Keep their import cases
together. The display probe watches every request to `/graphql`, so directory and
production scenarios using that endpoint run in the same file. Reading grants
share pipeline status with the display. Each warm sequence retains its own context.

## Result

The Docker `widget-upgrades` filter ran 69 cases in 36.5s before and 66 in 29.4s
after with one worker. With three workers the 66 took 14.1s. The last three
completions were page tests totaling 1.8s after the other files finished. These
are single local Playwright observations. Host load and three removed cases limit
attribution. No extra runner, dashboard process or browser command is required.

## Closeout review

### Test walkthrough

- [Upgrade to Second v1](../../../e2e/widget-upgrades.spec.ts#L29) compares response
  statuses and checks both 304 bodies are empty in one warm context. [Changed runtime pin](../../../e2e/widget-upgrades.spec.ts#L97)
  still requires rejection after a 304. Redirects to the alternate origin share the
  module transfer log.
- [History recovery](../../../e2e/widget-upgrades-pages.spec.ts#L111) sees exactly
  401 then 200, independent of module reads. [Selected history](../../../e2e/widget-upgrades-pages.spec.ts#L139)
  retains credential, deferred chart and rendered fit checks.
- [Withdrawal restores the initial](../../../e2e/widget-upgrades-deployments.spec.ts#L91)
  first loads the approved avatar. Reusing the approved board instead of withdrawing
  failed on the missing initial alongside passing upgrade and page loads. Restored
  withdrawal leaves only the first avatar request. [Display POST](../../../e2e/widget-upgrades-deployments.spec.ts#L280)
  still checks 415 and an empty upstream log. [Release withdrawal](../../../e2e/widget-upgrades-deployments.spec.ts#L417)
  checks precise requests, unavailable status and removal of the previous reading.

### Whole-change review

The three repeated avatar scenarios checked the same requests and visibility at
both widths. Each now runs once. [Weather layout](../../../e2e/widget-upgrades-deployments.spec.ts#L218)
and panel sizing retain their distinct geometry checks. Isolating by shared resources
keeps the dashboard and browser cache behavior intact without per-case servers.
