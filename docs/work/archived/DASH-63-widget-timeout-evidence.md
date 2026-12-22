---

area: test-architecture
review: standard
---

# DASH-63 — Prove stalled preview replies reach cancellation

## Outcome

Maintainers can distinguish a timed-out publisher callback from a request that failed before
reaching it, without routinely waiting five seconds in Chromium.

## Trust boundary

The server owns the deadline. The preview adapter must settle a pending callback on abort.
[DASH-30](../archived/DASH-30-widget-test-harness.md) found that a browser timeout alone can
display the same unavailable text.

## Feature flow

The [installed starter](../../../examples/widget-test/queue.spec.mjs#L24) calls
[showWidget](../../../examples/widget-test/dashboard.mjs#L54), which gives the host a
[preview fetcher](../../../examples/widget-test/fixture.mjs#L68). The widget calls the
proxy. Its [exchange](../../../packages/server/src/widget-exchange.ts) aborts the fetch
after five seconds. The adapter races the publisher reply against that signal. Cancellation
ends the fetch without reporting a publisher exception to Playwright.

## Evidence

Start with a confirmed pending callback. Advance controlled server time to the deadline, then
verify abort and the actual proxy error body. An immediate refusal must fail the pending
precondition. Removing the adapter abort race must fail completion. Keep installed evidence
that the unavailable result reaches the widget.

## Delivery

`[none]` Tests and internal fixture factoring only. Preserve the public preview API and
production deadline.

## Result

Replaced the stand-in timeout scenario with the real preview adapter and retired the
installed five-second wait. The server typecheck accepts imported JavaScript so the
TypeScript test can use the same fixture as the packaged preview.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

A forced 401 left the callback uncalled and the fetch fulfilled before the deadline.
Awaiting the callback alone left the fetch pending after abort. Both faults failed
the focused test at the corresponding assertion and were removed.

## Closeout review

### Test walkthrough

- Installed [service unavailable](../../../examples/widget-test/queue.spec.mjs#L24)
  supplies a failed response and checks the visible status and viewport. The
  [broken reply](../../../scripts/widget-install/contracts.spec.mjs#L30) separately
  proves a thrown callback error still reaches the fixture owner.
- [The proxy aborts a stalled preview reply at five seconds](../../../packages/server/test/widget-request.test.ts#L593)
  sends an authorized request. At 4,999 ms the callback and fetch must both be pending
  with a live signal. One millisecond later the signal must be aborted and the fetch
  rejected without a fixture failure. The real route must return HTTP 200 and the
  unavailable error body.

### Whole-change review

The exchange still owns the only deadline. The starter covers browser delivery and
the server test distinguishes cancellation from immediate failure. Neither requires
a publisher promise to stop its own work. No end-to-end timing or gate speedup is claimed.
