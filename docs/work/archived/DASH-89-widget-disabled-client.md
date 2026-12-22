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

[Environment parsing](../../../packages/shared/src/client-env.ts#L56)
leaves prerelease optional. [Mode selection](../../../packages/shared/src/dashboard-mode.ts#L19)
requires true for both the [remote renderer](../../../packages/client/src/widget-presentation.tsx#L19)
and [request panel](../../../packages/client/src/WidgetRequestPanel.tsx#L74).
[App tests](../../../packages/client/test/App.test.tsx#L59) render both
example inputs. [Chromium](../../../e2e/remote-panel.spec.ts#L146) observes
network activity across both launch paths on one board.

## Evidence

Arrange actual old board inputs in the client project. Keep host evidence, disabled status
per panel and absence of widget controls or launch. Retain a URL-driven browser witness for
the mode decision and real request counters through settled rendering for distinct launch
paths. Confirm missing and false modes share the same path before folding a browser row.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Combine 8, 9 and 35 into a single browser witness with two
client-level inputs. Preserve the separate server rollback in 10.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

Loaded the preview checkout and orders panels through the board API and
added them beside an accepted remote reading. Kept the enabling URL query
on the explicitly disabled board.

## Result

Three disabled board starts became one. Both disabled inputs now run
in the existing client project. No production change.

## Closeout review

### Test walkthrough

The App cases parse the missing and false inputs and render the release
and incident examples. Check host evidence, both disabled notices and no
widget controls or iframe. Defaulting the missing input to enabled broke
only that case. In Chromium a deliberate policy fetch left the UI disabled
but failed the contact assertion.

### Whole-change review

Both modes use the same renderer decision. The packaged case checks the
query cannot enable widgets. Listen through the visible reading and all
three panel alerts for frame, exchange, policy and module requests. The
browser covers transient contact during this interval, while the client
checks final composition. The open-client rollback still reloads a real
frame against the disabled server.
