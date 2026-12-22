---

area: test-architecture
review: design
---

# DASH-83 — Reconcile widget approval and disclosure guidance

## Outcome

Give operators and viewers an unambiguous account of page approval, proxy access and the
evidence Security can display.

## Trust boundary

An approved page can contact its publisher even if no API request is permitted. A live link
is not a verified statement. A matched download cannot attest a later navigation.
[DASH-48](../archived/DASH-48-request-page-without-bearer.md) records the approval decision.

## Feature flow

[Migration guidance](../../board-configuration.md#L793) says a credential is required.
Compare [missing secrets](../../board-configuration.md#L833), [anonymous
grants](../../board-configuration.md#L973) and [page
admission](../../../packages/server/src/allowlist.ts#L318). Separately compare [Security
design](../../remote-panel-design.md#widget-disclosure-in-security-details) with the [display
state](../../../packages/client/src/widget-presentation.tsx#L99) and [policy
link](../../../packages/client/src/widget-presentation.tsx#L212).

## Evidence

Trace a signed-in viewer with an approved credentialed page, a missing bearer, explicit
anonymous access and withdrawn approval. Verify mount, POST and upstream observations at the
existing interfaces. Show which facts survive failed statement verification and later
navigation using current component evidence.

## Delivery

`[none]` Guidance and decisions only. Keep existing behavior.

## Plan

Correct the credential wording against server behavior and the approved contract. Ask the
product owner to resolve any remaining choice about failed-policy links and historical HTML
results before changing presentation. Record decisions separately from speculation. No change
to grant policy or automatic publication.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
