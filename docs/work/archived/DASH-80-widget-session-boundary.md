---

area: test-architecture
review: standard
---

# DASH-80 — Exercise browser enforcement without booting the dashboard

## Outcome

Run policy and module variations against the packaged frame where the dashboard adds no
distinct observation.

## Trust boundary

Preserve browser integrity checks, origin enforcement, absence of module contact and truthful
host warnings. A request session has different permissions from a push session.

## Feature flow

[Packaged sessions](../../../e2e/widget-requests.spec.ts#L56) lazily bundle
[startWidget](../../../packages/client/src/widget-session.ts#L63) on the
first caller. Each test mounts a new sandboxed frame. Request modules
receive an exchange. Push modules use the ordinary connection grants.
[Remote panels](../../../e2e/remote-panel.spec.ts#L405) still prove how
the host presents failures beside the source and latest value.

## Evidence

Keep one full board per distinct host transition, including blocked statement, module
refusal, crash and retained source. Pilot policy redirect and CORS (2–3) using a genuine push
session without an exchange. Check reason, ordered requests and absence of evaluation. Then
assess module CORS (18), empty render (21) and actual permitted and denied connections (25,
27–28). Account for every removed host assertion via a retained witness or component check.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Moved cases 2, 3, 18, 25, 27 and 28. Kept 21 on the full board
for its distinct viewer warning.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

The first two policy cases passed in 247 and 99 ms including the lazy
build in the first case. Expanded after comparing with the one-worker
baseline (528 and 831 ms). After review both specs use the same
[evaluation marker](../../../e2e/widget-probe.ts). The focused run caught
one missed request helper rename. Corrected it and reran all 46 cases.

## Result

Six fewer board starts. The [paired file comparison](../../logs/widget-test-review.md#first-three-cards)
includes the changed test counts, retained builds and timing limits.

## Closeout review

### Test walkthrough

[Push sessions](../../../e2e/widget-requests.spec.ts#L101) mount in exercise.
Policy CORS and redirect refusals observe only the statement request.
Module CORS sees the statement then module. All three check the failure
reason and no evaluation. Allowing CORS or removing the redirect changed
the status to ready. Default and granted fetches receive the response.
Removing the additional permission instead produced the connect-src violation
for the metrics URL. Adding the permission to the denied case delivered
the response. The denied case requires a rejected fetch, that exact
violation and zero target contacts.

### Whole-change review

The [withdrawal checks](../../../e2e/remote-panel.spec.ts#L96) retain the
two download warnings, visible source link and value after a working load.
Pin mismatches still block execution on the board. Throw and empty render
still require evaluation followed by the right warning. Frame-only tests
cannot catch removal of the host sandbox, so the storage check stays on the
real host. No additional suite, build or production change.
