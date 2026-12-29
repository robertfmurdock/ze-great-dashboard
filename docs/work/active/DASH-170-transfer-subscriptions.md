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
also covers [selected fields](../archived/DASH-169-build-widget-head-sha.md).

## Trust boundary

The administrator must explicitly approve both transfer and sharing for
each participating host. Preserve existing grants without sharing. Review
the full reply and everything the module can put in a POST with the service
owner. A widget can put names or a SHA into a watched body. Dashboard cannot
infer that a request is read-only or contains only roster data. Use a service
safe for repeated reads. Keep ordinary calls independent even for identical
bodies. No cross-viewer cache or replay.

## Feature flow

Today the [allowlist](../../../packages/server/src/allowlist.ts) refuses a
transfer with `share_reads`. [RequestSession](../../../packages/client/src/WidgetRequestPanel.tsx)
withholds `watch` from transfers. The [scheduler](../../../packages/client/src/widget-reads.ts)
sends the first subscriber's request and distributes the result to current
subscribers. Its group pin records membership but omits each transfer's scope.

Before widening access, walk two grants through board load, poll, POST and
reply. Show RoB how the server checks the initiating transfer and binds
each recipient's current approval to group membership. Change one source
while keeping both panel IDs. A stale group must lose access even when
the initiating panel is unchanged. Keep credential identity server-side.
Use the [existing sharing rules](../../board-configuration.md#share-scheduled-reads)
for matching service access and exact body on one viewer's board.

## Evidence

- Start from accepted names-only transfers. Reproduce the current refusal.
  With explicit opt-in, hold one shared response and count one upstream
  read, two rendered rosters and two independent one-shot calls. Change
  just one watched body and require separate reads. A late subscriber
  waits for the next tick after settlement.
- Remove only one sharing approval. That host keeps its authorized one-shot
  call. Try its old watch directly and from the remaining host with the
  obsolete group. Require zero additional upstream calls and no leaked reply.
  Repeat with a changed transfer scope. Show that omitting the scope from
  membership would let a stale group pass.
- Replace one frame while replies are pending. Its old port receives
  nothing further. The remaining subscriber keeps its schedule. Remove
  the last subscriber and verify cleanup. Distinguish cancellation in the
  browser from a request already received by the service.
- Fail the lookup while the roster succeeds, then reverse the failures.
  One success must never clear the other failure or reset its age. Compare
  compact and wall layouts, keyboard Details and waiting states. Keep native
  build status visible. Reuse the [packaged scenarios](../../../e2e/build-requests.spec.ts).

### Combined example

DASH-170 owns this fixture. Use two displayed commits
with identical names, one shared roster body and separate one-shot bodies
containing each selected SHA. Change one commit during a lookup. Observe
one roster call per interval while the other subscriber stays mounted,
and only the current commit's result in the replaced frame. No consumer
service or repository token is required.

## Delivery

`[minor]` preview extension requiring human allowlist review. Follow the
[shared checks](../../remote-panels-initiative.md#shared-grant-and-release-checks)
with preview off and on. Keep the combination disabled until the contract
is reviewed. Document opt-in, withdrawal and what an approved viewer can send.

## Plan

1. Review the two grants, stale membership example and independent failure
   displays with RoB. Compare the smallest change to the existing schedule
   with keeping separate calls if recipient checks cannot be preserved.
2. Deliver authorization, session handling, disclosures and the fixture
   together. Check old peers fail closed and ordinary request widgets retain
   their current behavior. Require owner review before graduation.

## Execution log

[Design review](../../logs/remote-panels.md#2026-12-29--build-evidence-and-shared-reads)
identified the missing approval and freshness checks.

The [status correction](../../logs/remote-panels.md#2026-12-29--independent-widget-response-ages)
ships separately as a preview patch. A widget without a transfer could
already hide a failed request by receiving an unrelated shared response.
The host now tracks each exchange independently. No grant changed in this slice.
