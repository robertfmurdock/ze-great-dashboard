---

area: remote-panels
review: allowlist
---

# DASH-168 — Share one API reading across instances of the same widget

## Outcome

Two build panels show the same incident feed. One upstream read should
supply both views when they need the same data. A viewer can filter one
instance without changing the other. Exercise standalone request modules
too, including the [mixed placement example](../../../e2e/build-requests.spec.ts).

## Trust boundary

**Ownership over extraction.** The widget writes an arbitrary POST body.
Identical bytes can mean two intentional writes. Establish an explicit
opt-in for repeatable reads with the service owner and administrator.
Ordinary POSTs remain independent. Never infer safety from a URL, label,
GraphQL syntax or a widget's claim alone.

Check each panel's current permission before sharing a result. Preserve
[embedded host approval](../archived/DASH-165-embedded-widget-grants.md)
and separate standalone grants. Start with one viewer on one open board.
Keep credentials server-side. Never use one panel's success as proof that
another panel may receive the reply.

## Feature flow

The [allowlist](../../../packages/server/src/allowlist.ts) groups approved
request modules by board, package, resource, endpoint and credential.
The [loaded board](../../../packages/client/src/widget-reads.ts) schedules
one read per group and exact body. Each [panel route](../../../packages/server/src/app.ts#L184)
checks the viewer, initiating panel and current group before the existing
[exchange](../../../packages/server/src/widget-exchange.ts) runs. The
[session](../../../packages/client/src/widget-session.ts) sends a copy over
each subscribed frame's own port. The timer holds no reply.

## Evidence

- Start with two approved instances and a controlled delayed reply.
  Record the current two calls. In Testmints require one upstream call
  and two independently rendered results after opt-in. Disable sharing
  and require two again. Check a late mount and the next refresh.
- Change one filter, package pin, resource, endpoint, credential or
  viewer at a time. Independently authorized distinct reads stay separate.
  Deny one host and try direct calls before, during and after the allowed
  exchange. Require no reply data or additional fetch for the denied host.
  Repeat after grant withdrawal and board or session replacement.
- Resize away one panel during the request. The other still completes.
  Exercise timeout, service failure, retry and a late old response.
  Preserve per-panel warnings and response age. Bound pending work and
  release it after completion or cancellation. Check rate limits still
  protect the upstream.
- Prove the tests catch a second fetch, an omitted body comparison and
  a skipped recipient check. Include two identical non-shareable POSTs
  that must both reach the service.

## Delivery

Expected `[minor]` for an opt-in preview contract. Keep existing behavior
by default. Human review required for allowlist changes. Document who
opts in, what may be shared, how to revoke it and how authors test it.
No cross-viewer cache or combined build and API access is needed.

## Execution log

The [baseline](../../logs/remote-panels.md#2026-12-28--two-views-of-one-incident-feed)
showed two calls both during overlap and after a late mount. RoB chose
one schedule per identical read. Late subscribers wait for the next tick.
One-shot calls stay independent even with approval.

## Closeout review

### Test walkthrough

In the [packaged board](../../../e2e/build-requests.spec.ts#L449) two
approved builds receive one held reply. A filter change adds one call.
The standalone instance survives a sibling's removal. A late build waits
without a false response age through mount and shares subsequent refreshes,
including outage and recovery. Missing approval or an unconfirmed server
header leaves the function absent.

Adding the panel ID to the [schedule](../../../packages/client/test/widget-reads.test.ts)
gave the follower a different reply. Omitting the body stranded the changed
filter behind the pending call. Removing the [membership check](../../../packages/server/test/widget-request.test.ts)
admitted a stale caller after the other panel lost its grant. Restored
checks also exercise separate viewers, timer bounds, late responses,
denial during a request, timeout and the rolling minute budget.

### Whole-change review

Review preserved the two published YAML examples in the imperative
comparison and kept the waiting indicator visible alongside independent
exchange evidence. Group membership ignores layout and panel order.
The [protected release](../../../scripts/embedded-release.test.mjs)
preserves an explicit opt-in on its selected embedded grant. The
[installed tests](../../../scripts/widget-install/contracts.spec.mjs)
exercise both placements with a local clock.

## Result

Delivered [watch](../../widget-author.md#follow-one-dashboard-schedule)
under the existing preview switch with [administrator approval](../../board-configuration.md#share-scheduled-reads).
Withdrawal blocks the next read. Reload to establish a new group.
The service owner must verify repeatability. Controlled replies cannot establish that
property for a deployment. Human review required for the allowlist change
and owner review before graduation.

### Follow-up review · 2026-12-28

RoB approved the `share_reads` allowlist change in `5ebdc73` for preview.
Administrators still opt in each participating grant. Graduation remains
a separate decision.
