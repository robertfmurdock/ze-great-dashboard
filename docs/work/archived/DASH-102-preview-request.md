---

area: test-architecture
review: standard
---

# DASH-102 — Prove the preview request in one round trip

## Outcome

Replace two successful preview launches with one readable example showing
what the selected widget sends and what the viewer sees.

## Trust boundary

The consumer owns the reply. Preserve the original request text, including
whitespace. A thrown callback must still fail the fixture even when the widget
handles an outage.

## Feature flow

One [preview](../../../scripts/widget-install/contracts.spec.mjs#L27)
passes orders to the [queue widget](../../../examples/widget-test/queue.mjs)
and records the body received by the callback before returning seven.

## Evidence

Show “Review orders”, exactly one original `{"queue": "open"}` body and the
returned count. Check that dropping the resource or reserializing the body
fails the corresponding assertion. Preserve both measured size ratios, the
callback error identity and the shipped starter examples.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Complete. One preview launch removed without changing the shipped starter.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).

## Closeout review

### Evidence walkthrough

The label and status prove that the selected resource and reply reached the
widget. The body list proves exact text and multiplicity. Dropping orders
and normalizing whitespace independently broke the intended assertions.

### Whole-change review

The deleted case omitted the resource without asserting its label. The
[starter](../../../examples/widget-test/queue.spec.mjs) still exercises
the default and distinct counts of 0 and 12345. Both size ratios and
callback failure identity retain independent examples.

## Result

See the [installed run findings](../../logs/browser-test-audit.md#inside-the-installed-run) for measurements and limits.
