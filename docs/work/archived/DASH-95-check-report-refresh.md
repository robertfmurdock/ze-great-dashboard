---

area: test-architecture
review: standard
---

# DASH-95 — Follow one focused check through refresh and completion

## Outcome

A viewer can follow one focused disclosure as its report grows and then
completes. Make the two transitions explicit without repeating the first poll.

## Trust boundary

A new element can show the right text while losing keyboard focus. Final focus
alone misses an intermediate loss. A passing text comparison can hide overflow.

## Feature flow

[Refresh](../../../e2e/github-checks.spec.ts#L666) starts with a short
summary and focuses it before the long task arrives. [Completion](../../../e2e/github-checks.spec.ts#L685)
starts with that long task and waits for its focused preview before the
completed reading replaces it. Each example performs one controlled poll.

## Evidence

Check live focus, width, sibling, retained warnings and task text on refresh,
then focus and the remaining preview in a separate completion case. Prove
intermediate focus loss and stale completion each fail. Retain the distinct
keyboard open and touch geometry checks.

## Delivery

`[none]` Existing main Playwright and client cases only.

## Plan

Complete with two independent examples. Preserve the two owner-reviewed
suffix readings from [DASH-35](DASH-35-running-task-legibility.md).

## Execution log

The [review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
found about 1s summed for the two refresh cases on CI. A shared journey saves
one setup only. Clarity and intermediate evidence decide whether it earns its keep.

A combined journey would need intermediate snapshots of focus, widths,
sibling text and three visible warnings. Starting the second example with
the long report avoids the redundant poll and keeps live locator assertions.

## Result

Three polls after initial load became two. Board starts are unchanged.
There is no longer a single frame spanning both transitions. The two
independent examples check focus at each transition.

## Closeout review

### Test walkthrough

Blurring the disclosure when the long text arrived failed the focus
assertion. Reattaching the old preview after completion failed the
sibling-only comparison. The refreshed task must still fit and keep
the failed status and both warnings in view.

### Whole-change review

The two crowded task suffixes share formatting. They measured 185.53px
and 192.94px wide at the same position. The original report did not identify
the clipped suffix and the owner reviewed both. Kept separate readings at
the same overdue time so both examples preserve the accepted timing and layout.
The keyboard and touch geometry cases are unchanged.
