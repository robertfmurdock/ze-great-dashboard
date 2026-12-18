---

area: remote-panels
review: design
---

# DASH-21 — Choose how to load verified widget dependencies

## Outcome

Give widget authors a reproducible answer to how much ordinary bundler output
they can use. Recommend a loading approach for [#110](https://github.com/robertfmurdock/ze-great-dashboard/issues/110)
and identify any build step authors need. Keep the manifest syntax and loader API open.

## Trust boundary

**Ownership over extraction.** Today the [host](../../../packages/client/src/widget-session.ts)
downloads the entry and the [frame](../../../packages/server/src/widget-bootstrap.ts)
imports a verified blob. Giving the frame direct access to an asset origin would
let it send private data there. Preserve isolation throughout the experiment.

## Feature flow

Build an incident summary and an optional chart that both import a shared runtime.
Generate pins from production output. Mount the summary in a real isolated request
panel, open the chart and trace resolution from the blob through nested imports.

## Evidence

Try native static imports and dynamic `import()` first. Record the emitted specifiers,
browser errors, origin requests and execution markers. If resolution or verification
fails, compare a host-mediated lookup by declared identity under the same restrictions.
Show where verification happens and whether any bytes change afterward.

Use a runtime instance shared by identity, a tampered chart and an undeclared
destination to distinguish working resolution from unsafe execution. Record cold,
expanded and summary-only upgrade transfer sizes. Identify any unsupported cases
and the smallest viable alternative if neither approach meets [package acceptance](../../remote-panels-initiative.md#package-acceptance).

## Delivery

`[none]` for a repeatable local experiment and decision record. No production
schema, network permission or dependency commitment. Controlled origins suffice.

## Result

[Measurements and reproduction](../../logs/remote-panels.md#2026-12-18--loading-a-chart-after-render)
support bare names for [eager packages](../active/DASH-22-widget-upgrades.md)
and host lookup for a [deferred chart](../active/DASH-23-widget-lazy-loading.md).
This completes the comparison. Manifest syntax, loader API and owner approval
of disclosure and withdrawal remain open for deferred delivery.

## Closeout review

### Component map

The [author build](../../../experiments/widget-loader/run.mjs#L120) pins final
output. The [host](../../../experiments/widget-loader/host.jsx) mounts the
request panel's WidgetFrame with the production session and isolated bootstrap.
Only the fixture exchange resolves a chart name. The
[summary](../../../experiments/widget-loader/summary.js) owns expansion and
shows unavailable when the lookup or import fails.

### Evidence walkthrough

The [comparison](../../../experiments/widget-loader/run.mjs#L71) isolates
relative resolution (relative, dynamic) and URL lifetime (bare, eager).
In lookup, [origin checks](../../../experiments/widget-loader/run.mjs#L101)
distinguish delayed transfer from delayed evaluation. The
[chart](../../../experiments/widget-loader/chart.js) refuses a different
array even with equal values. Tamper and unknown start from lookup and
check failure, execution markers and destination traffic separately.

### Whole-change review

The probe separates author build choices from host authority without
changing production. Keep it local. Moving its exchange into shared code
would conflate asset and credential permissions before the API is settled.

## Follow-up investigation, 2026-12-18

[Native imports by URL](../../logs/remote-panels.md#2026-12-18--native-imports-by-url)
and the [two-browser comparison](../../logs/remote-panels.md#2026-12-18--browser-enforcement-and-package-approval)
refine the recommendation. Ordinary relative imports worked unchanged
through a dashboard package directory. Prefer this path for DASH-23
subject to review of server fetch authority. The browser handles module
resolution and integrity, but direct delivery still sent unapproved
queries and followed redirects. The [reproduction](../../../experiments/widget-loader/native.mjs#L133)
checks both publisher traffic and execution. This closes the investigation.
Production delivery and owner review remain on DASH-23.
