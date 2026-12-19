---

area: remote-panels
review: design
---

# DASH-23 — Load chart code only when a viewer opens the detail

## Outcome

A viewer can read the incident summary without paying for chart code. Opening
the detail loads the chart once and uses the summary’s existing runtime instance.

## Trust boundary

**Ownership over extraction.** The operator trusts the author and every
approved code publisher with the full response. Requests to those origins
can carry data in their URLs. Disclose that before approval. Keep bearer
credentials server-side and verify executable pins independently. A failed chart must
never look like an empty or healthy incident history.

## Feature flow

The author builds a chart behind a dynamic import. The operator approves
the whole package. The summary renders first. On expansion the browser resolves
the chart within that package, verifies its bytes and shares the mounted
runtime. Apply [package acceptance](../../remote-panels-initiative.md#package-acceptance)
to deferred and nested imports.

## Evidence

With a cold cache, compare transferred bytes against the same chart loaded
eagerly. At summary readiness verify zero chart requests, including preloads.
Open, close and reopen the detail. Check origin traffic, one chart evaluation
and runtime object identity within the mount. Report bytes before and after
expansion. An eager preload should fail the initial request assertion even
when evaluation waits for the click.

From the working fixture, separately corrupt the lazy file, redirect it and
request an undeclared identity. Check zero execution of rejected code, zero
contact with unapproved origins and a visible failure. Review the summary,
open chart and unavailable detail at realistic tile sizes.

## Delivery

`[minor]` in incubation. Ship a working author example, operator disclosure
and browser evidence. Require human review of allowlist changes.

## Browser delivery

RoB ruled out server proxying or hosting after the
[directory experiment](../../logs/remote-panels.md#2026-12-18--deferred-directory-traffic).
The first [browser loader](../../logs/remote-panels.md#2026-12-18--browser-only-chart-delivery)
used named lookups. Reopened after RoB accepted trusting approved publishers,
publisher cache control and operator review of file sizes.

## Result

[Native imports](../../logs/remote-panels.md#2026-12-18--native-request-modules)
replace that loader. Existing named static imports work. The earlier
deferred preview requires [migration](../../widget-author.md#load-a-chart-on-demand).
No server file route or proxy allowlist change. Still in incubation pending
explicit graduation review. Controlled Chromium release evidence and
development frame checks in Firefox do not establish Safari support.

## Closeout review

### Component map

The [author build](../../../examples/widgets/build-incidents.mjs) pins the
[summary](../../../examples/widgets/history/summary.js), shared runtime,
chart and statement. The [manifest](../../../packages/shared/src/widget-manifest.ts)
allows an optional alias. The [session](../../../packages/client/src/widget-session.ts)
checks the author statement and sends metadata. The
[frame response](../../../packages/server/src/widget-frame.ts) restricts
publisher origins. The [bootstrap](../../../packages/server/src/widget-bootstrap.ts)
installs integrity metadata and requires approved hashes before import.
Only API exchanges use the request channel. The
[operator guide](../../board-configuration.md#approve-a-widget-request) and
Security details explain publisher access.

### Test walkthrough

- [A static chart import transfers before readiness](../../../e2e/widget-upgrades.spec.ts#L166)
  and [summary transfers no chart](../../../e2e/widget-upgrades.spec.ts#L180)
  distinguish cold transfer from evaluation.
- [Open, close and reopen share the snapshot and one chart download](../../../e2e/widget-upgrades.spec.ts#L194)
  uses a separately pinned evaluation marker. The chart rejects a different
  runtime object. [A label upgrade revalidates the shared chart on expansion](../../../e2e/widget-upgrades.spec.ts#L234)
  exercises the unmodified example.
- [Unavailable cases](../../../e2e/widget-upgrades.spec.ts#L259) warm the
  cache first. The foreign redirect must stop at the first server. The
  same-publisher redirect reaches a changed module. Rejected bytes never
  set the execution marker. Removing the origin policy exposed the second
  contact. Removing the hash policy let the undeclared chart render.
- [Changed module bytes cannot start a request](../../../e2e/widget-requests.spec.ts#L163)
  protects entry execution. [Module cannot fetch from its own origin](../../../e2e/widget-requests.spec.ts#L315)
  distinguishes script loading from arbitrary API access.
- [Relative import](../../../packages/server/test/widget-request.test.ts#L270)
  checks stale pins and refusal after repinning under the old grant.
  [Only prerelease boards accept a binding with a URL-only dependency](../../../packages/server/test/widget-request.test.ts#L412)
  compares the same input. [Request disclosure](../../../packages/client/test/SecurityDetails.test.tsx#L24)
  checks publisher trust alongside grant decisions.

### Whole-change review

Native imports remove the optional file transport, per-frame module cache
and loading flag. The two script restrictions protect distinct decisions.
Push widgets keep their original blob verifier. The UI and compact chart
layout are unchanged from the [visual review](../../logs/remote-panels.md#2026-12-18--browser-only-chart-delivery).
A browser import failure cannot reliably distinguish transport from a pin
mismatch, so the host discloses a module failure and the chart handles
detail failure. No compatibility loader or further abstraction needed.
