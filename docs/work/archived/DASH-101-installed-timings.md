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

[Browser checks](../../../scripts/test-browser.mjs) still skip installed when
filtered. After local success the [installed child launcher](../../../scripts/test-widget-install.mjs)
reads phase ends before disposal and writes only titles and milliseconds to
`check-results/installed-phases.json`, outside main Playwright's artifact tree.

## Evidence

After cleanup and the main run, account for all 24 cases by identity and
setup, exercise, verify and teardown. Reconcile with JUnit and child elapsed
time, explaining gaps. Show a missing attachment is detectable and a failing
case still fails the command. Check focused browser runs still skip installed.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Complete. Repeated module loads moved DASH-104 ahead of consolidation.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).

## Closeout review

### Evidence walkthrough

Matched all 24 titles to JUnit including the three starter cases. Omitting
starter attachments triggered the incomplete warning. Expecting 9999 instead
of 4 open failed the preview assertion and the child exited 1.

### Whole-change review

The optional local diagnostic uses the existing attachments and JUnit count.
It cannot turn a failed run green. No second runner, retained project or CI
upload change. Filtered execution still branches before the installed child.

## Result

See the [installed run findings](../../logs/browser-test-audit.md#inside-the-installed-run) for measurements and limits.
