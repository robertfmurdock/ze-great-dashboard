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

Today each [request session](../../../packages/client/src/WidgetRequestPanel.tsx)
calls its own [panel route](../../../packages/server/src/app.ts#L184).
The [allowlist](../../../packages/server/src/allowlist.ts) checks that
caller and the [exchange](../../../packages/server/src/widget-exchange.ts)
starts a POST for every accepted call. Count exchanges at the upstream.

Compare joining overlapping reads with sharing a completed response
when panels mount at different times. Measure both with the real board.
Choose a boundary that can verify equivalent access for every recipient.
Match the pinned package, endpoint, resource, exact body and effective
credential and viewer scope. A caller-supplied key alone cannot do this.
Keep the service in charge of freshness. Respect no-store and the current
proxy contract. Resolve any proposed retention explicitly with RoB.
Preserve the original observation time on reuse.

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

## Plan

1. Measure duplicate calls on simultaneous and staggered mounts. Review
   read safety, authorization, lifetime and cancellation with RoB using
   the measured examples.
2. Deliver the smallest approved sharing contract behind the existing
   preview switch. Verify on and off through the packaged dashboard,
   independent grants and a counting service. Keep each frame isolated.
