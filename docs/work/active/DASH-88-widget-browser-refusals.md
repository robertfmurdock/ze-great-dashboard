---

area: test-architecture
review: standard
---

# DASH-88 — Make browser refusal checks distinguish the intended fault

## Outcome

Show that browser refusals happen after the intended attempt and before forbidden contact or
execution.

## Trust boundary

An unrelated early failure can leave both an empty log and the expected generic warning. Keep
independent real browser enforcement for each origin and resource type.

## Feature flow

[Frame checks](../../../e2e/widget-requests.spec.ts#L329) observe rejection or unchanged
text. [Publisher substitution](../../../scripts/widget-upgrades.mjs#L227) supplies a changed
response or marker. [Warm cache](../../../e2e/widget-upgrades.spec.ts#L80) asserts different
parts of that path.

## Evidence

For 42 and 44–46 establish actual exchange or load attempts and a successful control. For
80–82 and 107–111 assert the relevant transfer, redirect or refusal and absence of evaluation
where changed bytes contain a marker. For 108 use a working matched-pin
control and verify that the failed import precedes any proxy request. Observe the correct
frame and finish the operation before sampling.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Work by existing fixture, starting with 107 where the alternate response already emits a
marker. Verify a harmless executed marker is detected and a skipped attempt fails. Preserve
real 304, origin and zero-contact distinctions. Prefer the existing transfer logs over extra
instrumentation. Record any remaining observation window.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
