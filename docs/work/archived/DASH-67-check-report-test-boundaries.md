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

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L162) derives the workflow
label from the pipeline and passes the separate check reading to
[GithubChecks](../../../packages/client/src/GithubChecks.tsx#L13). A lookup error replaces
the reports. Chromium can reveal whether either message falls outside the viewport.

## Evidence

Arrange two visible same-name reports on a failed workflow. Rerender with a check error and
verify both previews disappear and the error replaces them. Leaving the second preview must
fail. Verify the failed workflow survives at the parent and keep browser coverage where
clipping or lost focus could hide the result.

## Delivery

`[none]` Tests only. Preserve measured viewport, keyboard and real scrolling contracts.

## Plan

Complete. Keep refresh content at the component and measure the resulting layout in Chromium.

## Result

The existing component test now covers both previews. The parent table adds one failed
workflow case. The browser keeps the same panel geometry and requires both messages fully
in view without a second poll, a clock or disclosure focus setup for this case.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

## Closeout review

### Test walkthrough

- [Replaces both same-name previews with the refresh failure](../../../packages/client/test/GithubChecks.test.tsx#L370)
  snapshots the two accessible notes before rerender. The starting values must match
  Starting and Collecting. The error must appear with no remaining preview. Rendering
  the second check alongside the error made the absence assertion fail on Collecting.
- [Workflow visible alongside a check lookup error](../../../packages/client/test/PipelinePanel.test.tsx#L749)
  checks both the workflow label and the error for running and failed workflows.
  Substituting running in the failed input lost Failed while the lookup error remained.
  Both temporary test faults were restored and both files passed.
- [Keeps the check error and failed workflow in view together](../../../e2e/github-checks.spec.ts#L786)
  opens a failed workflow directly with an unavailable check. This measures visibility
  of the resulting layout. The [delay case](../../../e2e/github-checks.spec.ts#L769)
  still exercises a failed poll with retained reports and focus, a distinct transition.

### Whole-change review

The original browser assertion observed the final layout, without comparing geometry
before and after the poll. Direct rendering retains that measurement. The component
exercise proves replacement after refreshed props arrive. It cannot detect a poll that
never supplies those props. No runner or product code changed and no speedup is claimed.
