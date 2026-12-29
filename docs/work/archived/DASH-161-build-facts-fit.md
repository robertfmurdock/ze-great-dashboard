---

area: pipeline
review: design
---

# DASH-161 — Keep the failed check readable beside build facts

## Outcome

A viewer can read the failing check on a 4×4 laptop build with tests.
[DASH-160](DASH-160-build-panel-blocks.md) exposed a clipped
failure even with no widget. [DASH-162](../archived/DASH-162-build-status-fit.md)
separately covers the status word on tall panels.

## Trust boundary

**Legibility over decoration.** Keep the failure visible without shrinking
text, hiding freshness or letting the animation obscure elapsed time.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L204)
groups facts before [checks](../../../packages/client/src/GithubChecks.tsx).
When checks are displayed [the evidence group](../../../packages/client/src/PipelinePanel.tsx#L212)
now enables wrapping of related facts, independent of progress selection.
[Short wide panels](../../../packages/client/src/PipelinePanel.module.css#L151)
put timing next to status and leave full width for activity, tests and
checks. Inline animations and shallow layouts keep their own arrangement.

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

## Closeout review

### Test walkthrough

[The 4×4 regression](../../../e2e/github-checks.spec.ts#L126) opens a
real board with a completed build, tests and a failing check. Without
progress selection only 49.3% of the summary intersected the viewport
at 1280 × 720 and none at 1920 × 720. The new examples require the entire
summary, duration and test count. Wrapping alone still failed on the wider
screen. The [alignment check](../../../e2e/github-checks.spec.ts#L16)
used taller panels and allowed partial intersection, so it missed both.

### Whole-change review

[Rendered comparisons](../../logs/shape-adaptive-panels-log.md#2026-12-28--short-builds-with-checks)
verified keyboard access, native anchors and the running field exception.
No change to collection, disclosure or type size. The examples cover
one failed report and do not guarantee room for every running detail.

The [running resize examples](../../../e2e/build-readings.spec.ts#L325)
now select runway, orbit and radial explicitly. A random choice had
hidden [three clipping cases](../../logs/shape-adaptive-panels-log.md#running-clocks-on-short-builds).
Each example requires both the full clock and the full first failure
after the decorative reading leaves.

## Result

Both short panels show the failed Gradle summary in full, with timing and
tests intact. Revisit when a real board needs more simultaneous evidence
than its scrollable report area can accommodate.
