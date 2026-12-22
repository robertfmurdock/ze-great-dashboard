---

area: test-architecture
review: standard
---

# DASH-60 — Make the cost of new test variations visible in review

## Outcome

Reviewers can spot repeated setup and misplaced scenarios before a small feature expands the
whole gate.

## Trust boundary

Evidence over assertion. A fast test that cannot catch the original fault is a regression. A
slow run alone cannot identify the offending change.

## Feature flow

An author sketches the exercise, names the owner and compares existing evidence. The reviewer
checks the marginal cost of the proposed variations against the [testing guide](../../agents/testing.md).

## Evidence

Walk through two audit examples using the revised guidance. A second redirect viewport needs a
distinct layout failure to justify it. A warm cache withdrawal still needs a browser even if a
fetch stub is cheaper. A reviewer should also catch a helper that adds a package build to
every caller.

## Delivery

`[none]` Guidance only. Keep routine changes light and avoid fixed timing thresholds.

## Plan

Revise Verification cost in the owning guide. Ask which fault each new dimension exposes,
count setup across callers and include nested runners in before/after comparisons. Show how to
distinguish elapsed time from overlapping work and record why remaining expensive evidence
earns its place. Check the examples against the current runner.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
