---

area: pipeline
review: design
---

# DASH-161 — Keep the failed check readable beside build facts

## Outcome

A viewer can read the failing check on a 4×4 laptop build with tests.
[DASH-160](../archived/DASH-160-build-panel-blocks.md) exposed a clipped
failure even with no widget. [DASH-162](DASH-162-build-status-fit.md)
separately covers the status word on tall panels.

## Trust boundary

**Legibility over decoration.** Keep the failure visible without shrinking
text, hiding freshness or letting the animation obscure elapsed time.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L204)
groups facts before [checks](../../../packages/client/src/GithubChecks.tsx).
[Styles](../../../packages/client/src/PipelinePanel.module.css) flatten
groups on short panels unless progress is selected. Try wrapping related
facts together while retaining the size-contained signal field in the
main column. Keep checks scrollable within their own bounds.

## Evidence

- Recreate the [4×4 example](../../logs/shape-adaptive-panels-log.md#2026-12-28--build-panel-blocks)
  at 1280 × 720. Before editing, require the whole failed Gradle summary
  inside its clipping ancestors. The observed fraction was 0.493.
  Compare actual visible text and keyboard access after correction.
- Force uniform wrapping to expose timing overlapping activity in the
  signal field. Preserve that field's height and separation. Check runway,
  the completed status band, reduced motion and a pending check arriving.
- Review 1280 × 1440, 1920 × 720 and 1920 × 1440. At the short wide size
  wrapping still clipped content. Keep the check group reachable when
  several reports need scrolling. Document any remaining size limit.

## Delivery

Expected `[patch]` for a verified layout correction. Preserve existing
board inputs, payloads and widget permissions.

## Plan

1. Extend the [real board comparison](../../../e2e/github-checks.spec.ts#L16)
   with the smallest failing case and review paired captures.
2. Correct the grouping rule at its owner. Verify both failure and running
   layouts before closing.
