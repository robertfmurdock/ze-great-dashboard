---

area: test-architecture
review: standard
---

# DASH-61 — Account for installed widget tests in check evidence

## Outcome

Contributors can tell whether browser time went into the installed starter, installed
contracts, main suite or surrounding work.

## Trust boundary

The runner knows which children ran. A missing report cannot count as a passing empty suite.
Keep credentials, traces and raw test output out of public summaries.

## Feature flow

The [browser runner](../../../scripts/test-browser.mjs) invokes the [installed tests](../../../scripts/test-widget-install.mjs) before the main Playwright command. Each child writes its own JUnit file.
[Browser cost](../../../scripts/browser-cost.mjs) times each process and pairs its exit
outcome with native counts. The [check runner](../../../scripts/check-runner.mjs) adds
these to the browser stage in JSON and Markdown. Focused runs omit installation.
[CI](../../../.github/workflows/main.yml) publishes the Markdown and still feeds only
Vitest and main Playwright to the [dashboard counts](../../../scripts/test-summary.mjs).

## Evidence

Run the full gate and reconcile each suite with its native output. At audit time the three
counts were 3, 25 and 245. Exercise a failing child and a focused run that intentionally omits
installation. If [DASH-69](../archived/DASH-69-consolidate-test-runs.md) combines runs, reconcile
the same workloads within the combined results. Dropping a result must leave incomplete
evidence visible and a failure must still fail the gate.

## Delivery

`[none]` Internal reporting only. Preserve existing CI test-count semantics and focused
commands. Avoid new Testmints infrastructure.

## Plan

Complete. Reconcile any future runner consolidation on [DASH-69](../archived/DASH-69-consolidate-test-runs.md).

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

The failed-child regression first failed because the prior JSON lacked suites. A separate
timed Node child exiting 7 propagated the error and retained its duration.

## Closeout review

### Test walkthrough

- [Distinguishes focused omissions from missing main results](../../../scripts/check.test.mjs#L411)
  checks explicit omissions. The focused GitHub checks command ran only its 22 tests.
- [Keeps failed child evidence and exposes a missing report without publishing test output](../../../scripts/check.test.mjs#L430)
  runs a failing stage with a missing starter XML and a failed and skipped contract case.
  It checks the gate exit, residual arithmetic, incomplete rows and exclusion of private text.

### Whole-change review

The local gate matched all three native JUnit totals. Sequential process timing allows
subtraction from stage elapsed time. Missing timings leave more time unattributed.
The stage status still follows the command exit. The new detail exposes incomplete
evidence independently. No extra browser invocation or change to published counts.

## Result

Local gate passed in 103.0s. Of 100.5s in the browser stage, the starter ran 3 tests
in 3.8s, contracts 25 in 29.4s and main 245 in 53.1s. The remaining 14.2s is
unattributed. CI publication was inspected locally only.
