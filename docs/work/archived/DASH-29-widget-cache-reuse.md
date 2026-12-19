---

area: remote-panels
review: design
---

# DASH-29 — When do entry-only widget upgrades reuse cached dependencies?

## Outcome

Give widget authors a way to measure what an entry-only update costs on
their target displays. Explain which conditions reproduced reuse and when
operators should budget for another full download.

## Starting evidence

The [packaged label upgrade](../../../e2e/widget-upgrades.spec.ts#L303)
received 304 responses for both runtime and chart. The
[DASH-26 experiment](../../logs/remote-panels.md#2026-12-18--larger-module-graphs)
transferred both bodies again even with just those two dependencies.
Graph size alone cannot explain the difference. The certificate comparison below resolves this discrepancy.

## Feature flow and ownership

An author changes the entry label and publishes a newly pinned manifest.
The administrator approves the replacement. A viewer loads the updated
summary and opens the chart. The browser decides whether to reuse a cached
response. The publisher supplies validators and answers conditional requests.
The dashboard still verifies pins and isolates the frame. A missing chart
must remain visibly unavailable even when the old version was cached.

## Original plan

1. Reproduce both observations with dashboard-owned files and controlled
   HTTPS publishers. Start each case in a fresh browser context, load and
   expand the first version, then open the update in that same context.
   Confirm the runtime and chart URLs, bytes and pins stayed identical.
2. Use the same two-dependency build and Chromium version across both
   setups. Vary one difference at a time, starting with certificate trust,
   parent scheme, publisher site and navigation method. Keep the production
   sandbox and integrity checks intact. Reverse any apparent trigger and
   repeat before attributing a cause.
3. Record a repeatable comparison and its limits. Check the
   [author guidance](../../widget-author.md) against the findings. If the
   difference disappears, document the closest reproduction and remaining
   uncertainty.

## Evidence

For each load, record browser version and settings, origins, cache headers,
ETag, If-None-Match, status and transferred body bytes per file. Separate
summary from expansion and policy from code. Pair publisher logs with
browser cache observations and visible results. A missing request alone
could mean the chart never loaded. Distinguish a local cache hit, a 304
and a new body. Reuse the packaged withdrawal and changed-pin controls
to check that cached content cannot mask a failed validation.

## Delivery

Investigation and guidance only, expected `[none]`. No new cache policy,
proxy or grant changes. Independent of [DASH-24](../active/DASH-24-graduate-request-widgets.md).
If a dashboard defect affects the supported contract, bring the reproduction
to graduation review and scope the fix separately.

## Closeout review

### Component map

The [author procedure](../../widget-author.md#measure-an-entry-only-update)
follows the [history build](../../../examples/widgets/build-incidents.mjs)
through administrator approval, summary and chart expansion. The
[publisher](../../../scripts/widget-upgrades.mjs) records transfers.
Chromium chooses whether to send validators. The dashboard still enforces
the approved pins. No production changes or remaining implementation work.

### Test walkthrough

In “a label upgrade revalidates the shared chart on expansion”, the first
expansion warms the chart. The next click must show the list and both
dependencies must revalidate. The [comparison](../../logs/remote-panels.md#2026-12-18--entry-only-updates)
caught full transfers despite a working chart. “chart” and “changed pin”
in the unavailable scenarios kept the summary visible and disclosed failure
after a 404 and a 304 respectively.

### Whole-change review

Certificate handling alone reversed the result twice with each build.
That resolved the discrepancy without further site or navigation variations.
The existing scenarios distinguish transfer savings from a missing chart
and failed integrity. No extra release test or refactor would improve that
distinction. Budget for full transfers on unmeasured displays.
