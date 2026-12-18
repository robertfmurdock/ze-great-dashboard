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

## Plan

Run the fixture, then publish the comparison with build and browser versions,
reproduction steps and trade-offs. Carry findings into
[DASH-22](DASH-22-widget-upgrades.md) and [DASH-23](DASH-23-widget-lazy-loading.md).
Ask the owner to review any proposed change to withdrawal or disclosure before adoption.

[DASH-22's static import evidence](../../logs/remote-panels.md#2026-12-18--eager-upgrades)
provides a baseline for bare names. Compare ordinary bundler output and
dynamic imports against it. The eager build explicitly names each dependency.

The [Vite and Chromium probe](../../logs/remote-panels.md#2026-12-18--frame-and-cache-review)
found that bare names shared one instance during render. Keep the comparison
of after-mount loading, chart failure controls and transfer costs open.
