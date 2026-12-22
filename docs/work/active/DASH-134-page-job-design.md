---

area: remote-panels
review: allowlist
---

# DASH-134 — Extend the protected release example to request pages

## Outcome

Let an administrator opt a publisher-hosted request page into
[DASH-50’s deployment workflow](../../widget-production-releases.md).
After an ordinary deployment, viewers see the publisher’s UI fix on
reload without anyone copying pins or editing grants by hand
([#124](https://github.com/robertfmurdock/ze-great-dashboard/issues/124)).
Manual exact approval remains the default.

## Trust boundary

[RoB’s decision](../archived/DASH-132-page-release-approval.md#result)
requires explicit trust in every deployer on the dedicated origin with
the full reply. Decline delegation where owners require enforced execution
pins. A module approval alone must still refuse a page. The administrator
owns the page approval independently of the release and board. The deployer
can only trigger the job.

## Feature flow

Extend [productionJob](../../../examples/widgets/production-release.mjs).
Keep its production lookup, archive, activation and rollback shared.

1. Resolve one version from the approved publisher and widget source.
   Check the manifest pin. For a page, require explicit approval for
   its dedicated HTTPS origin, policy and full JSON disclosure.
2. Verify the versioned HTML and policy bytes. The publisher controls
   subsequent navigation and dependencies, so the HTML digest proves
   only what the job downloaded.
3. Emit the [existing page grant](../../../examples/widgets/pages/grants.json)
   with `page_origin` and the exact manifest pin. Preserve the administrator’s
   endpoint, resource, credential reference and viewer restrictions.
   Archive and activate the matching board and grant together.
4. On rollback recheck the saved pair against current approval and
   revocations without resolving production again.

## Evidence

Start with a working module deployment in the [job tests](../../../scripts/production-release.test.mjs).
Show the current page refusal, then prove the same page succeeds only
with page approval and preview enabled. From that accepted candidate
vary origin, disclosure, HTML, policy and access scope individually.
Each refusal, disabled preview and a revoked rollback must leave the
active pair unchanged. Keep the module cases passing.

Repeat the [local trial](../../logs/remote-panels.md#pairing-a-board-and-grant)
with separate publication and API origins in the [packaged deployment suite](../../../e2e/widget-upgrades-deployments.spec.ts).
Show the corrected message for the same API error after reload and the
old message after rollback. Document what operators must verify about
production identity separation and fleet cutover.

## Delivery

`[none]` for this plan. `[minor]` for the preview example extension.
Human review required for the page approval contract.
Keep the example under the existing `ENABLE_PRERELEASE_FEATURES`
switch. No new runtime settings, allowlist changes or separate workflow.

## Plan

1. Review the page-specific administrator input and refusal cases against
   the existing module approval.
2. Extend the example, its tests and the same operator walkthrough together.

## Execution log

RoB chose to reuse the protected job. The separate decision is whether
the administrator trusts the page origin with the reply.
