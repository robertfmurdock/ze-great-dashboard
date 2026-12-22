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

Show a runnable caller of [productionJob](../../../examples/widgets/production-release.mjs)
with protected settings, an exact source lookup and credential-free HTTPS
reads without redirects. Derive the policy pin from reviewed bytes. Read
active.json once for board YAML, board selection, viewer approval and grants.
Inject a synthetic bearer separately. Identify the single-panel and filename
limits and leave production identity, serialization and cutover to the operator.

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

Start at the factory call in [the fixture](../../../scripts/production-fixture.mjs).
Replace its in-memory inputs in a local example and exercise that caller
through the existing packaged launch and reload boundary.
