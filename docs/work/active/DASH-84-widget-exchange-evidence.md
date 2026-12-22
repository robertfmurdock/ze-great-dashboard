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

[Case 49](../../../e2e/widget-requests.spec.ts#L483) changes a manifest in the browser. The
observed checkout path is evidence for routing. [Case
83](../../../e2e/widget-upgrades-pages.spec.ts#L84) uses [a conditional
log](../../../scripts/incident-fixture.mjs#L178) that excludes malformed and anonymous
requests. [Server refusal](../../../packages/server/test/widget-request.test.ts#L833)
independently checks zero fetches.

## Evidence

Show a valid widget POST with an opaque body containing another panel name. Observe the
original destination and unchanged body at the existing route test. Check the initiating path
and binding in Chromium. For a missing bearer prove page approval, 403 and the host and page
warnings. Use the server control for absence of upstream work, or count every attempt before
filtering if claiming that at the fixture.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Keep the server decision at its existing HTTP interface. Remove any redundant denial claim
and make a misrouted request fail for its path. Verify a stray upstream call fails the
independent negative control even with missing credentials. Retain the existing successful
page and 401 recovery controls.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
