---

area: test-architecture
review: standard
---

# DASH-89 — Move disabled renderer variations to the client boundary

## Outcome

Test disabled and missing mode semantics through client composition and keep browser
witnesses for premature contact.

## Trust boundary

Absence of an iframe after rendering cannot rule out transient network activity. Disabled and
absent public configuration can reach the client by different paths.

## Feature flow

[Remote cases 8–9](../../../e2e/remote-panel.spec.ts#L168) use the same enabling URL query.
[Case 35](../../../e2e/widget-motion.spec.ts#L183) reads a preview board, then counts
disabled messages and final frames. Compare the [App
fixture](../../../packages/client/test/App.test.tsx#L31) and [warning
tests](../../../packages/client/test/BoardWarnings.test.tsx#L29).

## Evidence

Arrange actual old board inputs in the client project. Keep host evidence, disabled status
per panel and absence of widget controls or launch. Retain a URL-driven browser witness for
the mode decision and real request counters through settled rendering for distinct launch
paths. Confirm missing and false modes share the same path before folding a browser row.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Let missing mode enable a widget and separately initiate a premature contact as controls.
Move 35 if its full claim survives, reuse any distinct browser network witness. Keep 10 for
server rollback. Compare suite and fixture cost before removing registrations.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
