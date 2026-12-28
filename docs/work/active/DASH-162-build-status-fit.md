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

The viewport changes panel insets. The resulting inner width can cross
the [22rem threshold](../../../packages/client/src/PipelinePanel.module.css)
that reveals the [status text](../../../packages/client/src/PanelFrame.tsx#L97).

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

## Plan

1. Reproduce on the board before changing layout. Show a browser
   assertion detecting the clipped word on the larger screen.
2. Isolate the display rule from unrelated changes to fact grouping.
   Compare both screens and review the compact fallback.
