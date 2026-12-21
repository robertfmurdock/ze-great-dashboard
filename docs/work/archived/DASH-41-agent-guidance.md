---

area: contributing
review: standard
---

# DASH-41 — Make dashboard guidance easier to use

## Outcome

Contributors can find the rules for a task and explain a shipped change once.

## Trust boundary

A rehearsal must stay isolated even if a command can publish. A fast empty panel
cannot establish how quickly a viewer gets a reading.

## Feature flow

[Agent instructions](../../../AGENTS.md) keep release authority visible and route contributors
to [delivery](../../agents/delivery.md) for publication and [panels](../../agents/panels.md)
for visual review.
[Closeout](../closeout.md) reuses this flow to review the delivered design.

## Evidence

Trace a tarball rehearsal and a populated-panel measurement through the instructions.
Check moved links, compare reading length and verify that specialist rules remain reachable.

## Delivery

Four guidance-only commits marked `[none]`. No deployment or product changes.

## Plan

Complete. Revisit if contributors miss a rule or duplicate a review.

## Execution log

Adopted release and evidence rules and merged the two accounts of the shipped design.
See the [decision record](../../logs/agent-guidance-principles.md#guidance-review-with-coupling--2026-12-21).

Adapted verification cost to the stage report, interface design to Testmints and
last-use cleanup to the full delivery path.

Moved specialist instructions behind one task index. Kept proxy authority, grants
and release decisions visible at the entry point.

The second edit removed repeated card instructions and shortened the review path.

## Closeout review

### Evidence walkthrough

- **Rehearse tarball delivery.** The [commit rules](../../../AGENTS.md#checks-and-commits)
  require isolation and point to the [tarball exception](../../agents/delivery.md#release-rehearsals).
  The [publisher](../../../scripts/publish-packages.mjs#L190) checks the version suffix
  and can publish a missing release. Inspection was sufficient. No publication attempted.
- **Measure a populated panel.** [Release evidence](../../../AGENTS.md#release-evidence)
  requires confirming the workload. An empty panel invalidates the comparison even if
  it renders quickly. [Visual review](../../agents/panels.md#visual-review) identifies
  competing content such as duration and test results.

### Whole-change review

The first split preserved the instructions but still repeated planning and closeout
in the entry point. The second pass leaves those details with their owners. Keep
authority and the release gate visible even for contributors who skip a task guide.

## Result

The entry point fell from 2,868 to 1,310 whitespace-separated words. This measures
the common reading path only. Specialist instructions still exist and the effect on
handoff quality is unknown.
