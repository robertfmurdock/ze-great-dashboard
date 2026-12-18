---

area: access-control
review: allowlist
---

# DASH-20 — Bind dashboard credentials to an approved viewer access policy

## Outcome

A server administrator can approve who may use a deployment's upstream credentials
once. Editors can change panels, layout and display settings without renewing that
approval. Changing the effective viewer access policy requires a fresh approval
before the dashboard can use built-in source or widget credentials.

## Trust boundary

**Ownership over extraction.** Today a board editor can broaden access or remove
authentication while existing credentials and widget grants remain active. The
administrator must control the approval independently of the board, per deployment.
All named boards currently share one policy. Keep individual widget grants and
source allowlists in force. Approval grants no new destinations or API privileges.

Pin the effective issuer, API audience and authorization rule used by the
[server verifier](../../../packages/server/src/oidc-auth.ts). Include subject IDs
or the claim key, permitted values and any/all rule as applicable. Compare for
equality even when access narrows. Normalize equivalent legacy subject syntax,
set ordering and duplicates. Exclude unrelated configuration, rotating provider
keys and secret values. The browser client ID currently has no role in the proxy's
token decision. Revisit the fingerprint if verifier inputs change.

Public access requires deliberate administrator approval. A missing auth block or
suppressed warning cannot supply it. Preserve existing stricter deployment blocks.
The pin covers the configured rule. The identity provider still controls group
membership and claims.

## Feature flow

1. Give the administrator a way to inspect the effective policy and generate a
   deterministic fingerprint locally. Store approval separately in server settings.
2. At startup compare the loaded policy with this deployment's approval before
   resolving protected credentials. Use the same policy for viewer verification.
3. On a missing or mismatched approval for protected credentials, block the
   deployment with actionable diagnostics. Keep policy contents and secrets out
   of public errors. Recover by restoring the approved policy or explicitly
   approving the reviewed replacement and restarting.

## Evidence

- Start with a working restricted board. Exercise a built-in read and a direct
  widget POST. Change issuer, audience, authorization mode, subjects, claim key,
  values, match rule and removal of authentication independently. Verify blocked
  startup, no credential lookup and zero credentialed requests. Demonstrate that
  skipping the comparison exposes the previously permitted reading to a new viewer.
- Reorder subjects, use equivalent legacy syntax, edit a panel and rotate credentials
  or signing keys independently. The same approval still works. A replacement
  widget still needs its own grant. Hashing the whole board should fail this test.
- Prove explicit public approval and recovery after reapproval. Two hostnames on
  one listener must use their own approvals. Exercise the packaged server with
  controlled identity and upstream services. No live tenant or consumer required.

## Delivery

Expected `[minor]` for an incubating contract. Require human allowlist review.
Preserve supported deployments with incubation off. Document migration and
apply the [breaking change rules](../../contributing.md#contribution-checks) before
requiring approval on existing supported installations. This work can ship
independently of widgets.

## Plan

Agree on the approval format, operator workflow and migration with the owner.
Prove the policy comparison and startup behavior in both modes, then review
all credential paths. Require this protection before graduating
[DASH-18](../archived/DASH-18-widget-requests.md) to supported use.
