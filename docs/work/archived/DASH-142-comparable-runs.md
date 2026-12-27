---

area: test-architecture
review: standard
---

# DASH-142 — Compare repeated measurements against the work that actually ran

## Outcome

A contributor can decide whether two sets of browser measurements support
a performance claim and see which phases changed for the same scenarios.

## Trust boundary

Evidence over assertion. A retry can conceal a slow failure. Missing work
can look like a speedup. Worker overlap makes summed phase time different
from elapsed time. Changing host load can overwhelm either signal.

## Feature flow

The [focused command](../../test-architecture.md#compare-focused-browser-runs)
uses the existing [browser runner](../../../scripts/test-browser.mjs).
The [recorder](../../../scripts/browser-measurements.mjs) checks Playwright
outcomes and consumes [DASH-141](DASH-141-resource-cost.md) timings.
The [comparison](../../../scripts/compare-browser.mjs) checks all samples
before reporting medians. Full gate time stays in its own stage ledger.

## Evidence

Compare real repeated runs and show what happens with changed titles,
retries, skips, damaged or missing measurements and mismatched conditions.
Check a shift from setup to exercise with an independently worked example.
Report load variation without inventing a threshold for a trustworthy run.

## Delivery

`[none]` for contributor tooling and guidance. No new CI reporting or
parallel test framework.

## Plan

Complete. Keep comparison opt-in and outside CI.

## Execution log

Opened after [the three-row comparison](../../logs/browser-test-audit.md#can-all-three-check-rows-fit-at-once)
showed large differences even during one focused run.

## Closeout review

### Test walkthrough

The [same-code trial](../../logs/browser-test-audit.md#comparing-the-same-code-with-itself)
tested two groups and three refusals through the actual commands.
[Timing examples](../../../scripts/browser-timings.test.mjs) reject retries,
skips and incomplete phases. [Comparison examples](../../../scripts/compare-browser.test.mjs)
move 30ms between phases with 92ms of total work. Substituting work for
elapsed time returned zero instead of −5ms. Bypassing comparison checks
admitted changed workloads, missing timings, changed worker counts,
duplicate recordings and interrupted repetitions.

### Whole-change review

The reporter and reader belong to Testmints. Dashboard owns the process
clock, local run conditions and decision to reject a partial comparison.
The test runner owns the verdict. Matching names cannot verify identical
assertions or a quiet host. Show the load and sample spread for review.

## Result

Contributors can inspect elapsed and phase changes separately. No
speed claim or worker change follows from the same-code trial.
