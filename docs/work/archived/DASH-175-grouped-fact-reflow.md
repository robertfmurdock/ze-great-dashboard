---

area: http-value
review: design
---

# DASH-175 — Keep a failed deployment reading with its source as facts reflow

## Outcome

A viewer comparing four deployed versions can tell which service failed
to report, when it was checked and where to investigate. That evidence stays
together in both one- and two-column layouts.

## Trust boundary

Evidence over assertion. [Each endpoint](../../logs/grouped-http-value-facts-log.md)
owns its value, error, observation time and public link. Three current
versions say nothing about the fourth. Keep each warning understandable
without color and attached to the correct label in reading and tab order.

## Feature flow

[GroupedHttpValuePanel](../../../packages/client/src/HttpValuePanel.tsx#L60)
matches observations by fact ID and renders a section per fact in board
order. The group is primary evidence. [The grid](../../../packages/client/src/HttpValuePanel.module.css)
stacks at 13rem and reserves the heading row for each source. Each
age can wrap independently. The group scrolls within a short panel.

## Evidence

The original portrait check measured cell bounds and counted links
through a clipped parent. [The mixed example](../../../e2e/board-layout.spec.ts#L379)
waits for all four sources. Before the fix, Worker’s warning had zero
intersection in portrait and its age spilled outside its cell in two
columns. Clipping the status alone to one pixel exposed less than 4%
of the glyph. Disabling wrapping lost the age again. Pointing Worker
at Docs broke the keyboard destination check.

[Tab to Docs and back](../../../e2e/board-layout.spec.ts#L404) keeps the
panel identity in view. Clipping the grid instead scrolled the identity
away. [The next poll](../../../e2e/board-layout.spec.ts#L437) restores all
four versions. Hiding the recovered Worker cell lost its version.

## Delivery

`[patch]` for grouped HTTP display. Scalar panels, polling, board input,
proxy authority and the four-source limit are unchanged.

## Plan

Delivered. For [unattended walls](../../board-configuration.md), allocate
enough space for a failure message without scrolling.

## Closeout review

[Rendered comparisons](../../logs/shape-adaptive-panels-log.md#2026-12-29--grouped-http-facts)
cover the 1×12 board, enlarged text and a short tile. Unlike the
[build widget](DASH-173-contributor-position.md#result), each fact is
already a native reading and can stay mounted at any width. The
[panel guide](../../agents/panels.md#layout) records the shared rule.

## Result

A failed reading retains its own time and keyboard source while other
versions remain available. Short tiles may require scrolling to see all
four. Controlled Chromium responses establish presentation only.
