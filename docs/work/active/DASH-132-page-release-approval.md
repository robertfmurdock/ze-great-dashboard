---

area: remote-panels
review: allowlist
---

# DASH-132 — Can a protected deployment advance a request page?

## Outcome

Decide whether an administrator can delegate routine HTML releases under
[#124](https://github.com/robertfmurdock/ze-great-dashboard/issues/124).
A UI fix should appear on reload after a normal deployment without copying
pins or changing the admin stack. [DASH-50](../archived/DASH-50-widget-release-policy.md)
demonstrated this for modules. Its [job](../../../examples/widgets/production-release.mjs)
rejects page manifests.

## Trust boundary

The administrator decides who may receive the full reply. A page pin
verifies a download. Every deployer on the [dedicated origin](../archived/DASH-32-widget-publisher-origin.md)
can influence what the browser runs on navigation. Keep manual exact
approval as the default. Module approval cannot authorize a page.

## Feature flow

Compare the [manual page grant](../../../examples/widgets/pages/grants.json)
with the [protected job](../../widget-production-releases.md). Trace one
ordinary deployment through the following proposed decision.

```mermaid
flowchart TD
  A[Deployer triggers job] --> B{Administrator approved this page and origin?}
  B -->|No| F[Keep active pair]
  B -->|Yes| C[Resolve production version once from approved source]
  C --> D{Verified release and unchanged scope?}
  D -->|No| F
  D -->|Yes| E[Archive version and pins and activate exact board and grant together]
```

The administrator fixes publisher, widget, page origin, endpoint, resource,
credential reference, viewers and disclosure. Keep credentials server-side.
The deployer selects neither release nor policy. Rollback uses a retained
pair under current policy without asking for latest again.

## Evidence

- Start with an accepted manual page and a working module deployment.
  Isolate the current page refusal. Compare two immutable fixture pages
  with the same scope and a visible change on the same API error.
  Identify which HTML, policy and asset bytes the job can actually verify.
- With synthetic data, serve different HTML on the same origin after
  [page verification](../../../packages/client/src/widget-session.ts).
  Compare the verified bytes with the page that completes the handshake
  and receives the reply. Determine who must be trusted with that data.
- For an affirmative recommendation, demonstrate reload and rollback on
  a packaged host. From an accepted candidate vary origin, disclosure,
  artifact bytes and access scope separately. Show each refusal preserves
  the active pair. Reject rollback to a revoked version. Local evidence cannot
  prove production identity separation or fleet cutover.

## Delivery

`[none]` for the decision. RoB reviews the origin trust and verification
limits before any new delegation. Preserve the runtime allowlist.
Any follow-up contract needs human review and starts in preview with
disabled refusal and enabled deployment evidence.

## Plan

1. Compare the existing approvals and run the navigation trial. If the
   requested integrity guarantee requires control of later execution,
   record the module option and the page limitation for review. Otherwise
   bring the paired deployment evidence and remaining risks to RoB for
   a decision. Keep the issue open until the agreed scope is resolved.
