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

The viewer opens the Gradle disclosure in GithubChecks. Its scrollable region
shares PipelinePanel space with workflow activity, pending tests, animation,
branch, duration and age. Give the opened report enough room to read. Allow
one vertical scroll area for long content. Closing returns to the same build
with the control in reach. Preserve the [two-line preview](../archived/DASH-35-running-task-legibility.md#result)
when the row closes.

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

Reproduce the overflow in a browser before changing layout. Deliver the fix
and regression together. Review open and folded views with Rob at the pictured
size, including motion and the overrun warning.

## Execution log

Rob's expanded screenshot shows both scrollbars. The later folded view at
8:37 shows the same check with the arrow pointing right and no scrollbars.
