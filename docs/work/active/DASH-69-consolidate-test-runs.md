---

area: test-architecture
review: standard
---

# DASH-69 — Consolidate test runs that share execution requirements

## Outcome

Contributors can exercise a behavior locally and in CI through fewer independently
maintained test paths. Moving assertions between layers should reuse the suites that
already exercise those layers.

## Trust boundary

Evidence over assertion. Combining runs can silently change which tests run or what
they can access. Preserve offline installation, package resolution outside the checkout,
credential isolation and cleanup on failure. The starter must work without OpenSSL
while the TLS scenarios need it. Preserve that distinction wherever the tests run.

## Feature flow

Trace [npm commands](../../../package.json) through the [gate](../../../scripts/check.mjs)
used by the hook and CI. The [browser runner](../../../scripts/test-browser.mjs) starts
the [installed examples and contracts](../../../scripts/test-widget-install.mjs) in two
Playwright invocations before the main suite. Focused runs skip installation. The
[published checks](../../../scripts/test-published-packages.mjs) also start Vitest
against prepared artifacts outside the normal project selection.

## Evidence

Compare the before and after commands, runner invocations, distinct environments,
fixture lifecycles and discovered scenarios. Show which redundant path disappeared
and why each remaining split is necessary. Record elapsed time separately.

Run a focused spec and the full gate. Match the selected scenarios and their setup.
Account for every intended omission and duplicate using native results. Introduce a
reversible failing assertion in a consolidated group and verify the gate reports the
failure, exits unsuccessfully and releases its resources. Restore it and run green.
Check the installed starter still runs with its restricted PATH and the TLS cases
still exercise real certificate trust.

## Delivery

`[none]` Internal orchestration and [test architecture](../../test-architecture.md).
Keep supported contributor commands working. Preserve separate release-candidate
checks where the tested artifact differs. No deployment or publication required.

## Plan

1. Map actual command expansions and callers. Distinguish aliases and spec files
   from separate processes, discovery rules and environments.
2. Start with the installed Playwright invocations. Combine compatible work using
   existing runner facilities. If isolation requires separate processes, share the
   common orchestration and retain only the distinct setup each needs.
3. Apply the same review to Vitest and focused versus full paths. Retire redundant
   wiring, update the command map and reconcile [DASH-61](../archived/DASH-61-browser-cost-report.md)
   reporting with the resulting workload. Avoid adding a new runner abstraction.

## Execution log

Opened from the [audit follow-up](../../logs/test-architecture-log.md#follow-up-on-execution-complexity).
The [review guidance](../archived/DASH-60-test-cost-guidance.md) covers future additions.
