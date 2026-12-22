---

area: remote-panels
review: allowlist
---

# DASH-50 — Keep a board and its widget in sync on deployment

## Outcome

A team maintains a board alongside its request widget. After publishing a
UI fix, its normal production deployment should put the board on that
immutable release. Viewers see the fix on reload. Once an administrator
opts in, routine releases need no admin stack update, privilege change,
separate GitHub variable or manual pin copying. See
[#124](https://github.com/robertfmurdock/ze-great-dashboard/issues/124).

## Trust boundary

Today the administrator approves each exact package. Keep that default.
Shared maintenance alone grants no access. Opting in would trust future
code from a specific publisher for a specific widget with the full approved
response. The administrator must control the production release source,
widget identity, endpoint, resource, credential, viewer restrictions and
disclosures independently of the board and publisher. Changes outside
that scope require fresh approval. Secrets stay server-side.

## Feature flow

The [protected job](../../../examples/widgets/production-release.mjs) issues
an exact grant for each verified module release while preserving the runtime
[allowlist](../../../packages/server/src/allowlist.ts). The ordinary deployer
must be able to trigger this step without gaining authority to edit policy
or write arbitrary grants.

```mermaid
flowchart TD
  A[Administrator sets release policy] --> C{Eligible production release?}
  B[Deployer triggers protected job] --> C
  C -->|Yes| D{Artifacts verified and scope unchanged?}
  C -->|No| E[Keep previous deployment]
  D -->|No| E
  D -->|Yes| F[Archive exact board, grant and version]
  F --> G[Replace active record and launch pair together]
```

Resolve the latest eligible release once per deployment. Keep versioned
URLs and immutable caching. A mutable loader would defeat pinning. For
pages, a verified HTML download cannot attest later navigation or code
served by the trusted origin.

## Evidence

- Use a fixture publisher and two immutable releases. Deploy a visible
  error-state fix with unchanged admin inputs. Reload the packaged board,
  verify the new UI and matching grant, then roll back from the recorded
  version and pins without resolving latest again. Check current policy
  still permits rollback.
- Without opt-in, prove the second release gets no access. With opt-in,
  vary each protected field independently, substitute a board-selected
  release, corrupt bytes or interrupt activation. Show the old pair remains
  usable, no mixed pair goes live and denied requests make zero upstream
  calls. Verify revocation prevents further advancement.

## Delivery

`[none]` for the decision. **Human allowlist review required** before
changing approval authority. Any new contract starts as `[minor]` behind
`ENABLE_PRERELEASE_FEATURES=true`. Prove disabled input is rejected and
cannot execute, then prove the workflow enabled. RoB reviews the trust
model and evidence before graduation.

## Closeout review

On 2026-12-22 RoB confirmed the administrator owns the decision to trust
future releases. [Authority trace](../../logs/deployment-security-posture-log.md#2026-12-22--dash-50-production-release-trust)
and [operator instructions](../../widget-production-releases.md) cover the
cost, compromise boundary and return to manual pins. The preview example
trusts the production reader and issues exact grants outside the server.
One generated board prevents extra copies of an approved binding. Neither
the runtime allowlist nor the supported board contract changes.

### Test walkthrough

- [Protected job](../../../scripts/production-release.test.mjs#L46) deploys
  two versions. A trigger argument cannot select the old one. Faults in
  approval, origin, disclosure, bytes or archive creation leave the same
  usable pair. Retained records check unchanged scope and revocation and
  count production lookups. Removing the preview, opt-in, revocation,
  viewer, import and rollback checks and accepting a trigger argument
  exposed ten failures before restoration.
- [Malformed auth](../../../scripts/production-release.test.mjs#L83) previously
  activated a second public release when approval was public and auth was
  false. Only omitted auth now selects public mode. The shared schema rejects
  malformed input before activation. [Viewer rollback](../../../scripts/production-release.test.mjs#L176)
  changes only the approved subject between releases. Removing the rollback
  comparison let the request reach the immutable archive check instead.
- Existing [different grant](../../../packages/server/test/widget-request.test.ts#L435)
  routes check 403 and zero upstream calls for package and scope mismatches.
- The [publisher](../../../scripts/production-fixture.mjs) generates an
  incorrect empty state then a visible error for the same response. The
  [reload scenarios](../../../e2e/widget-upgrades-deployments.spec.ts#L341) route API
  calls between two packaged startup configurations. The shared shell and
  frame stay on the original host. This isolates the changing board and
  proxy grant. Switching the frame origin during setup broke its handshake.

## Result

On 2026-12-22 RoB approved the protected job’s trust model and evidence.
An administrator can delegate routine deployment of a pinned module while
retaining control over the production source, data scope and viewers.
Every deployment still requires an exact grant. Manual approval remains
the default.

The example generates a preview request panel. Keeping the preview check
prevents activating a board the supported runtime would reject. The
operator owns CI identity separation, production provenance and the live
traffic switch. The fixture proves local record replacement and packaged
behavior. It cannot establish production permissions or fleet atomicity.

## Plan

Closed after owner review. [DASH-24](../active/DASH-24-graduate-request-widgets.md)
owns supported request widgets and the corresponding release job check.
[DASH-51](DASH-51-widget-release-setup.md) compares setup and
maintenance with manual approval.
