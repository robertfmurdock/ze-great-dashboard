---

area: github-checks
review: owner
---

# DASH-36 — Read expanded check details without scrolling sideways

## Outcome

Opening the Gradle arrow on ze-great-tools-build should immediately reveal
the reported task. In the expanded screenshot at 8:18 against an 8:14 estimate,
both scrollbars appear. The horizontal bar cuts across “### Running now”
and the visible area mostly repeats the provider and status.

## Trust boundary

Follow [legibility over decoration](../../implementation-status.md#product-principles).
Keep the complete report reachable as inert text, including long unbroken paths.
Hiding overflow could conceal a failure or the end of a task name. Preserve
the check's identity, attribution and warnings.

## Feature flow

The viewer opens Gradle to trade the two-line preview for the full report.
The checks region scrolls vertically inside the running build. The viewer
can press End to reach the final line and Enter on the still-focused
disclosure to restore the [preview](DASH-35-running-task-legibility.md#result).

## Evidence

- Recreate the 405 × 407 px panel on a 1700 × 1440 board with visible
  scrollbars. Click the arrow. Check the first task is fully visible before
  scrolling and the report fits horizontally even when the vertical bar takes
  space. A wide panel or overlay scrollbars alone can miss this.
- Extend the [browser replay](../../../e2e/github-checks.spec.ts) with a long
  multiline report including a long task path and a distinctive last line.
  Open by keyboard, reach the end by scrolling vertically and close again.
  Verify the path wraps without clipping and the board stays in place.
  Finding the last line in the DOM alone cannot prove it is reachable.

## Delivery

`[patch]` client layout and interaction. No changes to GitHub requests or board input.

## Plan

Accepted on 2026-12-19 after review of the recording and expanded view.

## Result

In d3fb028 the first task fits above the overrun warning without sideways
scrolling. The [replay](../../../e2e/github-checks.spec.ts#L274) uses a
405 × 407 panel at 8:37 against an 8:14 estimate. The original open capture
was at 8:18. Both are overdue. Longer names and additional warnings can
still require vertical scrolling.

## Execution log

Rob's expanded screenshot shows both scrollbars. The later folded view at
8:37 shows the same check with the arrow pointing right and no scrollbars.

At 405 × 407, native Chromium with a 15 px scrollbar measured 9 px of
horizontal overflow and the first task below the visible region. Rotating
the arrow extended its box past the right edge. Even setting its width and
line height to 1em left 3 px of overflow. A downward glyph removed it.
The open row now gives the preview's space to the report.

## Closeout review

### Component map

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L239) passes the
selected progress names and existing check evidence to
[GithubChecks](../../../packages/client/src/GithubChecks.tsx). It still owns
attribution, warnings and literal report text. The [styles](../../../packages/client/src/GithubChecks.module.css#L34)
use native disclosure state to hide only the open row's preview and switch
the arrow. The checks region retains scrolling. No fetch, selection or
configuration decision changed.

### Test walkthrough

- [opens the full report and attribution by tapping the activity itself](../../../packages/client/test/GithubChecks.test.tsx#L127)
  checks the complete text, provider, time and link. Review removed a DOM-only
  expectation that treated the hidden preview as accessible after opening.
- [opens Gradle with the first task in view and wraps the long path](../../../e2e/github-checks.spec.ts#L274)
  checks panel size, the accessible preview's removal, horizontal overflow
  and text ranges. The original layout failed visibility and width. Forcing
  the duplicate preview back exposed one accessible note instead of zero.
- [scrolls to the final Gradle line with End](../../../e2e/github-checks.spec.ts#L304)
  compares the line before and after the keypress. Home left it offscreen.
- [returns to the focused Gradle preview after reading the report](../../../e2e/github-checks.spec.ts#L320)
  closes from the bottom and checks focus, preview content, task visibility
  and panel position. Keeping the preview hidden failed the accessible query.

### Whole-change review

Earlier native Chromium measurements showed zero horizontal overflow with
a visible 15 px scrollbar after the fix. Docker forces hidden scrollbars,
so the closeout replay reserved 15 px and verified open, scrolled and
folded views with the timing warning in place. The [three-row replay](../../../e2e/github-checks.spec.ts#L346)
at 1366 and 2560 px showed the folded rows beside tests and timing.
[keeps the delay warning beside retained reports](../../../e2e/github-checks.spec.ts#L709)
and [replaces both reports when the check read fails](../../../e2e/github-checks.spec.ts#L726)
showed the failed workflow with retained and unavailable evidence respectively.
Native disclosure already owns keyboard behavior and focus. No additional
state or layout refactor was needed.
