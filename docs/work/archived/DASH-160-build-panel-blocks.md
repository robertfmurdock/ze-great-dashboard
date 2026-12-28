---

area: pipeline
review: design
---

# DASH-160 — Define a common block model for build panel composition

## Outcome

Can a teammate predict where a new piece of build evidence will appear
and what will happen when space runs out? Find the simplest rules that
explain the built-in panel first. A widget should be able to follow them.

Show how the rules simplify an ordinary build with no widgets. Identify
a layout decision they remove or clarify. If the current component order
and CSS already suffice, document those rules and skip a new abstraction.

## Trust boundary

**Legibility over decoration.** Keep identity, status, source, timing,
freshness and warnings recognizable as the panel fills. Distinguish
disabled, pending, missing and failed evidence from detail that simply
doesn't fit. A custom presentation must leave authoritative evidence
accessible if it fails. Placement grants no access to data.

## Feature flow

Trace one running build from board selections and incoming evidence
through [PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L204),
[its styles](../../../packages/client/src/PipelinePanel.module.css) and
[PanelFrame](../../../packages/client/src/PanelFrame.tsx) to the viewer.
Start with status, branch and timing, activity and tests, checks and credits.
Which belong together? Which stay fixed? Compare the existing
[contributor fit decision](../../../packages/client/src/ContributorSlot.tsx)
with the way native groups adapt.

For each group, explain in plain language what includes it, where it goes,
when it shares a line or stacks, and which compact or fallback presentation
keeps its meaning. Identify what the panel decides and what the block
can decide locally. Test ordinary document flow before adding measurements
or configuration. Separate the internal layout rules from any controls
a board author actually needs.

## Evidence

- Replay [DASH-42’s sequence](DASH-42-build-panel-layout.md#evidence)
  on the current build and a reversible prototype. Start with no widgets.
  Add tests and checks separately, then together. Hold the board fixed as
  a long activity ends, checks arrive and a run fails. Compare neighboring
  panels for displaced anchors, gaps, clipping and lost keyboard focus.
- Vary available width and height independently. Compare compact laptop
  and wide wall layouts, then equal panel sizes at the same density
  [across screens](DASH-98-panel-layout-consistency.md#result).
  Include explicit text scaling and reduced motion. Check visible bounds
  and reading order. Show RoB paired captures of the hardest case.
- Try the decorated crew beside and below native evidence. Compare adding
  a block with replacing the presentation of an existing group. Break the
  presenter and shrink the panel. Where does the plain detail go? Which
  arrangements still let a keyboard user reach it?
- Apply the same rules to an independent incident block. Reproduce the
  [warning that left 14 px](../../logs/remote-panels.md#where-the-answer-disappeared).
  Check that the warning, Details and actual reading fit together or the
  host explains the omission. A fitting outer rectangle alone is insufficient.

## Delivery

Design investigation `[none]`. Use temporary browser fixtures. Preserve
current boards, grants and runtime behavior. Review layout examples and
replacement boundaries with RoB before proposing a public contract.

## Execution log

The [board comparisons](../../logs/shape-adaptive-panels-log.md#2026-12-28--build-panel-blocks)
found two native gaps and a limit on side-by-side placement. Removed
the disposable probes after review. No production or configuration changes.

## Closeout review

### Evidence walkthrough

- A failed check became fully visible when related facts wrapped. The
  same change applied indiscriminately pushed elapsed time into activity.
  [DASH-161](../active/DASH-161-build-facts-fit.md) keeps those cases together.
- Equal panels disagreed on showing the status word even though it fit.
  [DASH-162](../active/DASH-162-build-status-fit.md) isolates this threshold.
- The crew fit beside a short warning. Removing the plain action lost
  keyboard access after resize. An incident warning could fit while its
  frame was clipped. The probes established layout constraints, leaving
  authorization and live session behavior to the widget cards.

### Whole-change review

The existing component order expresses the intended reading order. A new
registry or board layout language would duplicate it. Decouple fact wrapping
from which reports are selected. Reserve measurement for content that
cannot participate in intrinsic sizing, especially external frames.

## Result

Recommend these rules for owner review.

1. The host anchors identity, status, source and warnings. Branch, timing
   and age belong together. Running activity and available tests form
   the next group. Omit empty groups. Let short facts wrap within a group.
   Keep the signal field in the main column and runway on its own line.
2. Checks own their context, scrolling and disclosure. Give them a full
   line by default. Keep missing and failed evidence visible. A block can
   choose compact detail locally without reordering its neighbors.
3. A widget can supply a presentation within a block. Retain host access
   to native detail. Start stacked, share a line only if both groups fit,
   and measure the usable frame after host controls and warnings.
   [Decorative readings](../active/DASH-158-build-widget-readings.md)
   can yield to plain detail. For [independent data](../active/DASH-159-build-widget-requests.md)
   disclose insufficient space. Neither placement implies a grant.

Revisit configurable ordering or replacement if a concrete example needs
it and preserves access to the authoritative reading.
