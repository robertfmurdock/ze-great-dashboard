---

area: test-architecture
review: standard
---

# DASH-84 — Separate route selection from reasons for refusing a request

## Outcome

Make the packaged checks say exactly which authority or transport behavior they prove.

## Trust boundary

A client-only package change also invalidates its grant. A log of authenticated successes
cannot detect all unwanted requests.

## Feature flow

The host [builds a POST](../../../packages/client/src/WidgetRequestPanel.tsx#L151)
from the panel ID, package binding and opaque body. [Case 49](../../../e2e/widget-requests.spec.ts#L478)
observes that POST in Chromium. The [server route](../../../packages/server/test/widget-request.test.ts#L566)
selects the approved destination. [Case 83](../../../e2e/widget-upgrades-pages.spec.ts#L101)
observes approval to load the page, a 403 on exchange and both warnings.
[The server check](../../../packages/server/test/widget-request.test.ts#L848)
owns the zero-upstream assertion.

## Evidence

Show a valid widget POST with an opaque body containing another panel name. Observe the
original destination and unchanged body at the existing route test. Check the initiating path
and binding in Chromium. For a missing bearer prove page approval, 403 and the host and page
warnings. Use the server control for absence of upstream work, or count every attempt before
filtering if claiming that at the fixture.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Kept routing, grant enforcement and viewer feedback at their
existing interfaces.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

Review found the second panel originally pointed to the same destination.
Gave it a distinct approved endpoint in the successful HTTP test. The same
test now checks exact forwarding including surrounding whitespace.

## Result

The browser proves which POST the panel sends even when the widget body
names another panel. The server independently proves where an admitted
request goes and when no upstream call is possible. No new board starts.

## Closeout review

### Test walkthrough

- 49. The panel ID, resource and body name differ. Routing to orders
      failed the checkout path check. The stubbed exchange replies successfully
      so a grant refusal cannot satisfy the test.
- Switching to the other admitted route and binding still returned 200.
  The destination assertion caught the change. The credential check remains.
- 83. Supplying a bearer yielded 200 and failed the expected 403. The
      approved page, host error and page error remain visible checks. The
      adjacent recovery case still observes the authenticated 401 and 200.
- Injecting a fetch into the missing-bearer test double broke both zero-call
  assertions, including the inherited property case.

### Whole-change review

The incident fixture logs authenticated requests only. Removed its empty-log
check from 83. The direct server spy sees even a malformed request.
Reused the existing module and dashboard fixtures. No authorization change.
