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

[Browser runner](../../../scripts/test-browser.mjs) resolves Auth0 and starts Docker. Only dashboard setup and main tests consume the token.

## Evidence

Compare full local checks with matching test identities. Show a failed prerequisite prevents tests and cleans up launched services.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Overlap independent work, join before use or teardown and retain native and focused behavior.

## Execution log

Opened from the [local critical path review](../../logs/browser-test-audit.md#local-critical-path-review).
