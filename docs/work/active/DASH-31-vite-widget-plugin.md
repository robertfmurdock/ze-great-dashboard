---

area: remote-panels
review: design
---

# DASH-31 — Package a publisher page or pinned module from a Vite application

## Outcome

An author can add a widget entry to an existing Vite build and give the
operator a complete, reviewable package without maintaining a second import
inventory. [#115](https://github.com/robertfmurdock/ze-great-dashboard/issues/115)
shows where hand-maintained lists can drift from the shipped code.

## Trust boundary

A pin identifies bytes. It cannot establish whether a publisher should
receive private readings. The author supplies the security statement and
optional image disclosure. Publishers own hosting and cache policy.
For [publisher pages](../archived/DASH-33-federated-request-panel.md),
the HTML digest checks one download. The dedicated origin controls navigation
and subsequent code. Choose a module when the host must enforce script pins.
Administrators independently approve the package, destinations and grants.
Packaging needs no dashboard credentials or deployment authority.

## Feature flow

The [author guide](../../widget-author.md#reuse-code-across-request-panel-releases)
currently describes manual packaging. The author supplies the widget
entry, public asset base and disclosures. Follow reachable static and
dynamic imports through the application build. Preserve relative files
and exact external mappings. Hash final module and policy bytes, emit the
manifest and hash its exact text. Check it with the
[dashboard reader](../../../packages/shared/src/widget-manifest.ts).

For page output, take the author's bootstrap and security statement.
Emit the HTML import map with imports and integrity for reachable scripts,
allowing a separate CDN. Pin the final HTML and policy in a page manifest.
For module output, preserve the host-enforced executable graph. Both outputs
use the same final-byte validation.

## Evidence

- Resolve an external differently for the application and widget. Keep the
  application's CDN map intact and derive widget bindings from installed
  packages. Include CommonJS named exports and `react-dom/client` to catch
  bindings lost through wildcard re-exports.
- Serve page and policy on a dedicated fixture origin with scripts on a
  second origin. Complete the real MessageChannel handshake and render a
  controlled reply. A bootstrap-only edit changes HTML and manifest pins
  while preserving unchanged script URLs and hashes.
- Try the documented setup in a clean fixture with a page and widget sharing
  components. Install any Dashboard tooling from its packed artifact.
  Load each entry separately. The page keeps its external configuration
  and the widget renders without running the application bootstrap.
- Exercise default and named imports, a scoped subpath, a fixed public
  query and an on-demand chunk. Add a named import using only the existing
  external configuration. An import whose bytes cannot be pinned must fail
  the build with the importer and specifier identified.
- Independently recompute every pin from the published fixture including
  the manifest text. Change a final byte to expose premature hashing.
  A label-only rebuild changes the entry and manifest pins while preserving
  unchanged dependency URLs and pins. Measure transfer savings separately.

### What can the author delete?

Show the same fixture before and after the change. Remove the custom graph
walk, export inventory and hashing script. Have the author add one import and
rebuild using the existing application command. If that takes another edit,
show RoB the exact configuration and why Vite's output was insufficient.
Keep the generated package usable with manual approval. Hand unedited
builds to [DASH-135](DASH-135-widget-release-integration.md) for optional
deployment trials. Release directory conventions belong to that job.

## Delivery

`[none]` for findings alone. Use `[minor]` for new public packaging
functionality. Keep plain JavaScript
authoring available without Vite. Agree the supported Vite range and public
API with RoB. While request widgets are in preview, show the generated
package rejected with preview off and accepted with
`ENABLE_PRERELEASE_FEATURES=true`. No change to runtime permissions.

## Plan

1. Start with a working app and a second HTML entry. Try standard Vite
   configuration and a small function over the emitted files. Check both
   output modes against the same import and pin examples above. If that
   works, ship the simpler path. Introduce a plugin only if a concrete
   example needs information or control available during the build.
   Show RoB the failing example, if any, the configuration, emitted files,
   remaining author steps and Vite versions exercised. Agree on the public
   API and supported range. Record how the choice addresses #115, including
   any difference from the requested plugin.
2. Start with page output for trusted deployments following
   [DASH-32](../archived/DASH-32-widget-publisher-origin.md). Ship a copyable
   two-entry example, independent byte checks and a packaged Dashboard run.
   Demonstrate a sample reply on a laptop and a wall-sized panel.
3. Add module output for restricted execution using the same author inputs
   where possible. A page-only release leaves the module request in #115 open.
   Exercise its import graph
   with the [installed test harness](../archived/DASH-30-widget-test-harness.md).
   Show how to go from build to a sample reply using the
   [author example](../archived/DASH-136-widget-laptop-preview.md). Keep each output
   usable independently. Neither the example enhancement nor a deployment
   tooling decision blocks packaging.
