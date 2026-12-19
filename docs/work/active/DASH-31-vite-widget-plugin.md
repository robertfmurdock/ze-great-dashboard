---

area: remote-panels
review: design
---

# DASH-31 — Build a pinned request widget from a Vite application

## Outcome

An author can add a widget entry to an existing Vite build and give the
operator a complete, reviewable package without maintaining a second import
inventory. [#115](https://github.com/robertfmurdock/ze-great-dashboard/issues/115)
shows where hand-maintained lists can drift from the shipped code.

## Trust boundary

A pin identifies bytes. It cannot establish whether a publisher should
receive private readings. The author supplies the security statement and
optional image disclosure. Publishers own hosting and cache policy.
Administrators independently approve the package, destinations and grants.
The plugin needs no dashboard credentials or deployment authority.

## Feature flow

The [author guide](../../widget-author.md#reuse-code-across-request-panel-releases)
currently describes manual packaging. An optional plugin takes the widget
entry, public asset base and disclosures, follows reachable static and
dynamic imports through the application build, and preserves relative files
and exact external mappings. Hash final module and policy bytes, emit the
manifest and hash its exact text. Check it with the
[dashboard reader](../../../packages/shared/src/widget-manifest.ts).

## Evidence

- Install the packed plugin in a fixture with a page and widget sharing
  components. Load each separately. The page keeps its external configuration
  and the widget renders without running the application bootstrap.
- Exercise default and named imports, a scoped subpath, a fixed public
  query and an on-demand chunk. Add a named import using only the existing
  external configuration. An import whose bytes cannot be pinned must fail
  the build with the importer and specifier identified.
- Independently recompute every pin from the published fixture including
  the manifest text. Change a final byte to expose premature hashing.
  A label-only rebuild changes the entry and manifest pins while preserving
  unchanged dependency URLs and pins. Measure transfer savings separately.

## Delivery

`[minor]` for an optional build-time npm plugin. Keep plain JavaScript
authoring available without Vite. Agree the supported Vite range and public
API with RoB. While request widgets are in preview, show the generated
package rejected with preview off and accepted with
`ENABLE_PRERELEASE_FEATURES=true`. No change to runtime permissions.

## Plan

1. Build and release-test the plugin with the two-entry fixture, independent
   byte checks and a copyable author example. Use the existing packaged
   dashboard to exercise the output. Reuse the
   [test harness](DASH-30-widget-test-harness.md) if available.
