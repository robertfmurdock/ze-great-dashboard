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

[Browser runner](../../../scripts/test-browser.mjs) reserves one worker
for the [consumer](../../../scripts/test-widget-install.mjs) during local
full checks. Dashboard setup and main start independently. Only main gets
the dashboard environment. Both finish before cleanup.

## Evidence

Compare matched local gates, confirm 22 installed and 222 main identities, test failures and interruption, preserve focused execution and small-machine fallback.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Keep the split for local full checks with at least two workers.

## Execution log

Opened from the [local critical path review](../../logs/browser-test-audit.md#local-critical-path-review).

## Closeout review

### Evidence walkthrough

The [alternating runs](../../logs/browser-test-audit.md#sharing-six-workers)
matched both sets of JUnit identities. A wrong installed body failed the
runner with exit 1 despite a passing main Auth0 case. Sending SIGTERM to
the parent during main returned 143 and removed both services and network.

### Whole-change review

The installed wrapper runs synchronous children. Waiting for it to exit
avoids orphaning its Playwright process on a parent signal but can delay
cleanup. CI, focused and single-worker paths retain their prior suite order.
The serial control forced the small-budget branch on this host.

## Result

See the [critical path findings](../../logs/browser-test-audit.md#local-critical-path-review) for measurements and limits.
