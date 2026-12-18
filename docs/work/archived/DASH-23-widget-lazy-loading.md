---

area: remote-panels
review: allowlist
---

# DASH-23 — Load chart code only when a viewer opens the detail

## Outcome

A viewer can read the incident summary without paying for chart code. Opening
the detail loads the chart once and uses the summary’s existing runtime instance.

## Trust boundary

**Ownership over extraction.** A publisher can observe which optional file a
widget selects and when, even if the host accepts only listed identities.
Show the operator who could receive that signal before approval. Review this
disclosure with the owner before enabling deferred requests. Keep private
readings and bearer credentials out of asset requests. A failed chart must
never look like an empty or healthy incident history.

## Feature flow

The author builds a chart behind a named module lookup. The operator approves
the whole package. The summary renders first. On expansion the loader resolves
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
contact with alternate destinations and a visible failure. Review the summary,
open chart and unavailable detail at realistic tile sizes.

## Delivery

`[minor]` in incubation. Ship a working author example, operator disclosure
and browser evidence. Require human review of allowlist changes.

## Browser delivery

RoB ruled out server proxying and hosting after the
[directory experiment](../../logs/remote-panels.md#2026-12-18--deferred-directory-traffic).
Use the DASH-21 browser lookup fallback. The author supplies named modules.
The parent browser session fetches only exact declared URLs directly and
the frame verifies the returned bytes. Keep API bodies independent.

> Your browser contacts the listed publishers directly. A widget can choose
> which optional files to load and when. Even cache checks can reveal your
> network address, actions or information derived from private readings.
> Trust the author and publishers with this signal. Removing a file cannot
> recall code already running in a tab.

## Result

RoB approved browser-only loading and the warning above for incubation.
[Packaged measurements](../../logs/remote-panels.md#2026-12-18--browser-only-chart-delivery)
show 588 fewer bytes at readiness in the working example. No server file
route or allowlist change. Graduation still needs explicit owner review.
Evidence covers controlled HTTPS origins in Chromium. The earlier Firefox
directory results do not establish support for this implementation.

## Closeout review

### Component map

The [author build](../../../examples/widgets/build-incidents.mjs) pins the
[summary](../../../examples/widgets/history/summary.js), shared runtime,
chart and statement. The [manifest](../../../packages/shared/src/widget-manifest.ts)
includes loading mode under the existing grant. The
[session](../../../packages/client/src/widget-session.ts) separates file
lookup from credentialed requests. The [frame](../../../packages/server/src/widget-bootstrap.ts)
shares one import promise per optional name and keeps blob URLs live for
that mount. The [operator guide](../../board-configuration.md#approve-a-widget-request)
and Security details disclose selection timing and destinations.

### Test walkthrough

- [The same chart listed eagerly transfers before readiness](../../../e2e/widget-upgrades.spec.ts#L176)
  and [summary transfers no chart](../../../e2e/widget-upgrades.spec.ts#L190)
  distinguish transfer from evaluation.
- [Open, close and reopen share the snapshot and one chart download](../../../e2e/widget-upgrades.spec.ts#L204)
  uses a separately pinned evaluation marker. The chart refuses a different
  runtime object. [A label upgrade revalidates the shared chart on expansion](../../../e2e/widget-upgrades.spec.ts#L243)
  exercises the unmodified example.
- [Unavailable cases](../../../e2e/widget-upgrades.spec.ts#L267) warm the
  cache first. Corruption, redirect, withdrawal, an undeclared name and a
  changed pin preserve the summary. The publisher log catches even a
  followed redirect that ultimately fails. Changed code carries a marker.
- [Loading mode](../../../packages/server/test/widget-request.test.ts#L270)
  checks stale pins and refusal under the previous grant after repinning.
  [Only prerelease boards accept a binding with deferred code](../../../packages/server/test/widget-request.test.ts#L409)
  compares the same input. [Request disclosure](../../../packages/client/test/SecurityDetails.test.tsx#L24)
  checks the warning alongside access decisions.

### Whole-change review

The author chooses when to request a module and how to display rejection.
The parent owns exact destinations and download bounds. The sandbox keeps
its existing network restrictions. The example exposes failures explicitly.
The shared download path and frame verifier cover both loading modes.
Keeping the name check at both ends prevents unnecessary channel traffic
and independently restricts parent fetches. No further loader split needed.
