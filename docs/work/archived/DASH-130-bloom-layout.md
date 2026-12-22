---

area: pipeline-motion
review: design
---

# DASH-130 — Reduce layout work while Bloom advances

## Outcome

Can the frontier and its markers advance with fewer layouts while preserving
their alignment and the readability of nearby check reports?

## Trust boundary

[Evidence over assertion](../../implementation-status.md#product-principles).
Keep estimated progress distinct from status. Preserve the readable timing
and [motion preferences](../../motion-design.md) at every panel size.

## Feature flow

[Bloom](../../../packages/client/src/TelemetryBloomField.tsx) consumes the [native timing](DASH-129-bloom-reconciliation.md) percentage. [Bloom CSS](../../../packages/client/src/TelemetryBloomField.module.css) scales the gradient, translates the edge and moves the anchors within their own lanes. The shared marker still handles decorative motion.

## Evidence

- Use the [paired measurements](../../logs/browser-test-audit.md#next-phase-for-bloom).
  Attribute layouts to each property before changing it. Compare layout,
  style recalculation, paint and frame delivery. Check for work moved to
  oversized layers or extra JavaScript. Transform use alone proves nothing.
- Capture matching narrow and wide panels at early, middle and capped
  progress. Check the frontier against panel width and the marker anchor
  against its inset lane. Preserve border weight, glow, marker proportions,
  reversal and phase through resize. Inspect actual reports alongside motion.
- Reuse [browser geometry and continuity scenarios](../../../e2e/running-animations.spec.ts).
  A deliberately displaced anchor should fail the alignment observation.
  Check reduced motion, pause, unknown and overdue states. If shared marker
  code changes, verify Signal Field as well.

## Delivery

Use `[patch]` for a measured rendering improvement or `[none]` for findings
if the visual or cost comparison fails. Keep the clock fixed during this
experiment. No new suite or permanent benchmark.

## Plan

Complete. See the review below.

## Execution log

See [the paired measurements](../../logs/browser-test-audit.md#next-phase-for-bloom).

## Closeout review

### Test walkthrough

[Bloom catches up](../../../e2e/running-animations.spec.ts#L403) compares the fill and inset marker after a time jump. A 50px offset failed the comparison. [Marker reversal](../../../e2e/running-animations.spec.ts#L451) keeps checking continuous movement. Matched geometry, resize and reduced motion observations are in the audit.

### Whole-change review

Both width and anchor position independently triggered layout. Removing both kept the one-pixel edge intact without changing Signal Field or adding a browser run. Style recalculation remains measurable. The loaded samples cannot establish smoother motion.

## Result

Retain the Bloom-specific transforms. All six moving samples needed one layout each.
