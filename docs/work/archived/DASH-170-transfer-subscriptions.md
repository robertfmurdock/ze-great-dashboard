---

area: remote-panels
review: allowlist
---

# DASH-170 — Share a scheduled read while each build makes its own lookup

## Outcome

Two approved build widgets can follow one shared roster and independently
look up their own contributors. A viewer can tell which operation failed.
Start with the names-only transfer. The scheduling part of
[#134](https://github.com/robertfmurdock/ze-great-dashboard/issues/134)
also covers [selected fields](DASH-169-build-widget-head-sha.md).

## Trust boundary

The administrator must explicitly approve both transfer and sharing for
each participating host. Preserve existing grants without sharing. Review
the full reply and everything the module can put in a POST with the service
owner. A widget can put names or a SHA into a watched body. Dashboard cannot
infer that a request is read-only or contains only roster data. Use a service
safe for repeated reads. Keep ordinary calls independent even for identical
bodies. No cross-viewer cache or replay.

## Feature flow

The [allowlist](../../../packages/server/src/allowlist.ts#L383) matches
each build's exact grant, including its source, recipient, fields and
service. Only effective grants with `share_reads: true` participate. Group
by board, package, endpoint, resource and server-side credential name
or anonymous access. The group pin includes each participating transfer's
approval digest. A changed sibling scope invalidates the group's old pin
even on the unchanged host. Existing groups without transfers keep their pins.

On [board load](../../../packages/server/src/app.ts#L206), the client
[requires confirmation](../../../packages/client/src/useBoardConfig.ts#L58)
before using groups. [Security](../../../packages/client/src/widget-presentation.tsx)
discloses approval. [RequestSession](../../../packages/client/src/WidgetRequestPanel.tsx)
offers `watch` only with a group. The [scheduler](../../../packages/client/src/widget-reads.ts)
matches exact bodies within that viewer's loaded board. Each read uses a
current member's own panel and transfer. The [route check](../../../packages/server/src/allowlist.ts#L498)
requires both the initiating permission and current group. The response must
echo that group. Only current subscribers receive it. The last departure
cancels the browser request and timer. No result is retained for late arrivals.

Build changes replace the transfer frame. The new frame starts its own
one-shot lookup and may join a surviving schedule. Host badges track
successful response times and failures independently of native build health.

## Evidence

### Combined example

The [packaged board](../../../e2e/crew-art.spec.ts#L309) runs the
[commit module](../../../examples/widget-test/commit.mjs) on two different
workflows with identical names. Two SHA lookups and one roster POST reach
a controlled service. Change only the first SHA while its lookup is pending.
The old browser request aborts, the service finishes and the new label stays.
The replacement waits for the next roster. The other build keeps its label.
One subsequent roster POST updates both. No provider credentials are needed.

## Delivery

`[patch]` 225a740 corrected existing mixed response indicators.
`[minor]` adds opt-in transfers under `ENABLE_PRERELEASE_FEATURES=true`.
Human allowlist review required. RoB approved the preview design.
Graduation requires a separate review of the supported contract.

## Plan

Delivered the [operator setup](../../board-configuration.md#share-scheduled-reads),
[author example](../../widget-author.md#look-up-the-displayed-commit)
and [installed preview](../../../packages/tools/README.md#test-a-scheduled-read)
with the authorization and scheduler changes.

## Execution log

[Design review](../../logs/remote-panels.md#2026-12-29--build-evidence-and-shared-reads)
identified the missing approval and freshness checks.

The [status correction](../../logs/remote-panels.md#2026-12-29--independent-widget-response-ages)
ships separately as a preview patch. A widget without a transfer could
already hide a failed request by receiving an unrelated shared response.
The host now tracks each exchange independently. No grant changed in this slice.

RoB [approved explicit opt-in](../../logs/remote-panels.md#2026-12-29--shared-reads-on-approved-transfers)
for each transfer after review of the two-host stale group scenario.

## Closeout review

### Test walkthrough

- [Two names transfers](../../../packages/server/test/widget-request.test.ts#L1368)
  originally failed at startup. With sharing approved, both routes return
  the same marker. Borrowing the other's approval adds no fetch.
  [Branch and sharing changes](../../../packages/server/test/widget-request.test.ts#L1391)
  refuse both stale POSTs before any fetch. A fresh individual call
  and current group still work. Reverting to Boolean membership let
  the unchanged initiator through with HTTP 200 instead of 403.
- [Preview off](../../../packages/server/test/widget-request.test.ts#L1774)
  omits groups and the route. [Ordinary or unconfirmed transfers](../../../e2e/crew-art.spec.ts#L388)
  get the exact selected data and request function without a watch.
  [Security](../../../packages/client/test/SecurityDetails.test.tsx#L585)
  separates service fields and sharing from a reading-only neighbor.
- [Changing one byte](../../../packages/client/test/widget-reads.test.ts#L103)
  splits the calls. The departed standalone leader receives nothing.
  Omitting the next leader's transfer failed the outgoing build POST
  assertion. [Stale replies](../../../packages/client/test/widget-reads.test.ts#L152)
  cannot trigger a one-off fallback. [Separate viewers](../../../packages/client/test/widget-reads.test.ts#L67)
  keep separate requests and the last departure aborts the old one.
- The [combined example](#combined-example) counts every body across
  replacement. [Imperative calls](../../../e2e/build-requests.spec.ts#L507)
  stay independent. [Lookup failure](../../../e2e/build-requests.spec.ts#L464)
  and [shared failure](../../../e2e/build-requests.spec.ts#L487) each lost
  their stale age on the prior code. [Both stale](../../../e2e/build-requests.spec.ts#L639)
  stay visible together. The [installed module](../../../examples/widget-test/build.spec.mjs#L7)
  keeps verified names and a successful roster after lookup failure.

### Whole-change review

The existing allowlist and board scheduler own permission and cadence.
A second scheduler would lose continuity during a build change. Combined
the earlier SHA-only transition example with the two-build case while
keeping [lookup fallback without sharing](../../../e2e/crew-art.spec.ts#L422).

Earlier [compact review](../../logs/remote-panels.md#2026-12-29--independent-widget-response-ages)
caught clipping on a short panel. In the combined board at 1280×720
and 3840×2160 the native failure, Request and Shared ages and keyboard
Details stayed visible. The sample originally left unused white space
below its results. Centering the results on a responsive dark background
removed it with no horizontal or vertical overflow at either size.

## Result

Both parts of #134 now have joint preview evidence. No existing transfer
gains a subscription. This proves a controlled service integration.
No live service, deployment, public release or consumer adoption was tested.

### Follow-up review · 2026-12-29

RoB approved the allowlist change in `f15828c` for preview. Each participating
transfer still requires an explicit administrator grant with `share_reads: true`.
The service owner must confirm that repeated reads are safe.
