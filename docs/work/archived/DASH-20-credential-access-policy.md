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

Implemented for incubation in `846129f` and `502e90f` as `[minor]`.
Ordinary validation reports the fingerprint in either mode. Credential
enforcement remains behind `ENABLE_PRERELEASE_FEATURES=true`.

## Result

RoB completed the human allowlist review on 2026-12-18 and approved the
prerelease boundary through `502e90f`. The [packaged scenarios](#test-walkthrough)
show that a viewer policy change blocks source reads and direct widget requests
until the deployment administrator approves the replacement. Each hostname needs
its own approval, including explicit `public` for unauthenticated use.

This closes the incubation work. No individual deployment was approved.
DASH-18 and viewer enforcement still require owner review for stable support.
Before requiring pins on supported installations, apply the
[breaking change rules](../../contributing.md#contribution-checks) and extend the
[preview migration guide](../../board-configuration.md#migrate-an-existing-deployment-to-viewer-approval)
with supported rollout evidence. No live provider or AWS deployment was used.

## Closeout review

### Component map

1. Administrators run [validation](../../board-configuration.md#approve-viewers-for-credentialed-access)
   locally. The [shared policy](../../../packages/shared/src/viewer-policy.ts)
   normalizes the same issuer, audience and authorization used by the verifier.
2. [AWS packaging](../../../packages/aws/src/release.ts) compares the saved
   parameter. Lambda and ECS pass it through as a server setting. Hosted Node
   deployments take an independent setting per hostname.
3. [Startup](../../../packages/server/src/startup.ts) preserves required-auth
   blocks and checks the loaded board before credentials. The existing allowlist
   still owns every proxy destination and widget grant.

### Test walkthrough

- The [packaged CLI and Lambda](../../../scripts/test-viewer-policy.mjs#L41)
  compare both inspectors. Ordinary validation reports the same pin in both modes
  without subject IDs or issuer. The runtime exercises a signed viewer across a panel GET and
  direct widget POST. Panel edits, credential and signing key rotation preserve
  access. Adding a subject blocks both calls without upstream traffic until
  reapproval. Removing auth blocks them again. The [AWS release check](../../../scripts/test-packaged-configuration.mjs#L469)
  exercises missing approval, parameter refresh, public approval and rollback.
- [Viewer approval before credential resolution](../../../packages/server/test/viewer-policy.test.ts#L67)
  isolates each verifier input, including narrowing and removal. Prior startup
  admitted them. The local delegated Entra and widget-only cases exclude a
  second credential path. Equivalent legacy subjects and claim sets catch
  serialization of unrelated or unordered inputs.
- [A hostname cannot inherit process approval](../../../packages/server/test/viewer-policy.test.ts#L216)
  starts two different policies, then removes the public host's pin. Allowing
  inheritance admitted the host. Existing [re-pinned code and policy](../../../packages/server/test/widget-request.test.ts#L292)
  scenarios still deny replacements under old grants.

### Whole-change review

Design review found delegated Entra files outside the AWS credential map.
The shared comparison now covers them independently. No per-route checks are
needed because the board and capabilities are fixed at boot. Test review
separated key rotation from panel and token changes and gave each host a
different policy. Controlled services prove the packaged behavior locally.
Provider membership and administrator control of deployment files remain external.

### Process retrospective

Trace adapter credential reads before choosing a helper by its name. The local
file case exposed a distinction the credential-map comment obscured.
