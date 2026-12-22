---

area: test-architecture
review: standard
---

# DASH-106 — Prepare authentication and browsers together

## Outcome

Recover the time spent waiting for independent local preparation.

## Trust boundary

Preserve strict Auth0 admission, isolated Compose networks and cleanup after failure. Do not persist tokens.

## Feature flow

[Browser runner](../../../scripts/test-browser.mjs) joins timed authentication
and Compose for prebuilt Docker runs. Build-first and native paths retain
the prior order. Both operations settle before cleanup.

## Evidence

Compare full local checks with matching test identities. Show a failed prerequisite prevents tests and cleans up launched services.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Keep the overlap for prebuilt Docker runs, including the local gate.

## Execution log

Opened from the [local critical path review](../../logs/browser-test-audit.md#local-critical-path-review).

## Closeout review

### Evidence walkthrough

A forced authentication rejection during startup waited for both services,
ran no tests, removed both containers and their network and exited 1.
The restored focused auth0-token run passed with a freshly minted token.

### Whole-change review

Compose consumes no authentication output. The shared join propagates
rejection after draining already started work. Only the dashboard receives
the resulting bootstrap.

## Result

See the [critical path findings](../../logs/browser-test-audit.md#local-critical-path-review) for measurements and limits.
