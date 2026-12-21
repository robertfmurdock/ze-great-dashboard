---

area: remote-panels
review: allowlist
---

# DASH-39 — Permit an explicitly anonymous widget request

## Outcome

An operator can grant a widget access through Dashboard to one public API
without inventing a bearer ([#120](https://github.com/robertfmurdock/ze-great-dashboard/issues/120)).
A publisher fetching its own weather data directly needs no such grant.
Use this path when the dashboard proxy is actually needed.

## Trust boundary

An anonymous upstream call still originates on the operator's network.
The administrator owns the destination, exact pinned package and resource
scope. Board access rules still apply. Every authorized viewer can submit an
arbitrary body and read the reply. Only the service knows what that body
does. This grant conveys no additional board readings or viewer identity.

## Feature flow

The administrator chooses exactly one of `anonymous: true` or `credential` in
[WIDGET_GRANTS](../../board-configuration.md#approve-a-widget-request).
[Startup](../../../packages/server/src/startup.ts) requires preview and viewer
approval for either. The [allowlist](../../../packages/server/src/allowlist.ts)
matches the configured pin, endpoint and resource exactly once before checking
bearer availability and page origin. Board access precedes direct calls.
Only an explicit anonymous match supplies a null token to the
[exchange](../../../packages/server/src/widget-exchange.ts). OIDC Security
details use the same permissions. Modules and pages retain their execution checks.

## Evidence

- Use the [installed harness](DASH-30-widget-test-harness.md)
  with a controlled HTTPS endpoint. A pinned module submits the original POST
  body and renders a changed reply. Observe no Authorization, viewer cookies
  or added board context upstream. Compare a working credentialed grant.
- Remove that credential and observe zero calls. From the accepted anonymous
  case change package, destination, resource and viewer access separately.
  Include ambiguous grants and direct route attempts. Assert no upstream calls
  per refusal. A redirect must not reach another destination.
- Exercise an approved publisher page against the same public service.
  Withhold page approval and verify anonymous access cannot authorize framing.
  Check a failed exchange remains visible and cannot imply healthy data.

## Delivery

`[minor]` preview only. Existing bearer grants keep their behavior.
RoB approved the allowlist in `7bf5e54` for incubation on 2026-12-21.

## Plan

RoB approved the grant syntax and unchanged viewer policy on 2026-12-21.
Complete for preview. [DASH-24](../active/DASH-24-graduate-request-widgets.md)
tracks separate owner review for graduation.

## Execution log

2026-12-21 — Added strict grant alternatives, transport and disclosure,
[operator example](../../board-configuration.md#approve-a-widget-request)
and installed HTTPS scenarios. Prior presentation failed to distinguish access.
Temporarily emitting `Bearer null` broke the exact headers assertion. Taking the
first matching grant returned 200 for duplicates and conflicts. Restored both
guards and reran the focused tests.

## Closeout review

- [Installed contracts](../../../scripts/widget-install/contracts.spec.mjs#L347)
  change the queue count after the first render and inspect the original POST
  and absent headers. The adjacent redirect case checks both failure displays
  and the actual paths reached. The page pair holds the API constant and
  removes only origin approval. Signed member and outsider cases cover both
  access modes. Startup rejects both with preview off.
- [Route cases](../../../packages/server/test/widget-request.test.ts#L120)
  isolate binding changes, conflicting grants and missing secrets. The
  [disclosure cases](../../../packages/client/test/SecurityDetails.test.tsx#L138)
  distinguish bearer, anonymous and stale bindings at the rendered interface.
- The browser cannot select the mode. Matching before secret lookup prevents
  a revoked credential from silently activating a competing anonymous grant.
  Local HTTPS proves transport only. Operators still need to review what the
  server network can reach and what the service permits.

## Result

Closed on 2026-12-21 after RoB’s allowlist approval. The full check passed
for `7bf5e54`, including the installed module and page cases above. Operators
can now grant anonymous upstream access in preview. Existing deployments
retain their viewer and credential requirements until explicitly reconfigured.
