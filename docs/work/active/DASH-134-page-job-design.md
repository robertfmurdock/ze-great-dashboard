---

area: remote-panels
review: allowlist
---

# DASH-134 — Design a separate opt-in job for page releases

## Outcome

Give administrators a reviewable way to delegate routine page upgrades
under [#124](https://github.com/robertfmurdock/ze-great-dashboard/issues/124)
while keeping manual exact approval as the default.

## Trust boundary

[RoB’s decision](../archived/DASH-132-page-release-approval.md#result)
requires explicit trust in every deployer on the dedicated origin with
the full reply. Decline delegation where owners require enforced execution
pins. Never inherit module approval.

## Feature flow

Start with the [module job](../../../examples/widgets/production-release.mjs).
Define how the administrator binds publisher, widget, production source,
page origin, policy, disclosure, endpoint, resource, credential reference
and viewers. The deployer can only trigger. Resolve once, verify declared
files, archive and activate one exact board and grant. Recheck current
policy and revocation on rollback without resolving production again.

## Evidence

Reproduce the [local trial](../../logs/remote-panels.md#pairing-a-board-and-grant)
with separate publication and API origins. Show reload and rollback on
the packaged host, disabled refusal, enabled success and an unchanged active
pair after each isolated scope or byte change. Show a module approval alone
cannot advance a page. Document which dependencies remain publisher-controlled
and how operators verify identity separation and cutover.

## Delivery

Design review first, `[none]`. Any implementation requires human review,
starts behind the shared preview switch and preserves runtime authorization.
Graduate only after owner review of both modes and trust disclosures.

## Plan

Identify which artifact inventory the administrator can verify and where
the protected job obtains approval independently of the release. Review
the proposed interface and failure evidence before adding delegation.
