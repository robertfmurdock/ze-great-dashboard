---

area: test-architecture
review: design
---

# DASH-82 — Check Security details across overlapping opens

## Outcome

Ensure a viewer reopening Security sees permissions for the latest request, including an
unavailable result.

## Trust boundary

An older grant response could obscure withdrawal or a refusal. This is a disclosure risk
found by inspection. Server authorization is independent.

## Feature flow

[SecurityDetails.show](../../../packages/client/src/SecurityDetails.tsx#L46) awaits each
fetch and updates the same state. [The dialog
tests](../../../packages/client/test/SecurityDetails.test.tsx#L265) observe a single opening.

## Evidence

Use controlled responses with the real component. Open, dismiss and reopen while the first
reply is pending. Establish current denial or unavailability, then complete the older
successful reply. Verify that old grants do not appear. Also check a late error cannot hide
newer valid details. Preserve authentication failure handling.

## Delivery

Reproduce first. Use `[patch]` for a confirmed user-visible correction. Preserve server authority.

## Plan

Reproduce on unchanged code first. If reproduced, review a narrow ownership fix for the
current request, retain the regression and run the existing focus and dismissal cases. No
production change if the real component already prevents stale display. A user-visible fix
needs its own release marker.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
