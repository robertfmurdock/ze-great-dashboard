---

area: remote-panels
review: allowlist
---

# DASH-28 — Allow trusted image origins for request widgets

## Outcome

An administrator can opt a pinned widget into external images and withdraw
that permission while keeping the widget installed. Viewers can still read
names and the underlying status when avatars cannot load.

## Trust boundary

RoB approved opt-in image origins for implementation. An image URL can carry
any part of the private reply, even if decoding fails. Explain this and shared
hosting during review. Authors describe expected URL contents. Administrators
decide which recipients to trust. The browser enforces destinations. No image
proxy, URL-content inspection or per-image approval.

## Feature flow

The author declares exact HTTPS origins and a reason in the pinned manifest.
The administrator approves the declared list through the server grant without
retyping it, or leaves images off. A board edit cannot grant access.
Without approval the request frame inherits `default-src 'none'` for images.

```mermaid
flowchart LR
  M[Pinned declaration] --> G{Matching server approval?}
  G -->|Yes| A[Declared origins in img-src]
  G -->|No| B[External images blocked]
  A --> F[Sandboxed widget]
  B --> F
  F --> V[Name and status with optional avatar]
```

Show effective permissions in Security details where available. Keep script,
connection, referrer and sandbox policies independent.

## Evidence

- Use a packaged directory fixture and controlled HTTPS origins. Withhold
  approval, approve, then withdraw it and check a fresh frame each time.
  Only the approved case displays a remote avatar. Verify provider traffic
  and absence of dashboard credentials, upstream bearer and referrer.
- Starting from approval, try a different origin directly and via redirect.
  Its log stays empty. Direct fetch and script attempts to the image-only
  provider fail. Reject wildcards and paths. Changing the list requires fresh
  approval, even after repinning. A board or frame URL edit alone cannot
  expand a live widget's permissions.
- Compare the existing panel with approved, withheld and failed images at
  laptop and wall sizes. Keep names, stale or failed readings and local
  fallback legible. Verify effective origins after withdrawal.

## Plan

Complete in incubation. Graduation requires separate owner approval.

## Delivery

[Issue #109](https://github.com/robertfmurdock/ze-great-dashboard/issues/109).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.
Require human review of any proxy allowlist change.

## Execution log

2026-12-18 — Bound image approval to a second manifest pin. Existing documents
retain their policy, so [revocation requires a reload](../../logs/remote-panels.md#2026-12-18--image-grants-and-running-frames).
Visual review exposed unreadable text in the first directory fixture. The
example now supplies its own contrasting surface.

## Result

RoB approved the allowlist change in `0cc9885` on 2026-12-18 after confirming
that approval covers all images on each trusted HTTPS origin. The manifest
pin binds the provider list. Individual images need no review.

[Authors](../../widget-author.md#display-optional-avatars) can declare providers.
[Administrators](../../board-configuration.md#approve-external-images) can approve
or withdraw all of them without changing the request grant. No contributor
slot or upstream authority changed. Evidence uses local packaged deployments
with different grant settings, not a live production rollout.

## Closeout review

### Component map

[The manifest](../../../packages/shared/src/widget-manifest.ts) validates the
declaration. [The allowlist](../../../packages/server/src/allowlist.ts) matches
the credentialed binding and image pin once for Security and the
[frame policy](../../../packages/server/src/widget-frame.ts). Both ends use
the same publisher calculation. [The session](../../../packages/client/src/widget-session.ts)
checks the image frame query before transferring data and reports active
origins to [Security](../../../packages/client/src/widget-presentation.tsx).

### Test walkthrough

- [Image origin cases](../../../packages/server/test/widget-request.test.ts#L110)
  admit the exact origin only in preview and reject paths and wildcards.
  [Fresh frame and Security agree](../../../packages/server/test/widget-request.test.ts#L133)
  failed for withheld and repinned rows when the approval comparison was removed.
- [Approved avatar loads without credentials or referrer](../../../e2e/widget-upgrades-deployments.spec.ts#L81),
  [withdrawal restores the initial on a fresh board](../../../e2e/widget-upgrades-deployments.spec.ts#L91)
  and [redirect to an undeclared provider keeps the initial](../../../e2e/widget-upgrades-deployments.spec.ts#L104)
  compare the member and failed reading with HTTPS traffic at 1366×768 and 3840×2160.
- [An image grant cannot fetch, run scripts or load another host](../../../e2e/widget-upgrades-deployments.spec.ts#L122)
  checks the same provider logs. [A redirected image frame cannot start an exchange](../../../e2e/widget-upgrades-deployments.spec.ts#L155)
  lost its navigation warning when the query comparison was removed.
- [Withdrawal distinguishes the running frame from a fresh load](../../../packages/client/test/SecurityDetails.test.tsx#L18)
  failed before adding the two disclosures.

### Design and test review

Keep authorization on the server and enforcement in browser CSP. The directory
shows the same name, failed build and host response age with an avatar or initial.
Split the visual cases by outcome so withdrawal starts from a loaded avatar.
A fresh deployment proves the changed policy, not automatic revocation in open tabs.
