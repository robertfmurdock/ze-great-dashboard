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

The hook and CI use the [npm check command](../../../package.json) and
[stage graph](../../../scripts/check.mjs). After one build the [browser runner](../../../scripts/test-browser.mjs)
shares Compose across [one installed run](../../../scripts/test-widget-install.mjs)
and the main dashboard run. Focused arguments select only the latter. The
[command map](../../test-architecture.md#local-and-ci-execution) distinguishes
the six root Vitest projects from the [published checks](../../../scripts/test-published-packages.mjs)
with restricted environment and disposable staged files.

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

Complete. Keep candidate installation and staged publication checks separate.

## Execution log

Opened from the [audit follow-up](../../logs/test-architecture-log.md#follow-up-on-execution-complexity).
The [review guidance](../archived/DASH-60-test-cost-guidance.md) covers future additions.

The updated report expectations failed on the old three-row output and passed
after consolidation. Changing the [preview assertion](../../../scripts/widget-install/contracts.spec.mjs#L26)
from 4 to 4000 produced the expected mismatch. The gate exited 1 with 27 passes,
one failure and main incomplete. The temporary installation disappeared and
Compose removed both containers and the network. Restored the assertion.

## Closeout review

### Test walkthrough

- [Focused omissions](../../../scripts/check.test.mjs#L411) and
  [failed child evidence](../../../scripts/check.test.mjs#L429) distinguish an intentional
  omission from missing XML and preserve failed counts, elapsed time and redaction.
  `npm run test:browser:no-build -- client-startup` ran only
  [the CDN startup case](../../../e2e/client-startup.spec.ts#L7) without installation.
- The [queue scenarios](../../../examples/widget-test/queue.spec.mjs) ran under
  the installation-only PATH. The [private reading](../../../scripts/widget-install/contracts.spec.mjs#L328)
  uses a real generated certificate. [Removing its CA](../../../scripts/widget-install/contracts.spec.mjs#L451)
  still prevents delivery and leaves the API call list empty.

### Whole-change review

One temporary install and one Playwright invocation replace two invocations over
the same install. Per-case servers still belong to their scenarios. The hosted
fixture and Auth0 bootstrap remain exclusive to main. Combining published Vitest
with ordinary discovery would expose the parent environment or require new
fixture wiring for staged files. Release candidates have different bytes and
their own consumer checks. No package, production or CI count change.

## Result

Before and after, native JUnit names and multiplicities matched for 1,276 root
Vitest cases, 3 queue plus 25 contract cases and 245 main cases including Auth0.
Verbose published Vitest output matched all 22 cases. No skips or duplicates.
Local Docker runs used one installed worker and six main workers. CI was not run.

| Elapsed seconds |     Before | After |
| --------------- | ---------: | ----: |
| Gate            |       86.0 |  83.9 |
| Browser stage   |       83.9 |  82.1 |
| Installed       | 3.4 + 28.8 |  31.2 |
| Main            |       39.9 |  39.5 |
| Unattributed    |       11.8 |  11.5 |

One comparison establishes workload parity. Timing variation remains unquantified.
