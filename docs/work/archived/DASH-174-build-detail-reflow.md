---

area: remote-panels
review: design
---

# DASH-174 — Can CSS choose where build detail fits?

## Outcome

A viewer resizing a build keeps the first failure, keyboard focus and
live artwork wherever they still fit. The panel can recheck the same
column after a poll without taking it down first.

## Trust boundary

Legibility over decoration. The build owns status and reports. A
publisher knows its own frame contents only. Starting a frame can
send approved data, so hiding a running frame cannot stand in for
withholding it. Keep the existing preview choices and grants intact.

## Feature flow

[BuildRequest](../../../packages/client/src/BuildRequest.tsx) and
[ReadingSlot](../../../packages/client/src/ReadingSlot.tsx) rely on CSS
minimums. [The panel](../../../packages/client/src/build-detail.ts#L30)
checks the column, then the full row and, for eligible transfers, the
compact grid. It checks the first nested report even when the panel
itself fits. The observer retains the applied arrangement across
renders and clears it before measuring with the option disabled.

## Evidence

[Placement trials](../../logs/shape-adaptive-panels-log.md#2026-12-29--build-placement-trials)
compare native wrapping, the report guard and matching browser traces.
The unchanged wide poll went from three attribute writes to zero.
Synchronous layout counts held steady.

## Delivery

`[none]` for a behavior-preserving simplification. The
[DASH-173](DASH-173-contributor-position.md#result) preview choices,
widget eligibility and grants are unchanged.

## Plan

Keep the separate trials. Revisit if the browser can enforce both
full arrangements’ minimums and protect the first report more simply.

## Closeout review

### Test walkthrough

- [Credit block resize](../../../e2e/crew-art.spec.ts#L201) kept one
  lookup, both names, the same iframe and focused Details at 990×768.
  Intrinsic wrapping alone also passed there. The added 125% case
  lost the frame at 1160×720 under wrapping alone. The full row kept
  both credits visible with the same interaction.
- [The failed check](../../../e2e/build-readings.spec.ts#L199) had
  zero viewport intersection at 1280×555 without the report guard.
  With the guard it remained visible. A separate poll with the first
  failure open preserved the viewer’s scroll offset.
- [Installed compact credits](../../../scripts/widget-install/contracts.spec.mjs#L336)
  retain their failure disclosure. The [enlarged 2×4 tile](../../../e2e/crew-art.spec.ts#L651)
  shows a readable warning with no lookup.

### Whole-change review

Unlike [grouped facts](DASH-175-grouped-fact-reflow.md#result), a
wrapped request can admit a frame too narrow for the full row.
The [panel guide](../../agents/panels.md#layout) records that limit.
Do not reuse a fit decision solely because the panel size is unchanged.
A new report can still displace a widget.

## Result

CSS owns each arrangement. The panel still measures fit before
startup. The Chromium traces establish fewer writes in the tested
transitions, with no evidence of a speedup.
