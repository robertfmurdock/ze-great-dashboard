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
after the packages build. Token acquisition and Compose precede
[consumer preparation](../../../scripts/test-widget-install.mjs). Only the installed
and main Playwright processes are timed in the [browser report](../../../scripts/browser-cost.mjs).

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

Time Auth0 preparation as a single opaque step, Compose startup, offline consumer
preparation and dashboard fixture creation. Avoid counting child processes twice.
Use existing stage tests. Follow the largest repeatable cost before proposing a
cache or a change in isolation. Remove measurements that do not help the decision.

## Execution log

Opened after comparing two successful push checks. The earlier run lacks installed
timings, so subtraction cannot identify the source of its improvement.
