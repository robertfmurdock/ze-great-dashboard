---

area: remote-panels
review: design
---

# DASH-27 — Preserve exact queries in pinned widget module URLs

## Outcome

A build can pin the public HTTPS URL that selected a specific module graph.
Dropping a query can select different code even when the path is identical.

## Trust boundary

Operators review the complete URL and digest. Authors must keep secrets out
of public URLs. The [shared artifact check](../../../packages/shared/src/widget-manifest.ts)
also protects credentialed endpoints, policy statements and push widgets.
Changing it globally would expand unrelated contracts.

## Feature flow

The build records a fixed canonical URL for each request entry and dependency.
The manifest pin covers that text. The browser uses the same URL for resolution
and integrity lookup. Preserve ordering, repeated keys and encoded values.

## Evidence

- Show the current rejection. Serve two variants of one path with different
  exports and hashes. Verify the exact request targets at a controlled HTTPS
  publisher for entry, static and deferred loads, including `?k=b&k=a%2Fb`.
- Change only a query under the old manifest pin and then repin under the
  old grant. Verify denial before upstream use. Independently try an unlisted
  variant and substituted bytes. Neither executes. Show a visible load failure.
- Keep query-free packages working. Starting from valid fixtures, add a query
  to the endpoint, policy and push module separately and expect refusal.
  Keep fragments, URL credentials and noncanonical module URLs invalid.

## Delivery

[Issue #113](https://github.com/robertfmurdock/ze-great-dashboard/issues/113).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.

## Result

Implemented for preview. The [author guide](../../widget-author.md#publish-and-pin)
covers public variants and renewed approval. Graduation needs owner review.
The [decision log](../../logs/remote-panels.md#2026-12-18--exact-module-queries)
records the original rejection and the scope check.

## Closeout review

### Component map

The [manifest reader](../../../packages/shared/src/widget-manifest.ts) accepts
canonical module URLs with queries. The endpoint, policy and push schemas
add the query prohibition. The [allowlist](../../../packages/server/src/allowlist.ts#L284)
still matches the complete manifest pin to an administrator grant.
[WidgetRequestPanel](../../../packages/client/src/WidgetRequestPanel.tsx#L42)
passes the parsed widget to the session. The [bootstrap](../../../packages/server/src/widget-bootstrap.ts#L30)
keys browser integrity by the full URL and independently restricts scripts by hash.

### Test walkthrough

- [entry, static and deferred imports preserve exact public queries](../../../e2e/widget-upgrades.spec.ts#L41)
  clicks the static export and sees the deferred export. The [HTTPS fixture](../../../scripts/widget-upgrades.mjs#L9)
  records raw targets, exposing sorting, merging or re-encoding.
  [blocks unlisted query before execution and blocks substituted bytes at a listed query before execution](../../../e2e/widget-upgrades.spec.ts#L58)
  require the module alert and no execution marker.
- [startup refuses changed dependency query under the original pin](../../../packages/server/test/widget-request.test.ts#L323)
  checks the mismatch. [re-pinned dependency query](../../../packages/server/test/widget-request.test.ts#L351)
  checks 403 and zero upstream calls under the old grant.
- [only prerelease boards accept a binding with exact entry and dependency queries](../../../packages/server/test/widget-request.test.ts#L503)
  contrasts both switch settings. [Fragment, credentials and noncanonical path rows](../../../packages/server/test/widget-request.test.ts#L441)
  isolate forbidden URL changes. [Endpoint and policy refusals](../../../packages/server/test/widget-request.test.ts#L473)
  and [prerelease rejects a push module query](../../../packages/shared/test/config/widget.test.ts#L59)
  catch accidental expansion.

### Whole-change review

The existing browser and grant paths preserve the string. A second parser
would risk changing the publisher's selection. The controlled Chromium run
exercises packaged code and cannot establish how an external CDN keys its cache.
Separate endpoint and policy scenarios now check the specific rejection.
