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

## Plan

Separate request executable validation from the other URL uses. Ship the
narrow schema change, packaged evidence and author guidance together.
Keep the full string through the import map without rebuilding parameters.

## Delivery

[Issue #113](https://github.com/robertfmurdock/ze-great-dashboard/issues/113).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.
