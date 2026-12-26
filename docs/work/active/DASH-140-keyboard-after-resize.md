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

In the [keyboard example](../../../e2e/contributors.spec.ts#L430), arrange
the real 4×4 board with a long co-author. Observe the named credit in the
frame, shrink the viewport from 1280×720 to 1280×480 and await withdrawal.
Exercise Enter on Head commit. Verify the full host text and existing
failed-run evidence. Keep the [resize example](../../../e2e/contributors.spec.ts#L416)
responsible for withdrawal itself.

## Evidence

The [trial](../../logs/browser-test-audit.md#which-setup-earned-its-cost)
found both heights were 720 and the frame was still present. Prove that
skipping the shrink fails the intended observation. Check that shortening
the host detail while preserving the complete frame credit fails the text
assertion. Restore both and run the two examples individually and together.
A visible text node alone cannot establish that every glyph fits.

## Delivery

`[none]` for the existing browser test. No additional board launches.

## Plan

1. Make the change of size and loss of the frame observable in the
   existing keyboard example. Check both controls, then the full gate.

## Execution log

Opened from [DASH-137](../archived/DASH-137-test-setup-reuse.md).
