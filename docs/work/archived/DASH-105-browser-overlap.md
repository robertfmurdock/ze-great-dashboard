---

area: test-architecture
review: standard
---

# DASH-105 — Count overlapping browser work once

## Outcome

Locate real dependencies in the local gate and measure concurrent steps without double counting.

## Trust boundary

Keep credentials, paths and output out of timing records. Missing evidence must remain visible.

## Feature flow

[Check](../../../scripts/check.mjs) waits for packages. [Browser tests](../../../scripts/test-browser.mjs)
and the installed process record monotonic intervals. [Browser cost](../../../scripts/browser-cost.mjs)
counts their union and reports the duplicate time separately.

## Evidence

Compare a hand-worked example with overlapping, nested and disjoint steps. Verify the serial baseline, private failure and focused omission reports.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Complete. Measure concurrent work before changing scheduling.

## Execution log

Opened from the [local critical path review](../../logs/browser-test-audit.md#local-critical-path-review).

## Closeout review

### Evidence walkthrough

The [overlap example](../../../scripts/check.test.mjs#L410) covers 19ms
within 30ms. Summing durations left 7ms unattributed instead of 11ms.
Both incomplete and failed children retain their recorded times.

### Whole-change review

The clocks share a machine. Legacy duration-only records still contribute
their full duration. No timestamps from separate machines are combined.

## Result

See the [critical path findings](../../logs/browser-test-audit.md#local-critical-path-review) for measurements and limits.
