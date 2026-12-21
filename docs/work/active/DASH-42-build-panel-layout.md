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
arranges it inside PanelFrame. Compare the settled layouts first. Decide which
landmarks stay put, how groups expand and when space warrants reflow.
Then check [layout motion](../../motion-design.md) within a configuration.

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

1. The implementer captures the configuration sequence and mixed board with
   `npm run dev`. Mark where viewers have to relocate information or lose
   sight of a failure. Use those observations to sketch and explain the
   proposed visual rules before choosing a layout.
2. Revise the build panel and bring before-and-after views of both the sequence
   and the whole board to design review. Ship the revision and regression
   check together.
