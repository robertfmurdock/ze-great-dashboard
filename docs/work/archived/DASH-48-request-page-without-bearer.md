---

area: remote-panels
review: allowlist
---

# DASH-48 — Let an approved request page report unavailable data without a bearer

## Outcome

A team looking at a wall display can distinguish “Pairs unavailable” from
“No pairs” while an operator connects a credential. Previously the viewer saw
“Page approval unconfirmed” even with an exact grant
([#123](https://github.com/robertfmurdock/ze-great-dashboard/issues/123)).
Let the page explain the impact in its own terms. Keep Dashboard’s
“Request failed” and the time of any last successful response visible
outside the frame, even if the page still shows old data.

## Trust boundary

[Evidence over assertion](../../implementation-status.md#product-principles)
is the reason to make this change. Dashboard can verify the administrator’s
grant and report the exchange it observed. Only the source knows who is
paired. Only the publisher controls what the page draws. The
[request page preview](../archived/DASH-33-federated-request-panel.md)
extends the original renderer model while keeping credentials server-side.
No knowledge of pairs belongs in Dashboard.

**RoB approved on 2026-12-21.** An exact request grant continues to authorize
publisher contact when the named bearer disappears. Operators can rotate a secret without changing which page
they trust. The cost is real even with zero proxy calls upstream. A browser
that previously stopped will contact the publisher, which can observe the
viewer’s network address, use publisher sessions and run its own code.
To prevent new loads, withdraw the grant, restart Dashboard and reload the
board. Removing a secret cannot recall running code or data already delivered.

## Feature flow

For a credentialed page and an authorized viewer with preview enabled, the
[allowlist](../../../packages/server/src/allowlist.ts) checks the origin before
filtering approved bindings for data access. Only page approval uses the wider set.

```mermaid
flowchart TD
  A{Valid pinned manifest, one exact grant and approved page origin?}
  A -->|No| B[Withhold page approval and deny proxy calls]
  A -->|Yes| C[Browser verifies HTML and policy before framing]
  C -->|Failed| X[Show verification failure without starting page]
  C -->|Verified| D[Page connects and requests data]
  D --> E{Proxy confirms viewer and exact grant for this POST?}
  F[Direct viewer POST] --> E
  E -->|No| G[Deny without contacting upstream]
  E -->|Yes| I{Named bearer present?}
  I -->|No| J[403, zero upstream calls]
  I -->|Yes| H[Send bearer only to granted endpoint]
```

The proxy independently checks every POST. Keep the own-key bearer check
and resolve conflicting grants before credential lookup. Never fall back to
[anonymous access](../archived/DASH-39-public-widget-requests.md) or infer
[display approval](../archived/DASH-38-display-only-pages.md).
Keep Security details tied to actual proxy permission. Adding a page to the
shared permissions list could falsely report “Server bearer attached.”

## Evidence

- Start with a working packaged page on a controlled publisher origin.
  Remove only its bearer entry. On current code demonstrate the missing
  iframe. The [existing board test](../../../packages/server/test/widget-request.test.ts#L921)
  previously expected that outcome. Change the request expectation while
  preserving the independent display approval.
- Verify the real frame handshake, a failed exchange, readable unavailable
  text and Dashboard’s own failure indication. Check Security details on an
  authenticated board for denied data access. Submit the same valid POST
  directly and expect 403 with zero upstream calls. Repeat the route check
  with an absent key named `constructor` to catch inherited properties.
- With the bearer present, return an upstream 401, then a successful reply.
  Verify the page stays mounted, the widget receives failure then data,
  and only success advances the host timestamp. Check the destination and
  credential on each call. Keep secrets out of browser traffic.
- From the working case separately withdraw, duplicate or conflict the
  grant, or change its origin, package pin, endpoint or resource. Expect no
  page approval, no publisher contact on reload and zero upstream calls.
  Retain browser checks for failed HTML and policy verification. Preserve
  module, explicit anonymous and display-only behavior.

## Delivery

`[minor]` for newly permitted publisher contact in preview. **Human
allowlist review required.** Keep the same build and switch. With preview
off, reject request panels and prevent execution. With
`ENABLE_PRERELEASE_FEATURES=true`, prove the cases above. No new settings,
services or consumer changes required. [DASH-24](../active/DASH-24-graduate-request-widgets.md)
owns the separate decision to support this behavior.

## Result

Delivered for preview. [Operator guidance](../../board-configuration.md#approve-a-publisher-page)
covers revocation.

**Follow-up review, 2026-12-21.** RoB reviewed and approved the allowlist
change in `80800da`. [DASH-24](../active/DASH-24-graduate-request-widgets.md)
still owns the decision to graduate request widgets.

## Closeout review

### Test walkthrough

- [Missing bearer](../../../packages/server/test/widget-request.test.ts#L921)
  failed on prior code with only the bearer removed. Display approval stays independent.
  [Grant variations](../../../packages/server/test/widget-request.test.ts#L780)
  check board approval and direct POST refusals with zero fetches. The
  [authenticated checks](../../../packages/server/test/widget-request.test.ts#L813)
  cover inherited keys and the Security response used for access disclosure.
- [Missing bearer lets the page explain denied history](../../../e2e/widget-upgrades-pages.spec.ts#L94)
  reproduced the absent iframe in the package. Hosted fixtures share a bearer map,
  so the second host uses the same release with an absent credential name.
  The page now receives failure on 403. [History recovery](../../../e2e/widget-upgrades-pages.spec.ts#L111)
  checks the same frame through rejection and success. The [fixture](../../../scripts/incident-fixture.mjs#L150)
  records both replies only after matching endpoint, query and bearer.
- [Unapproved page never contacts its publisher](../../../e2e/widget-upgrades-pages.spec.ts#L251)
  covers the shared browser refusal once. The following HTML and policy cases
  retain independent verification. Grant variants run at the server boundary.

### Whole-change review

At 1024×576 and 1920×1080 the baseline approval warning gave way to readable
“History unavailable” alongside Dashboard’s “Request failed” and “No response yet”.
Rejection and success looked unchanged. Only success showed a response age.
The existing [request session](../../../packages/client/src/WidgetRequestPanel.tsx)
already owns that evidence. Keeping disclosure, image permission and calls on
the filtered set avoids a second credential decision in the browser.
