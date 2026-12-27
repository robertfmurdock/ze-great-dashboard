---

area: test-architecture
review: standard
---

# DASH-140 — Prove keyboard access to long credits after the contributor frame disappears

## Outcome

A maintainer can tell whether a keyboard user still has the full co-author
name when a panel loses space for its decorative crew.

## Trust boundary

[Legibility](../../implementation-status.md#product-principles) depends on
the host's own plain text. The frame can disappear. The contributor
module cannot establish that the host retained the credits.

## Feature flow

The 4×4 pipeline panel starts at 1280×720 with the full co-author name
in the contributor frame. At 1280×480 the frame disappears. Enter on
[Head commit](../../../packages/client/src/PipelinePanel.tsx#L305)
opens the host's own popover with the complete credit.

## Evidence

The [original trial](../../logs/browser-test-audit.md#which-setup-earned-its-cost)
found both heights were 720 and the frame was still present. The
[controls](../../logs/browser-test-audit.md#keyboard-detail-after-frame-withdrawal)
separate frame withdrawal, keyboard activation and complete text.

## Delivery

`[none]` for the existing browser test. No additional board launches.

## Plan

Complete. Keep resize and Enter independently runnable.

## Execution log

Opened from [DASH-137](DASH-137-test-setup-reuse.md).

## Closeout review

### Test walkthrough

[withdraws the frame when resizing leaves too little room](../../../e2e/contributors.spec.ts#L416)
exercises the resize and checks frame removal. In
[keyboard detail preserves long credits after resize](../../../e2e/contributors.spec.ts#L430)
that removal is a precondition. Setup awaits the exact named image and
then frame detachment. After Enter, the full co-author line must be
visible alongside the [failed run evidence](../../../e2e/contributors.spec.ts#L150).

### Whole-change review

The existing keyboard example now establishes both sides of the
transition on one page. Keeping separate pages lets a broken withdrawal
fail directly in the resize example. Visibility of the exact paragraph
cannot establish that every glyph fits or that Tab reaches the opener.

## Result

Both examples passed individually and together after restoring all faults.
No change to product behavior or the number of board launches.
