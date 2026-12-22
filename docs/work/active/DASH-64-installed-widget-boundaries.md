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

The [release fixture](../../../scripts/widget-install/contracts.spec.mjs#L97) creates a
certificate, service and installed host. Compare its cases with [server requests](../../../packages/server/test/widget-request.test.ts) before moving variations.

## Evidence

Pair an eligible request with a wrong grant and an excluded viewer. Verify the refusal and
zero calls. A forwarded rejected request must fail even if the response still says denied.
Keep installed checks for real TLS rejection, startup, credential isolation, browser delivery
and the OpenSSL-free starter.

## Delivery

`[none]` Test scope only. Preserve both anonymous and bearer evidence. Leave the stalled
callback to [DASH-63](../archived/DASH-63-widget-timeout-evidence.md).

## Plan

Map each assertion to the package, process, route or browser behavior it proves. Move
redundant rule permutations to the real server interface. Retain distinct installed wiring
failures, measure launches and key generation, and keep mutable services fresh.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).
