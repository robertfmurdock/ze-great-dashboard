---

area: remote-panels
review: design
---

# DASH-166 — Let one embedded widget follow production

## Outcome

An administrator can opt a particular embedded module into the same
[protected release job](../../widget-production-releases.md) as standalone
requests. Keep manual pinning as the default. A viewer sees the promoted
version on reload after deployment.

## Trust boundary

The administrator trusts future code from one production channel with
one reviewed reading or the service reply on one board and panel. The
publisher cannot change those settings. A board editor cannot opt in.
Keep the policy statement fixed. No new images, pages or combined access.

## Feature flow

Protected board snapshot and grants → authenticated promotion → verified
files → update one board entry and grant → immutable archive and active
record → ordinary server and client checks. Keep credentials separate.

## Evidence

Use the checked-in names, counts and incidents boards with local
promotions. Verify the effective grant through the server, both versions,
a sibling, a stale call, refused changes and rollback. Exercise the
existing whole-panel path alongside the new example.

## Delivery

Preview example only. No runtime update service or live deployment.

## Closeout review

### Test walkthrough

The [Testmints scenarios](../../../scripts/embedded-release.test.mjs)
pass the output through the real server authorizer. The original job
overwrote the manual board. A first adaptation changed a sibling that
shared an object with the target. Expanding aliases before editing fixed
the comparison. A missing check selection and a missing credential choice
each slipped through an early check. Both now leave the active file intact.

Promoted names and counts receive distinct bindings after upgrade.
Rollback restores the previous record. Withdrawing opt-in, removing the
target, changing disclosure or policy, and adding a reading import each
stop deployment. Existing module and page examples keep their own tests.

### Whole-change review

[The job](../../../examples/widgets/production-release.mjs) uses the
existing verification and activation path. One protected snapshot limits
which edits can travel with the code. Independent jobs based on different
snapshots could overwrite each other. Keep one writer per deployment.
The local tests simulate a promotion and verify files and permissions.
They cannot establish who controls production or prove a live cutover.

## Result

An administrator can [opt one embedded module into updates](../../widget-production-releases.md#update-one-embedded-module).
The deployment still carries exact pins. No runtime grant changes.
