---

area: remote-panels
review: design
---

# DASH-26 — Let authors split a widget across more than 15 dependencies

## Outcome

Authors can update a small entry without combining unrelated, cacheable
files just to fit the former [15-dependency cap](../../../packages/shared/src/widget-manifest.ts).
Operators still review one package.

## Trust boundary

Ownership stays with the publisher for caching and the operator for download
budgets. The 64 KiB manifest limit bounds metadata. It says nothing about
decoded code size or startup time. File count and publisher count protect
different resources.

## Feature flow

The build pins the final graph. Manifest validation admits it before the
[session](../../../packages/client/src/widget-session.ts) deduplicates script
origins for the [frame](../../../packages/server/src/widget-frame.ts).
The browser imports the summary immediately and the detail on demand.

## Result

[Measurements](../../logs/remote-panels.md#2026-12-18--larger-module-graphs)
showed no browser cutoff through 603 dependencies. Removed the file cap
in incubation. Retained 64 KiB of manifest metadata and enforced the existing
17 script origins before mounting. [Authors](../../widget-author.md) should
budget for full transfers even on an entry-only update. No new settings.
Owner review remains necessary for graduation.

## Closeout review

### Component map

[Board validation](../../../packages/shared/src/board-config.ts) calls the
[manifest reader](../../../packages/shared/src/widget-manifest.ts), which now
counts the same distinct entry and dependency origins as the session.
The frame independently limits incoming origin parameters using the shared
ceiling. Policy and image origins confer no script permission. The full
manifest remains pinned and a change still needs administrator approval.

### Test walkthrough

- [summary transfers no chart](../../../e2e/widget-upgrades.spec.ts#L150)
  detects eager loading. [corrupt-chart leaves the summary and reports unavailable](../../../e2e/widget-upgrades.spec.ts#L230)
  checks altered lazy bytes cannot run or erase the summary.
- [only prerelease boards accept package imports with exact public queries](../../../packages/shared/test/config/widget.test.ts#L129)
  covers both switch settings. [startup refuses changed dependency under the original pin](../../../packages/server/test/widget-request.test.ts#L345)
  and the re-pinned dependency case protect grant scope.
- [accepts 45 dependencies on the entry origin](../../../packages/shared/test/config/widget.test.ts#L162)
  and the 17-origin row failed under the former cap. Without the origin check,
  the eighteenth-origin refusal failed. The policy uses a separate host.
  [Manifest byte cases](../../../packages/shared/test/config/widget.test.ts#L188)
  use multibyte text and whitespace to isolate 65,536 from 65,537.
  [Duplicate name and URL cases](../../../packages/shared/test/config/widget.test.ts#L206)
  still reject ambiguous mappings.
- [isolated frame returns 400 for 18 script origins](../../../packages/server/test/widget-request.test.ts#L116)
  pairs with 200 at 17 through direct HTTP requests, bypassing board validation.

### Whole-change review

Narrowing the publisher calculation to URL inputs avoided a circular dependency
on the inferred manifest type. Sharing the ceiling keeps the two checks aligned.
Small packaged scenarios isolate integrity and caching faults. The larger graph
experiment covers scale without adding hundreds of requests to every release.

## Delivery

[Issue #111](https://github.com/robertfmurdock/ze-great-dashboard/issues/111).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.
