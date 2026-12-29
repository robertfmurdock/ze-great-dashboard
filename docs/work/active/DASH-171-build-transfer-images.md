---

area: remote-panels
review: allowlist
---

# DASH-171 — Approve portrait origins per build transfer

## Outcome

Let an administrator approve portraits and artwork for a pinned build
request module on one exact board and panel. In
[#135](https://github.com/robertfmurdock/ze-great-dashboard/issues/135),
two builds can already share a roster and look up different commits.
The [board schema](../../../packages/shared/src/board-config.ts#L332)
and [server grant](../../../packages/server/src/allowlist.ts#L221)
both prohibit external images for these transfers.

## Trust boundary

Preserve operator ownership. Each approved image provider could receive
the full SHA, contributor names and service replies in image URLs. Show
the origins and that risk in Security details. The board author declares
images. Only the administrator can approve them for the exact package
and target. Keep existing grants image-free. Sharing a reply must never
share image permission. Keep script, direct connection and page rules intact.

## Feature flow

Extend the [two-build example](../archived/DASH-170-transfer-subscriptions.md#combined-example)
with the [image approval](../archived/DASH-28-widget-image-origins.md)
used by request modules. Match each panel's own `images_integrity` before
opening its frame. Recheck on replacement. Withdrawing image approval
must prevent further portrait loads without revoking the other panel's
approval. Preserve native build evidence when artwork is unavailable.

## Evidence

- Start with the reported rejection. In the installed
  [Tools fixture](../../../examples/widget-test/build.spec.mjs) and
  [packaged board](../../../e2e/crew-art.spec.ts), use controlled saved
  portrait, Gravatar and overlay responses. Check decoded images, one
  scheduled roster request per tick and separate lookups for two SHAs.
- From a working pair remove one image approval, then separately try a
  stale pin and the other panel's grant. Observe zero unauthorized image
  requests, including after frame replacement. Swap which panel leads the
  shared read to expose inherited permissions. Verify an unlisted image,
  a script and a direct fetch to an image provider remain blocked.
- Compare image-free and approved panels at laptop and wall sizes. Check
  readable names when decoding fails, native status and keyboard disclosure.

## Delivery

`[minor]` preview feature. Human allowlist review required. With preview
off reject the transfer. With `ENABLE_PRERELEASE_FEATURES=true` exercise
both grant states. RoB reviews the new data recipients before graduation.

## Plan

Reproduce with the installed fixture. Review with RoB how a missing or
withdrawn image pin affects the existing service session. Then deliver
validation, server authorization, frame restrictions, disclosure, operator
guidance and the paired examples together.
