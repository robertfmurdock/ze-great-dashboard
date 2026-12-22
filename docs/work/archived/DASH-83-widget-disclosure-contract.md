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

[Page admission](../../../packages/server/src/allowlist.ts#L318) and proxy
authorization use the grant for different decisions. [Request pages](../../board-configuration.md#approve-a-publisher-page)
can load with a missing secret. [Anonymous access](../../board-configuration.md#approve-a-widget-request)
requires an explicit choice. [Security](../../remote-panel-design.md#widget-disclosure-in-security-details)
distinguishes the [display check](../../../packages/client/src/widget-presentation.tsx#L99)
from a [verified statement](../../../packages/client/src/widget-presentation.tsx#L212).

## Evidence

Trace a signed-in viewer with an approved credentialed page, a missing bearer, explicit
anonymous access and withdrawn approval. Verify mount, POST and upstream observations at the
existing interfaces. Show which facts survive failed statement verification and later
navigation using current component evidence.

## Delivery

`[none]` Guidance and decisions only. Keep existing behavior.

## Plan

Complete. Retain the existing presentation and document the owner’s decisions.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

RoB chose to withhold a live link without a verified statement and to
leave a later navigation unconfirmed. See [the rationale](../../logs/widget-test-review.md#what-security-can-say).

## Result

Corrected migration guidance and clarified the design. No change to approval,
execution, proxy access or disclosure. [DASH-96](../archived/DASH-96-disclosure-failures.md)
records two missing direct assertions.

## Closeout review

### Evidence walkthrough

- [Server cases](../../../packages/server/test/widget-request.test.ts#L747)
  admit a signed viewer and exercise the approved page. Withdrawal withholds
  approval. Both withdrawn and missing-secret POSTs return 403 without a fetch.
  Only the missing-secret page remains approved.
- [Packaged pages](../../../e2e/widget-upgrades-pages.spec.ts#L101) show
  refusal inside a mounted page, recovery and no contact after withdrawal.
  [Installed cases](../../../scripts/widget-install/contracts.spec.mjs#L381)
  show an explicitly anonymous page can request without a bearer and still
  needs its origin approved. Signed viewer checks are separate.
- [Security](../../../packages/client/test/SecurityDetails.test.tsx#L45)
  covers display labels and missing verified text. [The signed crash](../../../e2e/oidc-session.spec.ts#L617)
  retains verified text and link. The two exact failure choices were checked
  in presentation code.

### Whole-change review

The administrator grants access. Missing credentials cannot stand in for
withdrawal or anonymous approval. The host verifies one download at a time.
Evidence spans interfaces, with no single signed-in browser matrix. The
distinct display-only policy remains an explicitly unverified external link.
