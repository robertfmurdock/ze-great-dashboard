---

area: test-architecture
review: standard
---

# DASH-92 — Account for CI time before the first browser test

## Outcome

Identify which preparation step deserves attention on a clean runner. Give reviewers
enough evidence to decide whether to change that step or leave it alone.

## Trust boundary

A local warm Docker image can hide cold preparation. Keep the real Auth0 admission,
trusted certificate boundary, offline package install and independent consumer tree.
Do not include credentials, command output, paths or URLs in timings.

## Feature flow

[Check](../../../scripts/check.mjs) starts [browser preparation](../../../scripts/test-browser.mjs)
after the packages build. Auth0 setup and Compose precede
[consumer preparation](../../../scripts/test-widget-install.mjs). The installed
child exits before dashboard fixture creation and the main child. The
[browser report](../../../scripts/browser-cost.mjs) subtracts these six
sequential intervals once. Startup outside them and cleanup remain unattributed.

## Evidence

The [CI comparison](../../logs/browser-test-audit.md#what-changed-on-ci) leaves 51.3s
outside the two children. Compare the existing full check locally and on the next
authorized CI runs. Use monotonic durations for sequential boundaries. Show what
remains outside them and retain case names, counts, skip and failure behavior.
Force one preparation failure to check missing data cannot look like a fast success.

## Delivery

`[none]` Reuse the existing report and invocations. Keep focused runs independent
of installed preparation. No deployment or workflow dispatch.

## Plan

Compare the next authorized push with the [first timed CI run](../../logs/browser-test-audit.md#the-first-ci-preparation-breakdown).
Start with Compose and Auth0. Neither the previous aggregate nor a warm
local run can tell us which cost repeats on a clean runner.
Check workload parity before interpreting differences. Keep this card open until
we can identify repeatable clean-runner cost or explain why it varies. No
speculative cache changes.

## Execution log

Opened after comparing two successful push checks. The earlier run lacks installed
timings, so subtraction cannot identify the source of its improvement.

Added four monotonic intervals to the existing report without changing the
invocations. Auth0 measures the decision and any required token work together.
A passed step alone does not establish that the token case ran. Check its JUnit
entry. Focused runs mark consumer setup and the installed suite omitted.
Native runs omit Compose. Missing evidence is incomplete.

[Report tests](../../../scripts/check.test.mjs) pass a simulated nonzero Compose
result through the real timer and stage process. Marking exit 7 successful failed
the status check. Ignoring 11ms of consumer preparation failed the remaining-time
check. Only status and duration survive from the timed callback.

The first timed CI check spent 51.2s in Compose and 12.1s in Auth0 setup.
Dashboard creation took 1.5s. The report accounted for all but 1.3s of the
173.2s browser stage. Compose timing alone cannot identify an image pull
as the cause. No cache or runner change proposed from one observation.
