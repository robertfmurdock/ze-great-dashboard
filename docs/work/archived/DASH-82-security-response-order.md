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

Each [Security opening](../../../packages/client/src/SecurityDetails.tsx#L48)
owns its response. Closing clears that ownership. The [fetch wrapper](../../../packages/client/src/dashboard-fetch.ts)
still handles authentication independently of the dialog.

## Evidence

Use controlled responses with the real component. Open, dismiss and reopen while the first
reply is pending. Establish current denial or unavailability, then complete the older
successful reply. Verify that old grants do not appear. Also check a late error cannot hide
newer valid details. Preserve authentication failure handling.

## Delivery

Reproduce first. Use `[patch]` for a confirmed user-visible correction. Preserve server authority.

## Plan

Complete. Reproduced both orders before the fix and guarded successful and
failed updates in the component.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

On unchanged code, both new [component cases](../../../packages/client/test/SecurityDetails.test.tsx#L260)
failed in verification. The older success replaced an unavailable result
with Access approved. The older 500 displayed an alert beside a valid grant.
Both passed with the ownership check, alongside the existing disclosure
and authentication cases.

## Result

Reopening Security now keeps the new result regardless of which response
finishes last. The server still determines permissions.

## Closeout review

### Test walkthrough

Open, close, and reopen with the first response held pending. Wait for the
second alert or approval before resolving the first response in exercise.
Check both the grant and the error. The [existing authentication case](../../../packages/client/test/SecurityDetails.test.tsx#L424)
checks the denial callback. [Chromium](../../../e2e/oidc-session.spec.ts#L372)
owns Escape and focus restoration.

### Whole-change review

A per-opening token covers body parsing as well as the fetch. It leaves
authentication callbacks intact and requires no change to the shared
fetcher. No new browser case or server policy.
