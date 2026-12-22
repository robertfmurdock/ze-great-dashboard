---

area: test-architecture
review: standard
---

# DASH-101 — Keep installed Testmints timings after consumer cleanup

## Outcome

Find where the local installed run spends its 16.3s. Preserve enough phase
evidence to rank changes and distinguish per-case work from process overhead.

## Trust boundary

Keep the temporary consumer disposable. Retain only safe timing data and
scenario identities. Keep secrets, consumer files and traces out of new output.
Leave CI uploads and the public starter unchanged.

## Feature flow

[Browser checks](../../../scripts/test-browser.mjs) run the
[installed child](../../../scripts/test-widget-install.mjs) before main Playwright.
The installed JUnit attachment paths die with the temporary project.

## Evidence

After cleanup and the main run, account for all 24 cases by identity and
setup, exercise, verify and teardown. Reconcile with JUnit and child elapsed
time, explaining gaps. Show a missing attachment is detectable and a failing
case still fails the command. Check focused browser runs still skip installed.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

1. Reuse Testmints events in the existing invocation. Separate installed output
   from paths cleaned by main Playwright. Add no suite or permanent extra run.
2. Compare matched local one-worker runs. Probe service setup, host startup
   and repeated module requests only where the phases warrant it.
3. Record the largest recoverable costs in the audit and reorder the round.
   Remove temporary probes.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).
