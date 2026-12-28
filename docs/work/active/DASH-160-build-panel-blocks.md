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

- Replay [DASH-42’s sequence](../archived/DASH-42-build-panel-layout.md#evidence)
  on the current build and a reversible prototype. Start with no widgets.
  Add tests and checks separately, then together. Hold the board fixed as
  a long activity ends, checks arrive and a run fails. Compare neighboring
  panels for displaced anchors, gaps, clipping and lost keyboard focus.
- Vary available width and height independently. Compare compact laptop
  and wide wall layouts, then equal panel sizes at the same density
  [across screens](../archived/DASH-98-panel-layout-consistency.md#result).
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

## Plan

1. Map existing decisions and capture the native baseline. Write down
   the fewest rules that explain it and identify the first exception.
2. Try the smallest change that resolves that exception. Compare built-in
   panels first, then exercise both widget examples. Record counterexamples
   and which choices need owner review.
3. Publish the recommended rules and tradeoffs. Open implementation work
   for demonstrated native changes. Update [DASH-158](DASH-158-build-widget-readings.md)
   and [DASH-159](DASH-159-build-widget-requests.md) with the agreed examples.
   Leave each widget’s data and lifecycle decisions on its own card.
