---

area: remote-panels
review: allowlist
---

# DASH-159 — Show independent incident data inside a build

## Outcome

A viewer can distinguish a failed build from a failed incident request.
Review the [request proposal](../../build-panel-widgets.md#a-reading-from-the-widgets-own-api)
with RoB first. Decide the minimum useful area and how a viewer learns
that the reading could not fit.

## Trust boundary

**Ownership over extraction.** Placement adds no build data. Reuse the
approved request module, policy, viewer checks, exact grant and upstream
authority. Keep anonymous and bearer cases distinct. The operator must
trust the publisher with full replies. Human review required for allowlist changes.

## Feature flow

Nested request binding → shared validation → [authorizer](../../../packages/server/src/allowlist.ts#L293)
and independent native read → host reserves status and frame →
[request session](../../../packages/client/src/WidgetRequestPanel.tsx#L138)
→ controlled service → transport evidence outside the widget, incident
interpretation inside. Use [DASH-160](../archived/DASH-160-build-panel-blocks.md#result)
to fit the independent block under the same rules as
[DASH-158](../archived/DASH-158-build-widget-readings.md). No panel reading grant is
needed for this widget.

## Evidence

- Give the module an independent reading approval. Confirm the request
  module still gets null data and no build updates.
  See [combined access](../archived/DASH-163-combined-widget-access.md).
- Prove the same pinned incident module in a whole panel and a build.
  Inspect null mount data, public resource and actual request body.
  Change runs and poll without sending build values, restarting the frame
  or repeating the POST. Fail the source while the service replies, then
  reverse. Compare a domain error with a failed exchange and stale age.
- From a working preview, vary only package, resource, endpoint, approval
  or audience. Require zero upstream calls per refused POST. Try the
  native panel route and an ordinary pipeline ID too. Remove request
  approval while a build remains readable. Verify disclosures and
  bounded diagnostics. Preserve image restrictions and motion controls.
- Reproduce the [14 px frame](../../logs/remote-panels.md#where-the-answer-disappeared).
  At 4×4 the stacked laptop frame was only 70% visible. Show a host
  hint instead.
  Compare the busy 6×6 and 6×8 laptop and wall cases. Inspect sibling
  overlap, keyboard Details, failure plus age, and a stable frame while
  warnings change. With insufficient room prove no launch, a reachable
  warning and no covered build evidence. Resize during a pending request,
  confirm abort and focus recovery, then suppress the late reply.
  Count requests after remount. Break the module with a healthy build.

## Delivery

Proposed preview feature `[minor]`. Off rejects configuration and blocks
execution and direct calls. On exercises the packaged module and real
route. Require RoB’s review of authority, layout, lifecycle and disclosures
before promotion. Page trust and mixed inputs need separate decisions.

## Plan

1. Compare a representative stacked layout with a separate panel. Settle
   fit, focus and retry behavior before changing the grant path.
2. Deliver validation, authority, independent session, evidence, fixture,
   preview and guides together. Check rollback to an ordinary panel.
   Coordinate with [DASH-24](DASH-24-graduate-request-widgets.md) so that
   whole-panel support cannot implicitly enable embedding.
