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

In the [three-row scenarios](../../../e2e/github-checks.spec.ts), keep
the real grid, moving build, adjacent failure and two viewport sizes.
After navigation, wait for the reports, then read related bounds and
overflow together in Chromium. Retry only a fresh observation. Keep
accessible identity checks and report failures by row and clipped edge.

## Evidence

- Map each existing expectation to its successor, including the task text
  range, long browser report, commit and freshness, status, timing and field.
  Preserve distinctions between partial and full visibility.
- With a reversible layout fault, let one row fit first and clip it before
  revealing the last. Show both are individually reachable but never fit
  together. Record what the old checks catch. Require the new observation
  to fail on the missing simultaneous fit, then restore and run green.
  Also clip a report inside its parent while leaving the panel on screen.
- Repeat equivalent [focused and full runs](../../agents/testing.md).
  Compare all phases and elapsed times separately. Check both viewport
  identities and skips. Report any extra cost and keep the simpler checks
  if the trial adds neither distinct evidence nor repeatable savings.

## Delivery

`[none]` for test evidence only. No extra board launches or production changes.

## Plan

1. Try the two faults on the existing examples. Compare one coherent
   measurement with today's assertions and deliver the supported change
   or document why the existing coverage suffices.

## Execution log

Opened from the [December review](../../logs/browser-test-audit.md#december-26-verification-review).
