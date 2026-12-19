---

area: remote-panels
review: design
---

# DASH-32 — Does retaining a publisher origin justify a second widget trust model?

## Outcome

Decide whether the delivery constraints in
[#116](https://github.com/robertfmurdock/ze-great-dashboard/issues/116)
justify pursuing publisher-hosted pages. Retain the pinned sandbox unless
a reproducible benefit warrants the additional authority and operators can
review and withdraw it.

## Trust boundary

A restricted board controls who can view it. A mutable publisher page could
change code and network destinations after approval, access publisher cookies
and storage, or navigate while holding a message channel. Identify what the
administrator can pin and revoke, what the browser can enforce and what
requires trusting the publisher. Keep credentials and viewer checks on the
server. Distinguish stopping new calls from recalling data already delivered.

## Feature flow

Today [RemotePanel](../../../packages/client/src/RemotePanel.tsx) and the
[frame policy](../../../packages/server/src/widget-frame.ts) isolate the
widget. Module requests can carry a null origin. Changing the document URL
alone leaves that restriction in place. Compare publisher configuration for
the existing frame with a disposable page on a dedicated publisher origin,
separate from the dashboard and signed-in applications.

## Evidence

The issue measured page preloads and fresh sandboxes. It did not measure a
publisher-origin frame. [DASH-29](../archived/DASH-29-widget-cache-reuse.md)
found that ignoring certificate errors changed reuse.

- Use controlled HTTPS origins, trusted certificates, identical chunks and
  a working panel. Record CORS results under each publisher policy. Compare
  cold and repeat loads within each profile using the
  [transfer procedure](../../widget-author.md#measure-an-entry-only-update).
  Separate cache hits, revalidation and body bytes. Repeat with a different
  top-level site to check partitioning.
- If a benefit survives, use synthetic readings to probe changed bootstrap
  bytes, redirects, wrong origins, a sibling frame, navigation and grant
  withdrawal. Record which documents can receive data or trigger calls and
  where data can leave. An origin match alone cannot identify reviewed code.
- Record browser and hosting limits. If a target environment is unavailable,
  state which conclusion remains unverified. No consumer deployment required.

## Delivery

`[none]` for a decision and reproducible evidence. No production page mode,
new grant or relaxed sandbox. Any proposal to expand authority needs explicit
owner review and a separate implementation card.

## Plan

1. Reproduce the delivery constraint and test publisher-side remedies first.
   If they resolve it, document the remedy and when to revisit the decision.
2. For a remaining constraint, compare the isolated prototype and record
   the measured benefit, residual trust and recommendation for RoB. Keep
   [graduation](DASH-24-graduate-request-widgets.md) independent.
