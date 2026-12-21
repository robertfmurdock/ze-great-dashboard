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

Today the [allowlist](../../../packages/server/src/allowlist.ts) requires
a bearer. Agree an explicit anonymous grant form. Omission, an invalid
credential or conflicting grants must never select anonymous access.
Keep authorization there, then let the proxy omit Authorization for the
approved anonymous call. Preserve existing module and page execution checks.
Disclose effective destination and access in Security details.

## Evidence

- Use the [installed harness](../archived/DASH-30-widget-test-harness.md)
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

## Plan

Use the existing module path for the first end-to-end example. Cover pages
under the prevailing approval contract without requiring a display-only mode.
Review grant syntax and applicable viewer policy with RoB. Require human
allowlist review. Keep the change behind `ENABLE_PRERELEASE_FEATURES=true`,
reject disabled input and guard execution. Publish the minimal public example
with the on/off release checks and operator guidance.
