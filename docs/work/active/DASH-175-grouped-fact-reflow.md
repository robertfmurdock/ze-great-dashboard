---

area: http-value
review: design
---

# DASH-175 — Keep a failed deployment reading with its source as facts reflow

## Outcome

A viewer comparing four deployed versions can tell which service failed
to report, when it was checked and where to investigate. Establish
whether the current one- and two-column layouts preserve that evidence
when one cell needs more room.

## Trust boundary

Evidence over assertion. [Each endpoint](../../logs/grouped-http-value-facts-log.md)
owns its value, error, observation time and public link. Three current
versions say nothing about the fourth. Keep each warning understandable
without color and attached to the correct label in reading and tab order.

## Feature flow

[GroupedHttpValuePanel](../../../packages/client/src/HttpValuePanel.tsx#L60)
matches observations by fact ID and renders a section per fact in board
order. [The grid](../../../packages/client/src/HttpValuePanel.module.css)
switches to one column at 13rem. The [portrait scenario](../../../e2e/board-layout.spec.ts#L297)
checks four successful cells and counts links. It leaves open whether
a longer failure fits inside its cell or leads to the right source.

## Evidence

Keep API, Web and Docs healthy. Give Worker a distinct observation
time, a public source link and a controlled error envelope, then recover
it on refresh. Exercise the same board in the existing 1×12 portrait
at 2400×1200 and a two-column tile. Resize across 13rem at normal and
125% text. Record actual panel sizes and review the rendered results.

Check the visible warning, time and focused link against Worker’s
bounds and destination. Follow the other links in board order. Show
that clipping the warning inside an otherwise intact cell fails the
check. On recovery the Worker value replaces its warning and the
siblings keep their own evidence. Controlled responses prove rendering,
not live service availability.

## Delivery

Use `[none]` for regression evidence and guidance, `[patch]` for a
reproduced display defect. Preserve the four-fact limit, supported
two-column presentation, polling, configuration and proxy behavior.

## Plan

1. Extend the portrait example with the mixed result. Compare the same
   content in a wider allocation to distinguish a layout loss from an
   allocation that cannot hold the evidence at the chosen text size.
2. If evidence is lost where it fits, reproduce before changing CSS.
   Try intrinsic sizing within the existing grid. If it already works,
   keep the proof and record the limits. Compare the result with
   [build detail](../archived/DASH-173-contributor-position.md#result)
   in the [panel guide](../../agents/panels.md#layout). Identify what
   both panels can express with native CSS and what remains specific
   to each. No shared component is required.
