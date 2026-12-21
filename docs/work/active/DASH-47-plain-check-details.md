---

area: github-checks
review: design
---

# DASH-47 — Keep both providers’ results in view on a compact build

## Outcome

A teammate looking at two Gradle checks can see which provider failed and
which passed before touching the board. In the [DASH-45 comparison](../archived/DASH-45-check-identity.md#closeout-review),
the first plain row’s start and finish times pushed part of the second
provider’s name below the fold. Give those results a clear visual rhythm
and make it easy to tell where to open each report.

## Trust boundary

**Evidence over assertion.** GitHub supplies each provider’s result and event
times. Keep names, providers, glyphs, result text and distinct titles visible
when collapsed. Keep the commit, check observation and warnings in view so a
partial or stale reading cannot pass for a complete one. [DASH-46](../archived/DASH-46-check-freshness.md)
owns what each clock means. This card owns placement in plain rows.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L279) renders
[GithubChecks](../../../packages/client/src/GithubChecks.tsx) without progress
selection. Today only a report opens under “Check summary”. Group the check’s
start and finish times with its report and source link in one disclosure.
Make details reachable even without report text. Omit empty controls.
Keep progress rows as a visual reference.

## Evidence

- Recreate the [crowded build](../../../e2e/github-checks.spec.ts#L225) in plain
  mode with two completed Gradle checks, reports and both timestamps. Pair
  failure with “Provider” and success with “Build service integration team”.
  At 405 × 407 show the clipping first, then verify both full identities fit
  without scrolling. Repeat with the results reversed.
- In [component tests](../../../packages/client/test/GithubChecks.test.tsx),
  open one row and verify its report, times and source belong to that provider.
  Cover timing alone and a check with no details. Verify keyboard focus and
  tap access in the browser, including a long report and a missing-check warning.
- Compare closed and open rows at 405 × 407 and 620 × 405 beside a failed
  build and a running panel with animation, test totals, age and duration.
  Judge whether wrapped text clearly belongs to its row and whether the
  disclosure is easy to find without competing with the result.

## Delivery

Expect one `[patch]` to plain check presentation and interaction. Preserve
readings, diagnostics, source destinations and progress behavior.

## Plan

Capture the baseline, then render two options side by side. Try making the
identity itself expandable and keeping a separate, quieter details control.
Compare alignment, spacing, type and focus cues at both sizes. Refine the
stronger design and record the tradeoff with the fit and interaction evidence.
