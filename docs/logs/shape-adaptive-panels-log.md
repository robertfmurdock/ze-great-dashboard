# Shape-adaptive panel composition log

Recorded 2026-09-03 after the portrait-panel composition slice reached a meaningful completion point.

The live board exposed a gap between the stated density contract and its actual presentation: a
one-column portrait pipeline panel retained every line of prose until it clipped. The browser test
only proved containment, so it did not protect whether the resulting card could be scanned.

Panels now choose their composition from their rendered shape without a new board field. Narrow
portrait cells use a vertical identity rail; wide shallow cells retain scan rows; regular cards
stack their evidence; and narrow short cells use compact evidence. `density` remains a content
budget preference, not an opt-in required to avoid broken composition.

The compact form preserves the dashboard's central accessibility rule: statuses visibly retain both
a glyph and readable label. Secondary evidence may become a glyph and a short value; its full text
remains in the accessibility tree and its existing title. Pull-request health keeps its distinct
three-anchor scan path, with the vertical rail alongside rather than replacing its centered status.

Browser coverage now exercises portrait pipeline, grouped HTTP-value, pull-request-health, and
animation-demo panels. The original pull-request test caught the first rail implementation moving
the centered status upward; its revised geometry assertion protects the intended rail-plus-centered
status relationship. The repository gate passed.

### Follow-up: explicit composition slots

The first implementation let shared frame CSS recognize panel-local child classes. That was an
unacceptable boundary: layout ownership should not depend on a renderer's implementation class
names, and CSS Modules make that coupling especially brittle. `PanelEvidence` is now the stable
ordinary-evidence slot, while the existing named status/evidence anchors retain their role for the
pull-request tile. The frame owns shape geometry; each renderer explicitly declares what occupies
it.

Compact metadata is likewise an explicit presentation choice: a renderer selects either a short
visual value or glyph-only evidence. This replaces the ambiguous empty-value convention while
keeping the full value accessible. No board schema, server contract, or dependency changed.

## 2026-12-22 — When the test count gains a chart

For DASH-98 a temporary Chromium probe reused the [100 to 120 readings](../../e2e/board-interactions.spec.ts#L130)
on the production grid with reduced motion. At default density, eight rows and
four, three and two columns respectively, 1198 × 715, 1592 × 732 and 2380 × 742
reproduced the 378 × 360 panel within half a CSS pixel. Only the first showed
the chart. All three kept the count and change on one line.

At three columns and 732px viewport height, widening from 1598 to 1600px
took the content from 351.9 to 352.4px. Two decisions change together at
22rem. The [text scale](../../packages/client/src/PanelFrame.module.css#L264)
raised the count from 27.6 to 34.6px while the [chart](../../packages/client/src/TestDirectionSummary.module.css#L58)
appeared on its own line. The button grew from 33 to 83px tall. The chart
and observation age below it remained fully visible in the 360px panel.
Setting `density: compact` at those same sizes left over 367px inside the panel and kept the
chart on the first line both times. Changing only the chart cutoff would
leave the jump in text size.

At 1366 × 768 (four columns, auto and compact) and 1920 × 1080 (full width,
auto), count, change and chart fit one line. At 360 × 900 the 328 × 96
phone panel kept the count and change with no chart. In all cases the
button contents stayed inside the panel and tapping it opened an explanation
fully inside the viewport. These checks establish fit for this reading.
They cannot establish readability at a particular viewing distance.
