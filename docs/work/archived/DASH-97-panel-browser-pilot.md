---

area: test-architecture
review: design
---

# DASH-97 — Does a phone layout check need a polling board?

## Outcome

Decide whether a production panel with supplied readings is a simpler
Chromium fixture for layout tests. Use one timed pilot before changing a family.

## Trust boundary

A component can receive ideal inputs even if the board never supplies them.
A recreated sizing box could pass while the actual grid clips content. A
special bundle may cost more to build and maintain than isolated board starts.

## Feature flow

[Polling and rendering](../../../packages/client/test/test-direction-polling.test.tsx)
have separate examples. [App](../../../packages/client/src/App.tsx#L148) passes
direction per panel and supplies the surrounding controls. [The touch case](../../../e2e/board-interactions.spec.ts#L174)
retains that handoff and the grid sized by the header and footer.

## Evidence

Compare identical production styles, panel container, viewport sizes, font
geometry, chart visibility and tooltip bounds. Break the App prop handoff,
then break phone fit independently. Both must fail in the proposed set.
Measure cold preparation and repeated phase costs in the existing worker
against the clock-controlled baseline. Count extra fixtures as costs.

## Delivery

`[none]` Reversible experiment inside existing Playwright discovery. No
production test seam, new browser runner or parallel verification path.

## Plan

Complete. Keep this case on the packaged board with the controlled clock.
A smaller rendering fixture would need a different question, such as fit within
a known slot independent of the space the board allocates.

## Execution log

The [independent review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
challenged the assumption that even a controlled poll belongs in layout setup.

One worker ran clock, panel, seed, seed, clock, panel, panel, seed, clock,
clock, seed, panel in fresh touch contexts with reduced motion. See
[measurements](../../logs/browser-test-audit.md#what-a-standalone-panel-left-out).
The standalone entry used the real renderer and CSS with a classified
direction. The other alternative supplied the earlier observation through
browser memory before the first current poll.

## Result

Reject both alternatives here. Header and footer removal changed the grid.
Seeding memory matched geometry but created extra setup for uncertain savings.
Removed the temporary bundle and cases.

## Closeout review

### Evidence walkthrough

The wall grid changed from 1888 × 886 to 1888 × 1048. The count stayed
408 × 46 with a 37.8px font. Phone count size stayed 134 × 22 at 17.28px.
The 320 × 150 tooltip moved up 72px. Both examples could pass a width
check while measuring different available space.

Removing the direction prop left 18 App and polling examples green. On
a diagnostic board the same omission still showed 120 tests but failed
the chart assertion. A 410px tooltip failed the existing horizontal
check. Moving it up 200px passed. Requiring full viewport intersection
caught both faults (82% and 57% visible). Restored both client and
packaged checks.

### Whole-change review

The [phone case](../../../e2e/board-interactions.spec.ts) now checks both
axes with one native assertion. The board remains the witness for sizing
and composition. [Testing guidance](../../agents/testing.md) now calls for
checking both before reducing a fixture. No new test, runner or runtime
interface remains.
