---

area: test-architecture
review: standard
---

# DASH-67 — Separate check report refresh from browser layout

## Outcome

Maintainers can tell whether a refresh left stale activity or a narrow panel concealed valid
failure evidence.

## Trust boundary

GitHub check availability and pipeline status are independent. A DOM assertion cannot prove
legibility on a crowded wall display.

## Feature flow

[GithubChecks](../../../packages/client/test/GithubChecks.test.tsx#L370) receives refreshed
evidence. The parent retains pipeline status. The
[browser](../../../e2e/github-checks.spec.ts#L783) exposes clipping, scrolling and focus.

## Evidence

Arrange two visible same-name reports on a failed workflow. Rerender with a check error and
verify both previews disappear and the error replaces them. Leaving the second preview must
fail. Verify the failed workflow survives at the parent and keep browser coverage where
clipping or lost focus could hide the result.

## Delivery

`[none]` Tests only. Preserve measured viewport, keyboard and real scrolling contracts.

## Plan

Map refresh assertions to the component and parent. Strengthen the existing single-report test
and trim duplicated browser setup only after checking the distinct layout faults each scenario
catches.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
