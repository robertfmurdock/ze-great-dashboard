---

area: remote-panels
review: design
---

# DASH-25 — Let widget authors use standard package imports

## Outcome

Authors can ship modules that already import `react/jsx-runtime`, `react-dom/client`
or `@emotion/css` without rewriting source or adding board settings.

## Trust boundary

Value without lock-in means authors choose their tooling. The browser resolves
imports. The dashboard accepts exact names for reviewed files. A prefix mapping
could silently route sibling imports to a publisher the author never selected.

## Feature flow

The build writes optional names into the pinned manifest. The
[parser](../../../packages/shared/src/widget-manifest.ts) currently rejects
slashes and scopes. The [bootstrap](../../../packages/server/src/widget-bootstrap.ts)
installs the accepted aliases and integrity metadata in the frame's import map.

## Evidence

- Show the current rejection. Mount a packaged fixture with scoped, subpath
  and scoped subpath names. Exercise static and dynamic imports alongside
  a simple alias and an ordinary relative import. Observe the expected exports.
- From that working package, try an unmapped sibling. It must fail without
  fetching a sibling file. Refuse duplicate names, URL-like names, relative
  aliases and trailing-slash mappings individually.
- Change only a mapping under the original pin, then repin under the old
  grant. Neither permits a credentialed request. Alter a mapped file and
  check that its execution marker stays absent and failure is visible.

## Plan

Extend the shared name check and document exact mappings in the author guide.
Ship with the packaged fixture and refusals in one slice. Keep the existing
browser resolver and one package approval.

## Delivery

[Issue #112](https://github.com/robertfmurdock/ze-great-dashboard/issues/112).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.
