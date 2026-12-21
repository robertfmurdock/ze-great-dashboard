---

area: github-checks
review: design
---

# DASH-45 — Say the GitHub check name once and lead with its result

## Outcome

A teammate can pick out the failed check without reading through repeated
labels. In the [DASH-43 board](./DASH-43-check-typography.md#result),
a plain row said “Gradle · completed · failure · Provider” and then “Gradle”
again. Give the name and conclusion priority over the lifecycle label.

## Trust boundary

**Evidence over assertion.** GitHub owns status and conclusion. Completion
alone cannot establish success. Preserve unknown conclusions, distinct titles,
[provider identity](./DASH-3-check-provider-identity.md) and warnings.
Keep the outcome readable without color.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L279) passes
the reading and progress selection to [GithubChecks](../../../packages/client/src/GithubChecks.tsx#L43).
Both layouts omit a title exactly matching the name. Completed rows show the
conclusion or “completed · unknown”. Active rows retain status. Progress rows
can share running status and show same-name providers before expansion.

## Evidence

- Render a plain completed Gradle check titled Gradle. Show the duplicate on
  the baseline and prove the row says the name once after the change. Repeat
  with “Gradle · integration failed” as the title and preserve it in full.
- In [component tests](../../../packages/client/test/GithubChecks.test.tsx)
  distinguish success, failure and completion without a conclusion by accessible
  text. Include queued and running checks so shortening cannot imply completion.
- Compare two same-name providers with different results in plain and progress
  layouts. Verify each result stays with its provider when lines wrap. Reuse
  the [compact browser case](../../../e2e/github-checks.spec.ts#L225) for fit.

## Delivery

Expect one `[patch]` to check presentation. Keep underlying readings, diagnostics,
source links and disclosure controls intact.

## Plan

Closed in one presentation patch.

## Result

“✕ Gradle · failure · Provider” now identifies the failed check in both layouts.
Distinct titles, timestamps, warnings, reports and source links remain available.
The underlying reading and diagnostic projection are unchanged.

## Closeout review

The [provider and outcome scenario](../../../packages/client/test/GithubChecks.test.tsx#L57)
caught both the extra Gradle paragraph and the old completed prefix on prior code.
It checks the full distinct title, glyphs, providers, queued and running labels
and the warning for missing conclusions. The [refresh scenario](../../../packages/client/test/GithubChecks.test.tsx#L233)
caught the same prefix in progress mode. The [browser focus check](../../../e2e/github-checks.spec.ts#L685)
now locates success inside the focused disclosure.

Compared packaged Chromium before and after beside a failed deployment at
405 × 407 and 620 × 405. The repeated plain title disappeared. The longer
provider wrapped with its success row at compact size and fit on one line
at wall size. Both progress rows fit beneath the warning, consistent with the
[compact preview check](../../../e2e/github-checks.spec.ts#L225). With timestamps
and summaries, the compact plain list still scrolls. Scrolling to the distinct
title revealed it and the full provider row together. Kept the existing layout.
