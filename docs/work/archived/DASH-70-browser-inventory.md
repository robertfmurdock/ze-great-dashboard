---

area: test-architecture
review: standard
---

# DASH-70 — Trace Playwright costs to the behavior under test

## Outcome

Identify which of the 263 baseline cases need Chromium, a packaged deployment or a smaller interface. Preserve the evidence for a possible Testmints case study.

## Trust boundary

Parallel phase sums cannot establish elapsed savings. A Playwright case can be HTTP only.

## Feature flow

The [check runner](../../../scripts/check.mjs) records native results. The
[audit](../../logs/browser-test-audit.md) matches Testmints events to the main
Playwright scenarios and uses installed JUnit separately. Follow each numbered
group to its evidence and the cards that changed the tests.

## Evidence

Reconcile names and counts with both XML reports. Compare repeated runs, record changed workloads and disclose load. Include counterexamples and controls before crediting phase data for a gain.

## Delivery

`[none]` Test and contributor evidence only. Keep the existing runners.

## Plan

Complete. Use the existing reports and runners.

## Execution log

Opened from the [Playwright review](../../logs/browser-test-audit.md).
Captured two baselines before editing. Ran focused checks serially to reduce
contention. Added the phase lookup to [testing guidance](../../agents/testing.md#verification-cost).

## Result

The [inventory](../../logs/browser-test-audit.md#inventory-at-c2b1ee9) covers
239 main and 24 installed cases. Nineteen already use HTTP or process checks
without a page. Keep those beside the packaged deployments they require.

## Closeout review

### Evidence walkthrough

The [case study](../../logs/browser-test-audit.md#case-study-notes) traces the
expensive setup of the test count and modal interactions to avoidable work.
The installed runner had a separate polling cost. Direct widget controls and
the shared response timer came from tracing assertions back to their owners.

### Whole-change review

Keep real browser decisions about network enforcement, origin, geometry, focus
and motion. Test policy bytes, release comparisons and first-poll state through
their direct interfaces. No new reporting, runner or production path was needed.
The local comparisons do not establish CI savings.
