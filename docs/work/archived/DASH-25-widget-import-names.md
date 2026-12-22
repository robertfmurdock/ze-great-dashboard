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
[parser](../../../packages/shared/src/widget-manifest.ts) accepts exact names with
an optional scope and subpaths. The [bootstrap](../../../packages/server/src/widget-bootstrap.ts)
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

## Result

Implemented in preview with [author guidance](../../widget-author.md#reuse-code-across-request-panel-releases).
The existing 64-character limit applies to the entire name. Each segment
keeps the previous letter, digit and hyphen rules. Owner review remains
necessary for graduation. The fixture uses small modules with distinct
exports and makes no compatibility claim for a particular framework.

## Delivery

[Issue #112](https://github.com/robertfmurdock/ze-great-dashboard/issues/112).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.

## Closeout review

### Component map

The [fixture build](../../../scripts/widget-upgrades.mjs#L9) lists each file
and its digest. Only the shared parser's name grammar changed in production.
The [session](../../../packages/client/src/widget-session.ts) passes the
approved imports to the bootstrap above. The browser resolves exact keys
and checks file integrity. The administrator still approves the whole manifest.

### Test walkthrough

- [resolves exact package imports alongside simple and relative imports](../../../e2e/widget-upgrades-pages.spec.ts#L20)
  checks five exports in the rendered button, including a dynamic scoped subpath.
  [rejects an unmapped sibling without fetching it](../../../e2e/widget-upgrades-pages.spec.ts#L30)
  checks rejection and observes all browser requests to the publisher during the click.
  In follow-up review, mapping the sibling to a missing `/sibling` URL still
  produced rejection and passed the original file log check. The browser
  assertion caught the attempted request even though the file was unknown.
- [blocks substituted bytes at a mapped subpath before execution](../../../e2e/widget-upgrades-pages.spec.ts#L68)
  requires a visible failure and no tampering marker.
- [only prerelease boards accept package imports with exact public queries](../../../packages/shared/test/config/widget.test.ts#L129)
  failed on the previous parser because both modes rejected the board.
  [Refusals](../../../packages/shared/test/config/widget.test.ts#L185) vary one field.
  Removing the grammar check exposed all eight invalid name forms.
- [startup refuses changed mapping under the original pin and re-pinned mapping](../../../packages/server/test/widget-request.test.ts#L327)
  use the mapping row to show startup refusal and then HTTP 403 with zero upstream calls.

### Whole-change review

The browser already understands these keys. Rejecting trailing slashes keeps
one mapping from routing sibling imports. No new resolver or grant logic was
needed. The existing grant table isolates a rename while the packaged tests
exercise the browser behavior that schema parsing alone cannot prove.
