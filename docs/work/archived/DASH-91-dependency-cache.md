---

area: test-architecture
review: design
---

# DASH-91 — Share immutable browser dependencies across isolated tests

## Outcome

Stop paying repeated dependency delivery costs in stubbed dashboard scenarios.
Keep each test's application, browser context, clocks and mutable inputs fresh.

## Trust boundary

Reuse only public immutable module responses within a Playwright worker.
Keep real delivery, upgrade, identity and browser cache evidence intact.

## Feature flow

Trace [stubDashboard](../../../e2e/client-support.ts) from test setup to
the packaged application and its [imports](../../../packages/client/vite-cdn.ts).

## Evidence

Measure matched focused runs with the same worker count including cold startup.
Check what crosses contexts and what still reaches the network. Compare the
full gate with [DASH-90](../../logs/application-freshness.md) as context.

## Delivery

[none] Test infrastructure only.

## Plan

Complete. Keep reuse scoped to stubDashboard.

## Execution log

Started from the difference between cold and replayed modules in DASH-90.

Measured the [paired and separate runs](../../logs/application-freshness.md#follow-up-on-sharing-assets).
Removed temporary instrumentation and duplicate cases.

## Result

The existing stubbed setup reuses 40 scripts on the measured build.
55 of 62 paired cases improved. Separate runs were slower with reuse.
Gate savings remain uncertain.

## Closeout review

### Test walkthrough

The [header cases](../../../scripts/dashboard-modules.test.mjs) start with a
pinned script and vary one header. Relaxing the check to public alone failed
the version-range assertion. Restoring it passed all seven. The temporary
browser probe checked network misses, board identity and storage isolation.
The real layout, GitHub and remote-panel assertions ran under both treatments.

### Whole-change review

[Worker memory](../../../e2e/dashboard-modules.ts) holds script bytes by
URL and user agent. Only main-frame script GETs qualify. Decoding removes
encoding differences. Changed headers on the initial response or interrupted
capture leave misses. Replayed responses reproduce MIME and public CORS only.
The browser still owns all application state. Tests outside stubDashboard
keep their original delivery path. No production change or extra invocation.
