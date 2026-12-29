---

area: pipeline
review: design
---

# DASH-162 — Preserve the status word at equal build panel sizes

## Outcome

A viewer comparing equally sized panels with the same density sees the
status word alongside its glyph when both fit. Apply [DASH-98](../archived/DASH-98-panel-layout-consistency.md#result)
to the [build comparison](../../logs/shape-adaptive-panels-log.md#2026-12-28--build-panel-blocks).
[DASH-161](../archived/DASH-161-build-facts-fit.md) covers short panels with clipped checks.

## Trust boundary

**Legibility over decoration.** Preserve explicit text scaling, accessible
labels and compact treatments where the word genuinely cannot fit.

## Feature flow

The viewport changes panel insets. [PipelinePanel](../../../packages/client/src/PipelinePanel.module.css#L147)
now reveals the [status word](../../../packages/client/src/PanelFrame.tsx#L97)
above 15rem of inner width and at least 10rem of height, independently
of the wide layout at 22rem.

## Evidence

- Compare the same failed Checkout build with tests and one Gradle check
  at 1198 × 715 (4×8) and 1592 × 732 (3×8). Measure both outer panels at
  378 × 360 CSS px within half a pixel. Inspect the visible word and glyph.
  Accessibility text alone already passes in the failing case.
- Reveal only the word to verify room. Check source and contributor
  controls, a longer status, explicit 125% root font size and a genuinely
  narrow portrait panel. Confirm no loss of neighboring evidence.

## Delivery

Expected `[patch]` for a visible correction. Keep density and board
configuration semantics intact.

## Closeout review

### Test walkthrough

[Two Testmints cases](../../../e2e/github-checks.spec.ts#L125) open the
same failed reading at different grid spans and confirm the actual
rectangles agree within half a pixel of 378 × 360. Before the change the
1592 px example found Failed but its viewport ratio was zero. Both now
require the full glyph and word side by side, plus the complete check
summary. The earlier short-panel example verified the summary alone.

### Whole-change review

[The comparison](../../logs/shape-adaptive-panels-log.md#2026-12-28--room-for-the-build-status-word)
includes a longer label, larger text and both sides of the small-panel
type step. Only the pipeline status word changes. Retain the narrow
fallback and the full text for assistive technology.

## Result

Both measured panels show Failed alongside its glyph. Revisit the compact
boundary if another real allocation loses evidence that fits.
