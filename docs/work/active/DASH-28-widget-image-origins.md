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
The request frame currently inherits `default-src 'none'` for images.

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

Trace the grant through frame creation first. Define how revocation reaches
open boards and disclose when it takes effect. Deliver declaration, grant,
frame policy, review details, operator instructions and fixture together.
Keep the contributor slot unchanged.

## Delivery

[Issue #109](https://github.com/robertfmurdock/ze-great-dashboard/issues/109).
`[minor]` in incubation. Apply the [shared grant and release checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
for both switch settings and owner review before graduation.
Require human review of any proxy allowlist change.
