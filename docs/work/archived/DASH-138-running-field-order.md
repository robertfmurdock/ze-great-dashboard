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

[PanelFrame](../../../packages/client/src/PanelFrame.tsx#L198) renders
the running field beside the panel content. At 1440×900 the
[running board](../../../e2e/running-animations.spec.ts#L138) shows
large Bloom and medium Weather in the same viewport. The
[geometry helper](../../../e2e/client-support.ts#L14) supplies bounds.
A [local assertion](../../../e2e/running-animations.spec.ts#L333)
compares the two layers at each status center in Chromium.

## Evidence

The [layer reversal trial](../../logs/browser-test-audit.md#which-layer-covers-the-status)
records the missed fault, independent controls and verification cost.

## Delivery

`[none]` for browser evidence only. No additional board or product change.

## Plan

Complete. Retain the existing motion, compact layout and framing checks.

## Execution log

Opened from the [December review](../../logs/browser-test-audit.md#december-26-verification-review).
The board fit without scrolling. This let us observe both layers in place.

## Closeout review

### Test walkthrough

[renders panel-scale running fields behind readable content](../../../e2e/running-animations.spec.ts#L138)
arranges running builds and navigates once. During verification,
[Bloom](../../../e2e/running-animations.spec.ts#L159) and
[Weather](../../../e2e/running-animations.spec.ts#L222) must each return
the status before the field in front-to-back order. Raising either field
reversed its pair and failed the named panel. Omitting the field from
hit testing left only the status and failed too.

### Whole-change review

The assertion temporarily enables hit testing on the decorative field,
restoring its inline setting in the same synchronous call even on error.
Both boxes must overlap at the sample point. Filtering to those two
boxes isolates their relative order. It cannot detect another overlay,
measure contrast or prove every frame readable. The visual trial used
opaque backgrounds only to expose which layer won. No captures or style
overrides persist in the suite.

## Result

The browser checks relative order independently of the chosen z-index
values. The focused spec passed with all trial changes removed.
