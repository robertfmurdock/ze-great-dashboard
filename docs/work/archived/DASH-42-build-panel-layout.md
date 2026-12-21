---

area: pipeline
review: design
---

# DASH-42 — Keep build panels coherent as board authors enable more details

## Outcome

A board author can start with a simple build panel and add one feature at a
time without making teammates relearn where to look. Rob reports that the
layout seems to jump around across configurations. Review and revise the
composition so each addition has an obvious place and related readings stay
together, even when the panel first loads fully populated.

## Design review

What visual rules make a build panel recognizable across configurations?
Use the baseline comparisons to decide how the layout should work.

- **Visual anchors.** Give build identity, status and timing predictable places
  so viewers can find them again at a glance.
- **Information hierarchy.** Make it clear which build needs attention first.
  Group supporting details with the reading they explain.
- **Progressive composition.** Make the simplest panel feel complete in its
  own right. As options are enabled, let related groups grow without leaving
  awkward gaps or crowding out the main reading.
- **Consistency across panels.** Carry the same reading order and visual cues
  across neighboring builds so teammates can scan a whole board.

## Trust boundary

The source owns build status. Keep its glyph and label, branch, source link,
age and any warnings easy to locate without relying on color or motion.
Missing results must stay distinguishable from zero failures. Preserve the
[running task’s legibility](../archived/DASH-35-running-task-legibility.md)
and access to check details as the panel fills.

## Feature flow

The board author selects evidence on a GitHub Actions `pipeline-status`
panel in [board config](../../../packages/shared/src/board-config.ts).
The server reads the configured evidence. [PipelinePanel](../../../packages/client/src/PipelinePanel.tsx)
arranges it inside PanelFrame. The [panel styles](../../../packages/client/src/PipelinePanel.module.css)
group branch, timing and age directly after status. Activity and tests follow.
[GithubChecks](../../../packages/client/src/GithubChecks.tsx) pairs commit and
observation time above the scrollable reports. [Layout motion](../../motion-design.md)
bridges shared elements that still move when status changes.

## Evidence

- Render a side-by-side sequence from real board configurations against the
  same controlled running build, at identical tile dimensions and elapsed time.
  Start with the basic panel. Enable `contributors`, select one check via
  `github_checks.names`, enable `github_checks.progress` for it, then add a
  second check. Also try checks alone so the design works without contributors.
  Repeat with a completed build, adding `test_results` alone and alongside
  contributors and checks. Label each frame with the change. Identify what
  moved, whether the addition needed that space and where the eye lands next.
- Put a basic build, a build with checks and a fully configured build next
  to each other on one board. Show a failure among running and successful
  builds, then move the failure to a different configuration. From the full
  board view, can a teammate quickly name the failing build and compare its
  timing with its neighbors? Check whether the busiest tile draws the eye
  even when another build needs attention.
- Separately, keep the configuration fixed and let evidence arrive or disappear
  across polls. Include test totals when available and check the final result.
- Review at about 405 × 407 px and in a wider wall-board tile. New details
  should appear near their context without making viewers hunt for status or
  shifting unrelated groups back and forth. Check sparse spacing, a long task,
  multiple checks, a warning and the transition to success or failure. Look for
  clipping, overlap and lost focus with running animation and reduced motion.
- Record the most disruptive observed step. Show a focused browser assertion
  catching that regression on the old layout and passing after revision.
  Use relative placement or visibility where possible. Review the full sequence
  visually to judge rhythm and hierarchy, which geometry alone cannot establish.

## Delivery

Expect `[patch]` for a client presentation fix. Keep polling, provider data,
board configuration semantics and other panel layouts unchanged.

## Plan

Closed with the presentation change and browser regression in one patch.

## Execution log

On 2026-12-21, adding a single check switched completed builds out of the
centered status band. Progress then changed how timing wrapped. The running
branch moved down 122 px on the first check. See the
[layout log](../../logs/layout-resolution-log.md#2026-12-21--build-panel-anchors).

## Closeout review

### Test walkthrough

[keeps completed status and timing aligned when one build adds a check](../../../e2e/github-checks.spec.ts#L78)
renders two equal tiles with the same passed build. Only one adds Gradle.
With that check visible, the old status tops differed by 100.3 px in packaged
Chromium. The new status and duration tops match. Earlier tests checked
individual readings in isolation and missed the change between neighbors.

[The overdue task cases](../../../e2e/github-checks.spec.ts#L207) still require
the task, activity, timing and age over a full field. The
[glide and retargeting tests](../../../e2e/running-animations.spec.ts#L844)
use two columns because the old eight-column example now stays still.
The narrower case still exercises motion, interruption, focus and reduced motion.

### Design review

Reviewed schema-validated boards with controlled readings at 1700 × 1440
and 2560 × 1440. In the eight configurations above, the revised status
started 52 and 56 px from the tile top respectively. Branch started at
101 and 107 px. Age wrapped under timing in the smaller tile. Contributors
added a corner action. Checks grew below the reading, progress replaced
the verbose report with its preview and tests occupied the activity row.
On mixed boards the Failed glyph and word moved from Gateway to Billing
on the same scan line. The long Tools task remained secondary. This is
visual judgment without a timed user study.

With the same configuration, checks disappeared, returned alongside 1,248
tests, gained an association warning and finished in failure. Source focus
and status and branch positions held with motion at the smaller size and
reduced motion at the wider size. Review exposed a clipped task under the
warning. Giving checks the full width below the actions kept both names
and the long task visible. Longer reports still scroll.

## Result

Signal tiles with at least 22rem of inner width and 10rem of inner height
show the status word alongside its glyph and align the core readings
regardless of selected details. Smaller tiles keep their compact treatments.
Titles and long values can still wrap. Polling, source data and board inputs
are unchanged.
