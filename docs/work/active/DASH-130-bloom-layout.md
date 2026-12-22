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

[Bloom CSS](../../../packages/client/src/TelemetryBloomField.module.css)
uses percentage width on the frontier. [Marker CSS](../../../packages/client/src/PhasedProgressMarker.module.css)
positions the anchor with a percentage left offset while the body moves
independently. Isolate these costs using the currently shipped clock.
Hold [native timing](../archived/DASH-129-bloom-reconciliation.md) fixed for both measurements.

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

1. Establish the current baseline and temporarily hold each moving property
   still to locate layout work. Exclude stationary samples from speed claims.
2. Trial a transform on the costly element first. Keep the decorative
   movement independent of the progress position. Compare the complete
   moving panel and retain only a repeatable reduction with equivalent visuals.
3. Remove probes and record the result, including any interaction with
   clock changes already shipped.

## Execution log

Starting evidence comes from [the original Bloom trial](../../logs/browser-test-audit.md#can-the-browser-own-progress).
