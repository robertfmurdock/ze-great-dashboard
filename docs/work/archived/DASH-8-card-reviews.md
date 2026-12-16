---

area: work-cards
review: standard
---

# DASH-8 — Make the final card review trace the feature into its tests

## Outcome

A reviewer can follow one user decision across all slices, find the assertions that
protect it and see what the final review changed.

## Trust boundary

A plausible diagram can hide a missing handoff. A passing suite can be cited for a
claim it never exercises. Keep simulated releases distinct from public observations.

## Feature flow

[Contributor instructions](../../../AGENTS.md) → [card guide](../README.md) →
living plan and flow → review of the accumulated change → linked examples and limits.

## Evidence

Try the workflow on a small archived fix and an open multi-commit feature. Look up each
walkthrough by heading, follow the links and compare the claims with the assertions.
Try to establish public availability from the packaged widget test. Identify exactly
where that inference breaks.

## Delivery

`[none]` for contributor guidance and worked reviews. No new CLI requirements or
consumer changes.

## Plan

Complete. The guide now includes worked examples of planning and review.

## Execution log

- The original example linked a component file and left the route scenario unnamed.
  DASH-7 still asked who would provide a frame already delivered by DASH-6.
- Added separate design and test passes. The small example needed only a sentence
  for its flow. The remote panel needed a diagram separating host and widget claims.
- Following the package assertions exposed the missing public observation. Verified
  the live release, then reconciled the slot plan and implementation status.

## Result

Contributors can follow [a small fix](DASH-1-missing-checks.md) and
[a multi-commit feature](DASH-6-remote-panel.md) through their actual checks.
The process depends on reviewers reading assertions. No automated check judges
whether a scenario supports the prose.

## Closeout review

### Component map

[AGENTS.md](../../../AGENTS.md) triggers the review. The [card guide](../README.md)
owns the living plan and handoff. The [review procedure](../closeout.md) owns the
final pass. Existing Markdown headings support targeted lookup without a CLI change.

### Evidence walkthrough

- Retrieve [DASH-1’s Test walkthrough](DASH-1-missing-checks.md#test-walkthrough)
  with the section command. The linked component assertion locates the warning.
  The packaged browser fixture supplies an empty list, so attributing that proof
  to the browser would fail review.
- Compare [DASH-6’s walkthrough](DASH-6-remote-panel.md#test-walkthrough) with
  [its result](DASH-6-remote-panel.md#result). The test intercepts the module request
  and the tarball check compares files. Neither can detect an unavailable public URL.
  A separate browser observation answers that question.

### Whole-change review

Kept the trigger short and the procedure in one place. Reused the existing historical
logs for detailed findings. Reading the examples exposed two different evidence limits
and a [stale dependency](../archived/DASH-7-pipeline-contributors.md#plan).
The revised guide asks reviewers to update affected plans as capabilities land.
