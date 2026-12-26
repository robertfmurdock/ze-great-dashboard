---

area: test-architecture
review: standard
---

# DASH-138 — Prove running fields paint behind pipeline evidence

## Outcome

A maintainer can restyle a running panel and tell if the animation now
paints over its status. Keep the existing board and browser invocation.

## Trust boundary

[Legibility](../../implementation-status.md#product-principles) depends on
which layer the viewer sees. A fully intersecting status and a numeric
content z-index can both survive a field moving in front. The
[field ignores pointer events](../../../packages/client/src/RunningField.module.css),
so hit testing alone can also miss the reversal.

## Feature flow

The [running board](../../../e2e/running-animations.spec.ts#L138) renders
large Bloom and medium Weather beside other fields. The
[geometry helper](../../../e2e/client-support.ts#L14) reads the content
layer alone. Replace the two non-auto checks with evidence of paint order
where the field and readable content overlap.

## Evidence

- First raise the field above content without changing its bounds or pointer
  handling. Confirm the reversal visually and record which existing assertions
  still pass. If another check catches it reliably, identify that owner before
  adding evidence.
- Demonstrate the replacement fails on that reversal and passes on restoration
  for both panels. A harmless renumbering preserving order should pass.
  Consider contrasting solid probes inside the real layers at a shared point.
  Preserve their stacking contexts and restore any styles. Avoid a full
  animation snapshot. A layer check cannot establish contrast in every frame.
- Keep the motion, compact layout and framing checks. Run the focused
  spec and full gate and compare verification cost using the
  [testing guide](../../agents/testing.md).

## Delivery

`[none]` for browser evidence only. Keep product styling out of this change.

## Plan

1. Reproduce the gap on the existing board, then deliver the smallest reliable
   observation with the two controls above. Record any remaining visual limits.

## Execution log

Opened from the [December review](../../logs/browser-test-audit.md#december-26-verification-review).
