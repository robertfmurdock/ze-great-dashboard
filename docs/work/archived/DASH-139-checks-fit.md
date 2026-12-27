---

area: test-architecture
review: standard
---

# DASH-139 — Check that three GitHub rows fit alongside build evidence in one frame

## Outcome

At 1366px and 2560px, maintainers can tell whether a viewer can read
all three selected checks alongside both reports, test count and timing
at once. Find out whether observing them together also reduces browser work.

## Trust boundary

[Legibility](../../implementation-status.md#product-principles) requires
simultaneous fit. Sequential retrying assertions can see different layouts.
An element inside the viewport can still be clipped by a parent. A faster
check that loses either protection is a poor trade.

## Feature flow

After one board navigation, the [three-row scenarios](../../../e2e/github-checks.spec.ts#L348)
wait for two named reports. A [single observer](../../../e2e/github-checks.spec.ts#L778)
samples the required boxes together in Chromium. Each retry resolves the
locators afresh. The same static reading supplies the scroll and text
measurements immediately afterward.

## Evidence

[Faults and focused measurements](../../logs/browser-test-audit.md#can-all-three-check-rows-fit-at-once)
show the distinction between sequential visibility and simultaneous fit.
There is no reliable gate timing comparison.

## Delivery

`[none]` for test evidence only. No extra board launches or product changes.

## Plan

Complete. Keep the two viewports and the grouped observation.

## Execution log

Opened from the [December review](../../logs/browser-test-audit.md#december-26-verification-review).
A first clip-path trial did not reliably clip the intended boxes. The
reproduction used translated children and overflow clipping instead.

## Closeout review

### Test walkthrough

[fits three check rows beside animation, tests and timing](../../../e2e/github-checks.spec.ts#L348)
arranges a moving build, separate test panel and failed deployment at
1366×768 and 2560×1440. Navigation remains the only action.

- [Full intersection](../../../e2e/github-checks.spec.ts#L414) covers
  the failure, Gradle task, three identities and both reports. Alternating
  clipped identities fooled the original. Both versions caught the
  clipped browser report.
- [Positive intersection](../../../e2e/github-checks.spec.ts#L422)
  covers the 1,248 test count, field, estimate, start age, commit, reading
  freshness and shared running status in that same sample.
- [Overflow and task range](../../../e2e/github-checks.spec.ts#L432)
  still require no scrolling in either axis for checks, no horizontal
  browser report overflow, and the end of “12 tasks finished” inside
  its parent. These separate measurements do not prove continuous fit
  through a layout change.

### Whole-change review

The example keeps its role and text queries. Each locator must match
one element and every observed box must be distinct, connected and
nonempty. Handles are scoped to a single sample. Ancestor clipping
counts. A sibling covering the text remains outside this check. All
faults and comparison copies were removed.

## Result

Both focused examples passed after restoration. Keep the stronger
evidence independently of any speed change.
