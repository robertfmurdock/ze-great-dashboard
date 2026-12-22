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
selection. The [plain row](../../../packages/client/src/GithubChecks.tsx#L103)
keeps the result and distinct title together. When a report, event or source
exists, that label opens the supplied details. The [styles](../../../packages/client/src/GithubChecks.module.css)
share the progress chevron and focus cue. Warnings remain outside the rows.

## Evidence

- Recreate the [crowded build](../../../e2e/github-checks.spec.ts#L160) in plain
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

Complete in one presentation patch.

## Result

Both providers fit below the warning in either result order. Opening a long
report can still require scrolling to reach the events and source. The
[operator guide](../../board-configuration.md#preview-selected-check-summaries)
describes the change. Readings, diagnostics and progress selection are unchanged.

## Closeout review

### Test walkthrough

The [plain Gradle cases](../../../e2e/github-checks.spec.ts#L202) saw no
part of the second identity on prior code. They now require both complete
labels and the missing warning in view at 405 × 407. [Enter](../../../e2e/github-checks.spec.ts#L652)
keeps focus and exposes the expected destination. [Touch](../../../e2e/github-checks.spec.ts#L176)
reveals the first task beneath the warning while the sibling stays closed.
The [provider and event cases](../../../packages/client/test/GithubChecks.test.tsx#L177)
failed against the old component when tapping the identity. They check the
selected report, both times and link together, and timing alone. The
[static cases](../../../packages/client/test/GithubChecks.test.tsx#L57)
retain distinct titles without empty disclosures.

### Whole-change review

Compared open and closed rows in packaged Chromium alongside an animated
running build with totals, age and duration and a failed deployment. At
405 × 407 a separate Details line put the second control below the fold.
A full-row target left space for the long provider to wrap below its own
result. The divider separates it from the other provider. Added horizontal
padding after the first focus outline touched the glyph and chevron.
At 620 × 405 each result fits one line. Additional warnings, titles or longer
names can still require scrolling. No change to polling or panel layout was needed.
