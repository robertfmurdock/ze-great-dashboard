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

The [preview contracts](../../../scripts/widget-install/contracts.spec.mjs#L19)
use the [queue widget](../../../examples/widget-test/queue.mjs) once for resource
selection and again to capture the request.

## Evidence

Show “Review orders”, exactly one original `{"queue": "open"}` body and the
returned count. Check that dropping the resource or reserializing the body
fails the corresponding assertion. Preserve both measured size ratios, the
callback error identity and the shipped starter examples.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

1. Check where default-resource behavior and varying replies are proved before
   deleting either example. Keep distinct evidence if needed.
2. Capture the request in the selected-resource reply and exercise showWidget
   once. Keep it only if the story stays clear and saves a page.
3. Compare the combined predecessors with the replacement on the installed path.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).
