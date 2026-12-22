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

The [installed preview](../../../scripts/widget-install/contracts.spec.mjs#L52) calls the
proxy. Its [exchange](../../../packages/server/src/widget-exchange.ts) aborts the [preview fetcher](../../../examples/widget-test/dashboard.mjs#L54), which races the unresolved reply
against cancellation.

## Evidence

Start with a confirmed pending callback. Advance controlled server time to the deadline, then
verify abort and the actual proxy error body. An immediate refusal must fail the pending
precondition. Removing the adapter abort race must fail completion. Keep installed evidence
that the unavailable result reaches the widget.

## Delivery

`[none]` Tests and internal fixture factoring only. Preserve the public preview API and
production deadline.

## Plan

Compare the [existing fake-clock scenario](../../../packages/server/test/widget-request.test.ts#L592) with the installed test.
Exercise the real adapter with a controlled abort and keep the proxy response assertion.
Retire the real-time wait only once both faults are caught.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
