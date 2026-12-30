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

## 2026-12-22 — Making room for a standalone trend

[DASH-133](../work/archived/DASH-133-test-count-chart-fit.md) repeated the
three 378 × 360 comparisons above. The old rule hid the chart at 1592px
and 2380px. All three fit the chart inline at the existing font sizes.
Around 22rem, 1598px kept the trend inline and 1600px let it wrap.
Compact density and a separate 20px root text size at 1592px each
retained the trend and touch explanation.

At the next [type step](../../packages/client/src/PanelFrame.module.css#L270),
the panel gives text a larger share of its space. On a single-column
panel at 3456 × 500 the delta alone needed a second line. At 3500 × 500,
just above 15rem of content width, count and delta shared the first line.
The chart took the next line with the age fully visible below it.
Keep the narrower treatment below that step. The 181px glyph-only panel
on the 2380px wall has no visible count to tap and remains outside this change.

Lowering the width cutoff alone exposed the chart on the short phone.
[Responsive panels](../../packages/client/src/PanelFrame.module.css#L296)
use inline-size containment, so a maximum-height rule never matched.
Require a known height above 10rem to give narrow panels the extra line.

## 2026-12-28 — Build panel blocks

[DASH-160](../work/archived/DASH-160-build-panel-blocks.md) used temporary
Testmints Playwright scenarios on the packaged dashboard with validated
board definitions, routed readings and reversible browser styles.
No new production code or public input.

### When related facts wrap

Use nine 4×4 builds in a 12×12 grid with reduced motion. Start with
a running telemetry bloom, branch main, 65s elapsed, 200s estimate and
activity “Compile the dashboard and check dependencies”. Compare plain,
credits, credits plus Gradle, progress, two reports, tests alone, tests
with progress, signal field and a failed build. The last has no credits,
65s duration, 1,248 tests and one completed Gradle failure with provider
Provider, title Gradle, summary “1248 tests · checking Kotlin” and event
times. Select Gradle without progress.

At 1280 × 720 the failed tile measured 405 × 173. Its check summary
intersected the viewport by only 49.3%. The panel content overflowed by
9 px. Letting both nonempty fact groups use their existing flex wrapping
without waiting for progress selection brought the summary fully into
view. But wrapping the signal field's parent shrank the field from 44 to
16 px and the timing crossed the activity. Exempting that group restored
the original height and separation. The source link kept focus when a
configured check arrived on the failure poll and the long activity ended.

At 1280 × 1440 and 1920 × 1440 those groups already fit. At 1920 × 720
the 619 × 165 failed tile still overflowed by 25 px, down from 70.
[DASH-161](../work/archived/DASH-161-build-facts-fit.md) owns the correction.
A single wrapping rule cannot promise readable content in every rectangle.

### When the word disappears

Use the same failed reading labeled Checkout. With default density, an
eight-row panel measured 378 × 360.25 at 1198 × 715 with four columns,
and 378 × 360.16 at 1592 × 732 with three. The second lost the visible
word Failed. Its larger inset crossed the inner 22rem threshold. Resetting
only the hidden text style showed the word beside the glyph with room
for the other evidence. At 125% root text both outer sizes changed and
both used the compact glyph. The check remained in view. This comparison
motivated [DASH-162](../work/archived/DASH-162-build-status-fit.md).

### When an external block fits

On a 6×8 running panel with tests and a missing Analysis check, put
the existing crew in the second of two equal columns beside checks.
Alex and Sam both fit the 233 px frame at 1280 × 720 and the 371 px
frame at 1920 × 1080. The short warning remained legible. This says
little about lengthy reports. Keep the stacked case as the default.
At 1280 × 480 a 4×4 completed panel withdrew the frame. Enter still
opened Sam's credit. Hiding the built-in button to simulate replacement
removed that keyboard path. A throwing module also left the button usable.

Repeat [the incident probe](remote-panels.md#where-the-answer-disappeared)
with a pinned module in the measured crew row, a controlled reply and
simulated later failure. At 1280 × 720 a 4×4 frame again had 14 px of
width. Stacking the controls let the text fit inside the frame but only
69.6% of the frame was visible. A single “Incidents unavailable · needs
more space” button fit alongside intact build evidence. The stack fit
on a running 6×8 panel and a 4×4 panel at 3840 × 2160. The probe tested
placement after mount. It did not implement startup prevention, focus
restoration, request authority or stale handling.

## 2026-12-28 — Short builds with checks

[DASH-161](../work/archived/DASH-161-build-facts-fit.md) reproduced the
[earlier comparison](#2026-12-28--build-panel-blocks) on a single 4×4
panel at (8, 8). With the larger type on a 1920 × 720 screen, even moving
timing beside status left only 92.5% of the failed summary in view until
the grid released the vertical gaps. Below six lines of panel type, use
that layout for wide checked builds with room beside the glyph. Keep
the existing shallow and inline animation layouts. Both the 405 × 173
and 619 × 165 panels now fit the full summary with no overflow.

On the nine-panel board the failed build kept its identity, status and
source visible at both widths and at 1440 px height. At 1280 × 720 the
signal field still had 44 px of height and its timing cleared activity.
The source kept keyboard focus as activity ended and a check arrived.
On the two-report panel, focusing the last disclosure scrolled 18 and
30 px respectively. Enter retained focus and the full Scan label.
Fractional scroll rounding left under half a pixel of bottom padding
outside the check viewport. The short wide running panel combining a
long activity, tests and progress still exceeded its height by 16 px.
Use a taller allocation when all must be visible together.

## 2026-12-28 — Room for the build status word

[DASH-162](../work/archived/DASH-162-build-status-fit.md) repeated the
[equal-panel example](#when-the-word-disappears) after the check layout
fix. The 1198 px screen gave Failed a 74 × 36 box. At 1592 px the same
word occupied the 1 × 1 clipped box used for assistive text. Revealing
only the word left tests, check report and source action in place.

Keep the wide fact layout at 22rem. Show the word above the existing
[15rem type step](../../packages/client/src/PanelFrame.module.css#L270)
when the inner height reaches 10rem. On a 3500 px screen a one-column
tile had just over 240 px inside. Even Cancelled fit on one line with
the glyph, clear of the contributor button. Just below that step, at
3480 px, the panel used larger type and kept the compact treatment.
At 125% root size the 1198 and 1592 examples still showed Cancelled and
the failed check. A narrow 2210 px one-column portrait tile retained
its glyph, source and contributor action. These are size rules, not a
guarantee for every font or every inset at the new boundary.

### Running clocks on short builds

During [DASH-159](../work/archived/DASH-159-build-widget-requests.md)
the 4×4 resize check intermittently lost part of the first failure.
At 1280 × 720, runway left two thirds visible. Orbit and radial left
none. Removing the widget produced the same results. Signal-field and
telemetry passed either way. Select each affected animation explicitly
when checking geometry.

On short builds with checks and an inline clock, stack branch and age
beside the clock. Keep the size-contained signal field separate. All
five treatments showed the failure with and without a configured reading
in the comparison. The [busy build limit](#2026-12-28--short-builds-with-checks)
still applies when planning space for more evidence.

## 2026-12-29 — Sharing space with build status

On the 6×10 [artwork board](../../boards/crew-art.yaml), the laptop's
616×456 build had both a native button beside Failed and a 594×279
frame below it. The wall had the same duplication. The constrained
rectangle includes the external label, Details and exchange states.
At 1280×720 the ordinary 32em request minimum would leave less than
100 px for the status and facts. Letting failures wrap above the frame
freed enough width for both groups.

The [block comparison](../work/archived/DASH-160-build-panel-blocks.md#result)
predicted that taking away the button would cost keyboard access.
On the proposed preview options `contributor_display: status` and
`detail_placement: beside-status`, RoB replied “Yes, use those two
independent options”. The status opens the reported evidence without a
separate icon. Both choices belong on the panel. Changing the contents
of a reading's `detail_widget` would change what an administrator grants.

At 1280×720 the frame occupied 363×385 beside the status. At 3840×2160
it occupied 1152×1547. At 1024 px wide both still fit. At 990 px the
same frame could take 453×187 below status. At 820 px a 368×46 area
held the warning only. These are measurements for this fixture.

Changing columns inside a ResizeObserver callback sent a loop error
to the widget document on the 990 px transition. The publisher appeared
to have crashed. Handle window resizing before observer delivery and
schedule other column trials on an animation frame. Keep one DOM parent
throughout. The keyboard focus and live credits survived the same resize.

A 1280×555 screen with runway, 1,248 tests and three checks exposed
another limit. The outer block fit but the first failure had zero
intersection with its own scroll region. Reserve the context and first
report at the starting scroll position for both placements. The failure
became fully visible when the reading yielded its space.

At 125% root text size the laptop kept the status disclosure and Details
visible. Chromium's accessibility tree exposed both actions and the
self-reported names after Enter. The narrow panel shortened the warning,
with the full message in Warnings. At 1366 px two stale exchange badges
remained readable in a temporary side-by-side trial. A fixture button
flush against the top of the external document measured 99.85% in view
(about 0.03 px short). Allow padding inside the module. The host cannot
guarantee exact alignment of publisher pixels at every scale.

## 2026-12-29 — Compact build transfers

**Test miss.** The [0.53.0 follow-up](https://github.com/robertfmurdock/ze-great-dashboard/issues/136#issuecomment-8202997867)
showed why changing viewport width alone was insufficient. We tested a
6×10 board cell at laptop size and accepted a warning on smaller screens.
At the same 1280×720 viewport, the installed 2×4 cell measured 195×173.
It showed “Service needs more space” without mounting a frame. Both
ordinary request minimums exceeded the available space before publisher
code could run. Shrinking the portraits could never change that decision.

The [installed pair](../../scripts/widget-install/contracts.spec.mjs)
now assigns one build the reported dimensions and leaves its sibling
large. The compact transfer uses only the status row for the frame.
The title, facts and exchange footer can each use the full width. Two
30 px decoded images fit next to the status action in a 131×44 frame.
A 503 on the independent lookup leaves the shared portraits visible,
with a failure summary and both exchanges available through Details.

For future layout reports, reproduce both the board allocation and
viewport before accepting a screenshot from a different grid. Confirm
that the actual content is visible, including the host warning state.

## 2026-12-29 — CSS sizing for build details

The reading row and the request body now declare their own minimums.
The panel tries a column, a row and, for eligible transfers, a compact
grid with named areas. Explicit trials remain because a nested report
can hide its first result even when the panel fits. A single resize
observer per detail can schedule column trials on the next animation
frame. This supersedes the separate window listener described above.

With a failed lookup, the 6×10 panel stacked at 990 px and used columns
at 1280 and 1920 px. At 125% text the 1280 px laptop still showed the
failure and Details. Resizing the 2×4 fixture from 1280 to 3840 px and
back kept the same iframe, one lookup and keyboard focus on Details.
The compact footer earns its row by exposing failure independently of
the artwork. Keep compact placement limited to transfers with the
status action. The separate contributor button occupies the same edge
as the artwork, and independent requests need their own source evidence.

At 125% text in the laptop's 2×4 tile the frame yielded correctly but
the warning overflowed by 204 px. A container query now keeps “⚠ See
Warnings” visible in the narrow slot. The board still has the full reason.

## 2026-12-29 — Grouped HTTP facts

[DASH-175](../work/archived/DASH-175-grouped-fact-reflow.md#result) exposed
an error in the original portrait evidence. The checks counted links
and measured cell boxes, yet the 183×1006 tile showed only the type
symbol. The frame treated all four readings as secondary. The parent
clipped them to a single pixel. At 233×1006 the two-column layout
showed the readings but let the Worker age cross the cell edge.

Mark the group primary. Lay out the source action beside its heading,
then give values, warnings and wrapping observation times full rows.
On the same 1×12 board at 1200 px high, 2400 and 3000 px wide now show
all four readings with one failed source. At 125% text the 228×959 tile
still stacked at 3000 px. The 283×959 tile showed two columns at 3650 px.
A 183×326 tile needed local scrolling to reach the final source.

The browser can reflow independent facts without a placement trial.
[Build reflow](../work/archived/DASH-174-build-detail-reflow.md) still
has to account for widget startup and the first scrollable report.

## 2026-12-29 — Build placement trials

[DASH-174](../work/archived/DASH-174-build-detail-reflow.md#result)
tried flex wrapping with a 9.5em native block and a 20em request.
At 990×768 the credits wrapped below status. At 1160×720 with 125%
text, size containment left the wrapped request too short. The compact
fallback reported “Widget exceeds its space”. Trying the full row
separately kept both credits in a 528×249 frame. Reserving height on
the flex item also admitted a 368 px full row at 820 px, below the
435 px required by that arrangement. Keep separate minimums.

In the grid, removing the nested report check put the first failure
entirely outside its scroll region at 1280×555. With the guard restored
it remained visible. At 1280×720 the open failure retained its 10 px
scroll offset through a poll.

Two Chromium runs per revision traced the same 6×10 board. A temporary
Playwright probe waited for each panel response and animation frames,
checked Alex and Sam, one lookup, the original frame and focused Details.
It counted layout attribute mutations and synchronous Layout events
with the fit check at the top of the DevTools stack.

| Action                       | Writes before | Writes after | Fit layouts before and after |
| ---------------------------- | ------------: | -----------: | ---------------------------: |
| Unchanged poll at 1280×720   |             3 |            0 |                            1 |
| Shrink to 990×768            |             4 |            3 |                            3 |
| Unchanged poll while stacked |             4 |            4 |                            4 |
| Return to 1280×720           |             2 |            1 |                            1 |

The panel still stacked at 1000 px and used columns at 1010 and 1024 px.
The browser performed the same number of synchronous layouts. These
counts establish fewer DOM writes only. A stacked panel still retries
the column because a poll can change the evidence at the same size.

## 2026-12-29 — Compact transfers above checks

The [DASH-176 comparison](../work/archived/DASH-176-compact-build-checks.md#evidence)
reproduced the missing frame at 2×4 and 5×5. A report used to rule out
the compact trial. Letting it use the remaining grid track kept 12 px of
context and a 24 px first result visible at 2×4. At 5×5 both fit without
scrolling. The full column still wins at 6×5. With the same board, Tab
to the next summary revealed a clipped bottom edge. Adding scroll space
kept the last line and focus visible.

A full-size trial could reset the report offset from 18 px to zero on a
poll. Restoring it once around measurement kept the reader’s place. On a
1280→1920→1280 width round trip, old full-size exchange badges briefly
overflowed the compact footer. Excluding those direct children during
measurement kept the frame and one lookup. Enter on status showed Alex
and Sam. Enter on Details showed both exchanges.

At 125% text the 2×6 portrait fallback initially squeezed checks into a
54 px column beside facts. Stacking them left 167 px and separated the
source and status targets. The 5×5 still showed both portraits with
larger text. Extra running and test facts or missing checks could cost
the 2×4 frame. The native evidence took precedence in each case.

The initial 150% text probe waited for a second widget that could no
longer fit. Waiting for the target report independently exposed a 2×4
fallback with no part of the first failure visible. Reclaiming narrow
panel padding let the context wrap to two lines and left 57 px for the
report. Enlarging the text after both widgets started also kept the
first failure visible. Tab brought the next summary fully into view.
