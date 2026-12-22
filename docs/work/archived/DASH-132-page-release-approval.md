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

Review complete. [DASH-134](../active/DASH-134-page-job-design.md)
owns the future opt-in design. Keep #124 open.

## Execution log

The [local trial](../../logs/remote-panels.md#2026-12-22--delegating-a-page-release)
advanced and restored exact pairs on packaged hosts. Four candidate
refusals and a revoked rollback preserved the active file. Different
HTML on navigation received the synthetic reply after the original
download verified. No trial code, delegation or allowlist change shipped.

## Closeout review

### Evidence walkthrough

[Pairing a board and grant](../../logs/remote-panels.md#pairing-a-board-and-grant)
distinguishes a local atomic selection from a production rollout.
[The navigation comparison](../../logs/remote-panels.md#which-document-got-the-reply)
shows why the receiving origin matters even with immutable release URLs.

### Whole-change review

The existing module job correctly refuses pages. Extending a module
approval would give a different group access to the full response.
The trial establishes feasibility under dedicated origin trust only.
No operational controls or production cutover were proven.

## Result

RoB accepted a future opt-in design only when the administrator trusts
every deployer on the dedicated origin with the full reply. Manual exact
approval remains the only current page path. Use modules where the host
must enforce executable pins.
