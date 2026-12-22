---

area: test-architecture
review: standard
---

# DASH-107 — Share the existing worker budget between browser suites

## Outcome

Test whether the installed and main suites finish earlier together at the same worker ceiling.

## Trust boundary

Keep the installed consumer separate from dashboard secrets and state. Drain both processes before cleanup.

## Feature flow

[Browser runner](../../../scripts/test-browser.mjs) launches the [consumer](../../../scripts/test-widget-install.mjs) and main Playwright with separate environments and reports.

## Evidence

Compare matched local gates, confirm 22 installed and 222 main identities, test failures and interruption, preserve focused execution and small-machine fallback.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Reserve one worker for installed, measure contention and keep only a repeatable elapsed improvement.

## Execution log

Opened from the [local critical path review](../../logs/browser-test-audit.md#local-critical-path-review).
