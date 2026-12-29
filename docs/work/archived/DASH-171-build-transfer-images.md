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
two builds share a roster and look up different commits. Only a build
with separate image approval should display the service's portraits.

## Trust boundary

Preserve operator ownership. Each approved image provider could receive
the full SHA, contributor names and service replies in image URLs. Show
the origins and that risk in Security details. The board author declares
images. Only the administrator can approve them for the exact package
and target. Keep existing grants image-free. Sharing a reply must never
share image permission. Keep script, direct connection and page rules intact.

## Feature flow

Apply the [existing image approval rules](../../board-configuration.md#approve-external-images)
to the panel's single transfer grant. The
[preview schema](../../../packages/shared/src/board-config.ts#L219)
accepts image declarations on request modules. The
[allowlist](../../../packages/server/src/allowlist.ts#L381) matches the
transfer and compares `images_integrity` with the exact manifest pin.
A missing or stale image pin blocks external images while
the otherwise authorized service and selected fields keep working.
Never copy approval to a replacement release.

The [build slot](../../../packages/client/src/BuildRequest.tsx#L25) uses
the [request module](../../../packages/client/src/WidgetRequestPanel.tsx#L76)
with the panel's transfer approval. The
[session](../../../packages/client/src/widget-session.ts#L43) sends that
binding to the [frame](../../../packages/server/src/widget-frame.ts#L25).
Only the matched frame gets the approved origins in `img-src`. Keyboard
Details names the risk. [Security](../../../packages/client/src/widget-presentation.tsx#L244)
shows selected fields, running origins and new-frame origins.

To withdraw, remove only that image pin and restart all replicas. Existing
frames retain their original policy until replaced. Reload every open
board, including wall displays. Check the new frame's policy against its
own panel's grant. The other panel keeps its approval.

## Evidence

Compare a names-only lookup across three approval states and an installed
pair sharing a roster with different SHAs and leaders. Keep the
[image-free example](../../../e2e/crew-art.spec.ts#L184) for replacement,
late replies and the next scheduled read.

## Delivery

`[minor]` preview feature. Human allowlist review required. With preview
off reject the transfer. With `ENABLE_PRERELEASE_FEATURES=true` exercise
both grant states. RoB reviews the new data recipients before graduation.

## Plan

Preview implementation and human allowlist review complete.

## Execution log

The [installed host refusal](../../logs/remote-panels.md#2026-12-29--image-approval-on-a-build-transfer)
and three independent checks pointed to the same unsupported combination.
Reused the existing image permission and session binding.

## Closeout review

### Test walkthrough

- [Names-only configuration](../../../packages/shared/test/config/widget.test.ts#L521)
  originally reported “Use a build transfer module without external images.”
  The same pinned manifest is still refused with preview off.
- [Service, frame and disclosure](../../../packages/server/test/widget-request.test.ts#L1388)
  use one names transfer with a current, absent or stale image pin. The
  original matcher returned an error for the lookup even without a pin.
  Accepting any nonempty pin added `img-src` to the stale case. Omitting
  panel matching returned 200 instead of 403 for the sibling. Restoring
  it denied access with zero upstream calls.
- [Security details](../../../packages/client/test/SecurityDetails.test.tsx#L586)
  previously warned only about the service reply. The new assertion
  requires SHA and author name in the image warning, excluding co-authors
  selected only by a neighboring reading.
- [Installed Tools](../../../scripts/widget-install/contracts.spec.mjs#L230)
  starts the packaged host with two build transfers. Hold the first
  roster until both subscribe, then release it. Each leader case records
  one roster and two lookups. Only the approved
  [module instance](../../../scripts/widget-install/portraits.mjs)
  decodes the saved portrait, Gravatar and overlay fixtures. Removing
  the transfer approval from the frame binding left zero decoded images
  instead of three. Neither instance contacted the unlisted origin.

### Whole-change review

In a temporary installed run both frames initially decoded all three
controlled images. After stopping the host, the running frame still
decoded another approved image. Loading the replacement host on a fresh
loopback port with one pin removed left only the sibling's `img-src`
and three contacts. Direct fetch and script loads to an image provider
were blocked with no traffic, consistent with the
[existing browser controls](../../../e2e/widget-upgrades-deployments.spec.ts#L119).

At 1280×720 and 3840×2160, native status, names and both exchange ages
remained visible alongside the approved images and the blocked fallback.
Enter opened the full disclosure. The controlled SVGs verify decoding,
not real account identity. The installed contract fixture exercises the
packaged client and server together, avoiding a second copy of the pair
in the browser suite. The simple `showBuildWidget` helper stays image-free.

## Result

Delivered opt-in images on preview transfers and
[operator guidance](../../board-configuration.md#approve-external-images).
No existing grant gains images. No live provider, public publication or
consumer deployment was exercised.

On 2026-12-29 RoB's allowlist decision was “Approve for preview”.
The administrator can approve the declared HTTPS image origins for the
exact pinned transfer module on one board and panel, independently of
shared reads. Providers can receive selected commit fields and service
replies. Every release needs its own manual approval.
