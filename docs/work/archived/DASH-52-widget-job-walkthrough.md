---

area: remote-panels
review: design
---

# DASH-52 — Launch a local widget release from a promotion record

## Outcome

An administrator following the [job guide](../../widget-production-releases.md)
can run one synthetic promotion through a packaged candidate without writing
Dashboard-specific glue. [DASH-51](../archived/DASH-51-widget-release-setup.md#where-the-guide-stops)
found the policy, promotion, download and launch steps hidden in test setup.

## Trust boundary

[Ownership over extraction](../../implementation-status.md#product-principles)
requires admin-controlled policy, source, output and launch. Use a protected
local record to stand in for authenticated promotion. Explain who may write
it and why a file alone cannot prove provenance. Expose only a no-input
trigger. Keep secrets out of records and board files.

## Feature flow

The [walkthrough](../../../scripts/production-walkthrough.mjs) publishes
synthetic files and supplies a private promotion record. The
[caller](../../../examples/widgets/local-production-job.mjs) pins reviewed
bytes and checks the exact source. [productionJob](../../../examples/widgets/production-release.mjs)
checks the HTTPS downloads against those pins. Each candidate reads active.json
once for YAML and host settings. The [launcher](../../../scripts/browser-fixture.mjs)
starts the packaged hosts with a separate synthetic bearer.

## Evidence

Repeat the [two releases](../archived/DASH-51-widget-release-setup.md#execution-log)
from a clean built checkout with only the published steps. Observe the error
correction on reload and rollback with production lookup unavailable. Start
from a valid release and separately redirect an artifact and substitute a
different source. Neither may replace the active pair. Verify the guide
works without importing fixture readers or hand-editing grants.

## Delivery

[none] for preview example and instructions only. No hosted integration,
new approval mode or graduation.

## Plan

Complete. Keep the job in preview.

## Execution log

2026-12-22 — Replaced the browser setup’s in-memory job readers. The first
packaged launch exposed a missing schema header. See the
[launch decision](../../logs/remote-panels.md#2026-12-22--local-widget-launch).

## Closeout review

### Test walkthrough

- [Promotion checks](../../../scripts/production-walkthrough.mjs#L24) compare
  active.json byte for byte with v1 after each refusal. Bypassing the source
  check let v2 through. Ignoring HTTP status produced a digest error instead
  of the required 302 rejection. Restored both checks.
- [Candidate preparation](../../../scripts/production-walkthrough.mjs#L35)
  accepts the same v2 after removing the redirect, deletes promotion.json
  and recovers the original record. The [reload rows](../../../e2e/widget-upgrades-deployments.spec.ts#L341)
  for fixed and restored each wait for the prior message, reload once and
  require the other message in the checkout frame. A mismatched grant
  cannot deliver the API error to that frame.

### Whole-change review

The example uses the existing launch boundary and a single source of board
and grant settings. The publisher still shares synthetic file generation
with the unit tests. The caller imports no fixture readers. A separate CLI
would duplicate the launcher without proving production isolation.

## Result

Ran the guide from a clean source copy with fresh dependencies. The packaged
candidate changed “No incidents” to “Incident feed incomplete” and rollback
restored the known defect without production lookup. The simulation cannot
prove promotion provenance, job permissions, serialization or fleet cutover.
