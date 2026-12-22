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

The [browser runner](../../../scripts/test-browser.mjs) invokes the [installed tests](../../../scripts/test-widget-install.mjs) before the main Playwright command. Carry
observed counts and durations into the existing check report, keeping the parent elapsed time
separate.

## Evidence

Run the full gate and reconcile each suite with its native output. At audit time the three
counts were 3, 25 and 245. Exercise a failing child and a focused run that intentionally omits
installation. If [DASH-69](DASH-69-consolidate-test-runs.md) combines runs, reconcile
the same workloads within the combined results. Dropping a result must leave incomplete
evidence visible and a failure must still fail the gate.

## Delivery

`[none]` Internal reporting only. Preserve existing CI test-count semantics and focused
commands. Avoid new Testmints infrastructure.

## Plan

Trace [check evidence](../../../scripts/check-evidence.mjs) through CI consumers. Use runner
results for counts and time child processes. Verify the failure paths and label any residual
time without guessing its cause.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
