---

area: test-architecture
review: standard
---

# DASH-64 — Keep installed widget checks focused on package behavior

## Outcome

Maintainers can locate authorization failures without rebuilding a TLS service and launching a
dashboard for every rule.

## Trust boundary

Administrators own grants. Preserve exact recipient checks, zero unauthorized upstream calls
and observations of browser traffic. In-process tests cannot establish certificate trust or
package resolution.

## Feature flow

The [installed fixture](../../../scripts/widget-install/contracts.spec.mjs#L97) serves
HTTPS and starts the installed host for delivery tests. [Startup settings](../../../scripts/widget-install/contracts.spec.mjs#L240)
use the installed starter without an upstream. The [widget route](../../../packages/server/test/widget-request.test.ts#L67)
accepts a verifier decision before matching a grant and calling the upstream.

## Evidence

Pair an eligible request with a wrong grant and an excluded viewer. Verify the refusal and
zero calls. A forwarded rejected request must fail even if the response still says denied.
Keep installed checks for real TLS rejection, startup, credential isolation, browser delivery
and the OpenSSL-free starter.

## Delivery

`[none]` Test scope only. Preserve both anonymous and bearer evidence. Leave the stalled
callback to [DASH-63](../archived/DASH-63-widget-timeout-evidence.md).

## Plan

Complete. Keep process and TLS checks where the installation itself can fail.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

2026-12-22 — The route delegates subject admission to the verifier. Returning an
outsider identity is a successful verification. Supply the verifier's denial instead
and check real signed policy decisions separately.

## Result

Two local one-worker runs of `node scripts/test-widget-install.mjs` on the same build
reported 27.9s and 27.2s for 27 cases before, 22.1s and 21.7s for 24 afterward.
Counting the executed cases that call each fixture, dashboard subprocess launches fell
from 19 to 16 and HTTPS key generations from 19 to 13. Three starter and five in-process
preview cases stayed unchanged. These runs measure the installed Playwright suite only.
No CI or whole-gate improvement is inferred.

## Closeout review

### Test walkthrough

- [Authorized viewer and verifier denial](../../../packages/server/test/widget-request.test.ts#L341)
  use the same eligible bearer request. Expect 200 and one upstream call, or 403 and
  none. An injected upstream call during denial preserved 403 but failed the zero-call
  assertion. [Different grant resource](../../../packages/server/test/widget-request.test.ts#L458)
  isolates the wrong grant. Restoring the correct resource returned 200 and failed
  the expected 403. Both controls were removed.
- [Anonymous proxy checks signed viewer](../../../scripts/widget-install/contracts.spec.mjs#L474)
  retains real discovery, signature verification and member versus outsider requests.
  [Unlisted subject](../../../packages/server/test/oidc-auth.test.ts#L151) checks the
  verifier separately. The route double proves only handling of that decision.
- [Removed bearer and untrusted certificate](../../../scripts/widget-install/contracts.spec.mjs#L447)
  still check visible failure and zero delivery. [Private reading and logo](../../../scripts/widget-install/contracts.spec.mjs#L324)
  checks the authorized POST and browser traffic. [Listener disposal](../../../scripts/widget-install/contracts.spec.mjs#L490)
  and both preview-off startup cases still launch real processes.

### Whole-change review

Viewer admission precedes grant selection, so one installed signed pair exercises the
common path. A wrong resource and a missing bearer share the same browser warning.
Keep the missing bearer through installation to cover omitted settings. Startup and
listener cleanup need no live upstream. Delivery cases retain fresh keys and services.
