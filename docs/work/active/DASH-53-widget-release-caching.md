---

area: remote-panels
review: design
---

# DASH-53 — Clarify what withdrawing a widget release stops

## Outcome

Give publishers and administrators one consistent cache and withdrawal
procedure for a versioned request module. [DASH-51](../archived/DASH-51-widget-release-setup.md#whole-change-review)
found a year of freshness for every file in the job example while the
[author guide](../../widget-author.md#publish-and-pin) requires code
revalidation and an uncached policy.

## Trust boundary

[Evidence over assertion](../../implementation-status.md#product-principles)
requires separating a publisher's ability to stop new loads from the
administrator's ability to stop API access. Neither recalls delivered data.
Keep the existing grant and browser integrity checks.

## Feature flow

A publisher serves distinct version URLs. A viewer loads a module, then
reloads after the publisher withdraws a file. Explain what can still run in
an open frame, which files a new load rechecks and why the administrator
must remove the grant and replace serving instances to deny new requests.

## Evidence

Warm a real browser against the [release fixture](../../../scripts/incident-fixture.mjs#L105).
Withdraw the helper alone, then repeat independently for the statement.
Observe request headers, responses and execution on ordinary reload with
caching enabled and no Playwright routing that disables caching. Compare
against the current fresh responses. Verify a retained release still works
and a withdrawn file blocks a new load under the documented revalidation
procedure. Reuse separate grant denial evidence from DASH-51.

## Delivery

[none] for guide and fixture alignment. Keep runtime changes out of scope.

## Plan

Reproduce the warm reload first. Align the [job guide](../../widget-production-releases.md),
fixture and [manual steps](../../board-configuration.md#approve-a-widget-request)
with the author guide, distinguishing immutable bytes from HTTP freshness.
Retain both version upgrade and rollback checks.
