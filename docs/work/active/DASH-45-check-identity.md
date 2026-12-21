---

area: github-checks
review: design
---

# DASH-45 — Say the GitHub check name once and lead with its result

## Outcome

A teammate can pick out the failed check without reading through repeated
labels. In the [DASH-43 board](../archived/DASH-43-check-typography.md#result),
a plain row said “Gradle · completed · failure · Provider” and then “Gradle”
again. Give the name and conclusion priority over the lifecycle label.

## Trust boundary

**Evidence over assertion.** GitHub owns status and conclusion. Completion
alone cannot establish success. Preserve unknown conclusions, distinct titles,
[provider identity](../archived/DASH-3-check-provider-identity.md) and warnings.
Keep the outcome readable without color.

## Feature flow

[GithubChecks](../../../packages/client/src/GithubChecks.tsx) builds the
identity for both layouts. Progress rows already skip a title identical to the
name. Plain rows print every title. Apply one rule to both and compare how
to present completed status alongside its conclusion. Keep shared running
status and provider distinctions visible before opening a report.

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

Capture the duplicate and mixed-provider rows at 405 × 407 and wall size.
Compare the revised wording beside a failed build, then ship the shared
presentation rule with the focused regression.
