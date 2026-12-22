---

area: test-architecture
review: standard
---

# DASH-74 — Separate request freshness from frame delivery

## Outcome

Verify stale response timing precisely without a full board per variation.

## Trust boundary

Retain real publisher transports and proof that an old response remains visible. Avoid a mock of the classification rule.

## Feature flow

[RequestSession](../../../packages/client/src/WidgetRequestPanel.tsx) records exchanges and displays their age. Module and publisher page share the timer. The page now demonstrates staleness and retained data together.

## Evidence

Start with a successful exchange. Check the last fresh tick and first stale tick, and retain a browser witness for the response and warning together. A premature warning must fail.

## Delivery

`[none]` Test and contributor evidence only. Keep the existing runners.

## Plan

Complete. One page covers the shared timeout.

## Execution log

Opened from the [Playwright review](../../logs/browser-test-audit.md).
A paused clock with two relative advances left the age at one minute in two
of three runs. Fix the receipt time, set each age explicitly and advance a
single refresh interval to sample it. Five restored repetitions agreed.

## Result

Replaced two checks at 130s with a transition at 120s on the publisher page.
One fewer board starts. The test controls elapsed age and does not measure
scheduler accuracy.

## Closeout review

### Test walkthrough

- [A lost exchange](../../../e2e/widget-requests.spec.ts#L402) (167) still
  checks module transport failure, the last response age and unavailable data.
- [A reply stays visible](../../../e2e/widget-upgrades-pages.spec.ts#L421)
  (220, absorbing 168) starts with a delivered history. Sample at 110s, then
  refresh at 120s. Moving the first sample to 120s failed the no-warning
  assertion. Ending at 119,999ms failed to find the warning. Check the age
  and the same history in the frame alongside it.

### Whole-change review

The [timer](../../../packages/client/src/WidgetRequestPanel.tsx#L148) belongs
to the host. A separate component test would require a stand-in for the
session to deliver a successful reply and still leave the frame check.
Using its real exchange once keeps the host and publisher evidence together.
