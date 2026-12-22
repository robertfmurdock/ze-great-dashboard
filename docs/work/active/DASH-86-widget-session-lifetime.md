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

[startWidget](../../../packages/client/src/widget-session.ts#L112) tracks latest and sent
readings until [acknowledgement](../../../packages/client/src/widget-session.ts#L170). The
[contributor cases](../../../e2e/contributors.spec.ts#L317) check visible stale content.
[Request cancellation](../../../e2e/widget-requests.spec.ts#L240) covers pending exchanges.

## Evidence

With a real port, withhold an acknowledgement, deliver two distinct updates and release it.
Assert exact payload order including the absence of the superseded reading. Close during
pending work in a separate scenario. Confirm abort and no late delivery with a completion
signal. Retain a real browser handshake and visible evidence.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Start with the [packaged push session](../../../e2e/widget-requests.spec.ts#L101)
and its real sandboxed frame. Make replay of the
superseded value fail. If testing requires duplicating browser plumbing, compare a real frame
with a proposed protocol owner used by both push and request callers. Record the trade-off
for design review before production edits. Do not introduce test-only APIs.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
