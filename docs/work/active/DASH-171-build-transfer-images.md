---

area: remote-panels
review: allowlist
---

# DASH-171 — Approve external images independently on each build transfer

## Outcome

Let an administrator approve external images for a pinned build request
module on one exact board and panel, regardless of which permitted fields
it receives or whether it shares reads. The widget chooses the artwork
and how to match a portrait to a person. In
[#135](https://github.com/robertfmurdock/ze-great-dashboard/issues/135),
two builds can already share a roster and look up different commits.
The [board schema](../../../packages/shared/src/board-config.ts#L332)
and [server grant](../../../packages/server/src/allowlist.ts#L221)
both prohibit external images for these transfers. The
[build slot](../../../packages/client/src/BuildRequest.tsx#L68) also
refuses to start a transfer with an image binding.

## Trust boundary

Preserve operator ownership. Each approved image provider could receive
the full SHA, contributor names and service replies in image URLs. Show
the origins and that risk in Security details. The board author declares
images. Only the administrator can approve them for the exact package
and target. Keep existing grants image-free. Sharing a reply must never
share image permission. Keep script, direct connection and page rules intact.

## Feature flow

Apply the [existing image approval rules](../../board-configuration.md#approve-external-images)
to the panel's single transfer grant. Match `images_integrity` to the exact
manifest pin. A missing or stale image pin blocks external images while
the otherwise authorized service and selected fields keep working.
Never copy approval to a replacement release.

To withdraw, remove only that image pin and restart all replicas. Existing
frames retain their original policy until replaced. Reload every open
board, including wall displays. Check the new frame's policy against its
own panel's grant. The other panel keeps its approval.

## Evidence

- Reproduce the rejection. Start with a names-only transfer and one-shot
  lookup. Change only image approval and verify the same names and service
  result with and without artwork. Keep the image-free manifest working.
- Extend the [two-build example](../archived/DASH-170-transfer-subscriptions.md#combined-example).
  In the installed
  [Tools fixture](../../../examples/widget-test/build.spec.mjs) and
  [packaged board](../../../e2e/crew-art.spec.ts), use controlled saved
  portrait, Gravatar and overlay responses. Check decoded images, one
  scheduled roster request per tick and separate lookups for two SHAs.
- From a working pair remove one image approval, then separately try a
  stale image pin. Compare running and new frame policies through restart
  and reload. Verify zero external image requests from the newly restricted
  frame, a working roster and both lookups, and decoded artwork on its
  sibling. Swap which panel leads the shared read to expose inherited
  permissions. Separately present only the sibling's transfer grant and
  verify no service access for the unapproved panel. Verify an unlisted image,
  a script and a direct fetch to an image provider remain blocked.
- Compare image-free and approved panels at laptop and wall sizes. Check
  readable names when decoding fails, native status and keyboard disclosure.

## Delivery

`[minor]` preview feature. Human allowlist review required. With preview
off reject the transfer. With `ENABLE_PRERELEASE_FEATURES=true` exercise
both grant states. RoB reviews the new data recipients before graduation.

## Plan

Reproduce with the installed fixture. Show RoB the recipients and the
running and replacement frame behavior for allowlist review. Deliver
validation, server authorization, frame restrictions, disclosure, operator
guidance and the paired examples together.
