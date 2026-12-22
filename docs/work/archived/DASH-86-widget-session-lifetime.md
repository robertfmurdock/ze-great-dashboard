---

area: test-architecture
review: design
---

# DASH-86 — Check queued readings at the session boundary

## Outcome

Show which reading reaches a busy widget and what happens to pending work when the session
closes.

## Trust boundary

A successful final render can hide an intermediate disclosure. Preserve real window and
origin checks. Do not replace the protocol with a mock of its decisions.

## Feature flow

[startWidget](../../../packages/client/src/widget-session.ts#L112) stores the latest
reading until the receiving frame acknowledges the previous one. The
[push test](../../../e2e/widget-requests.spec.ts#L108) holds the real module callback
open. [Request cancellation](../../../e2e/widget-requests.spec.ts#L290) observes
the original port and a replacement frame. [Contributors](../../../e2e/contributors.spec.ts#L317)
still exercise stale content on a board.

## Evidence

With a real port, withhold an acknowledgement, deliver two distinct updates and release it.
Assert exact payload order including the absence of the superseded reading. Close during
pending work in a separate scenario. Confirm abort and no late delivery with a completion
signal. Retain a real browser handshake and visible evidence.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. The existing packaged frame and exchange parameter expose both boundaries.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

The real browser drops messages to a closed port. Wrapped the original port’s
send method in this one test and forwarded messages to it. A successful greeting
establishes that observation was live. No substitute protocol or production seam.

## Result

One extra frame case and one stronger cancellation case. No board start or runner
added. See the [review](../../logs/widget-test-review.md).

## Closeout review

### Test walkthrough

Hold First, push Superseded and Latest, then click Finish reading. After host
readiness, the widget’s exact history must be First, acknowledgement and Latest.
Replaying the discarded value failed that comparison.

Close during a pending POST. Observe HTTP abort, let the exchange provide a
late fallback and wait for that promise after the session subscribed. Removing
the closed check exposed an attempted reply with count 99. The new widget must
receive count 2. A quiet old frame alone would have missed the fault.

### Whole-change review

The same sandbox and session bundle serve both protocols. The test observes a
single transferred port and leaves real sender validation in place. It covers
late success after cancellation. Browser delivery and the host’s decision to
attempt a send are different observations. A second protocol implementation
would make the evidence weaker.
