---

area: remote-panels
review: design
---

# DASH-174 — Can CSS choose where build detail fits?

## Outcome

A viewer resizing a build keeps the first failure, keyboard focus and
live artwork wherever they still fit. Decide which placement trials
the browser can replace while preserving those guarantees.

## Trust boundary

Legibility over decoration. The build owns status and reports. A
publisher knows its own frame contents only. Starting a frame can
send approved data, so hiding a running frame cannot stand in for
withholding it. Keep the existing preview choices and grants intact.

## Feature flow

[BuildRequest](../../../packages/client/src/BuildRequest.tsx) and
[ReadingSlot](../../../packages/client/src/ReadingSlot.tsx) already
declare minimum sizes in CSS. [The panel](../../../packages/client/src/build-detail.ts)
still writes a layout attribute, reads bounds and retries for a column,
a row and eligible compact transfers. Its separate report check protects
a nested scroller. [DASH-173](../archived/DASH-173-contributor-position.md#result)
proved continuity across reflow, leaving the need for each trial open.

## Evidence

- Replay [live resize](../../../e2e/crew-art.spec.ts#L193) from 1280×720
  to 990×768 and back. Keep the same iframe, focused Details and one
  lookup. Compare layout writes and forced layout events in matching
  browser traces on resize and an unchanged poll. Confirm both runs
  actually rendered the same credits.
- At [1280×555](../../../e2e/build-readings.spec.ts#L199), bypass the
  report guard and show whether the first failed check disappears.
  Require full visibility at the start of the report without resetting
  a viewer's scroll position.
- Keep the [installed 2×4 portraits](../../../scripts/widget-install/contracts.spec.mjs#L336)
  and failure disclosure at laptop size. At [125% text](../../../e2e/crew-art.spec.ts#L640)
  keep the warning readable with no lookup. These fixtures establish
  host behavior only.

## Delivery

Use `[none]` for a recorded decision or behavior-preserving simplification.
No board syntax, new layout modes or changes to widget eligibility.

## Plan

1. Capture the [current arrangements](../../logs/shape-adaptive-panels-log.md#2026-12-29--css-sizing-for-build-details).
   Try intrinsic wrapping or a panel container query for the full layouts
   first. Keep DOM order and the frame parent stable.
2. Remove the trials made redundant by the comparison. If CSS loses
   evidence or merely duplicates sizing rules, record the smallest
   counterexample and retain the necessary checks. Document which
   decisions still need script in the [panel guide](../../agents/panels.md#layout).
