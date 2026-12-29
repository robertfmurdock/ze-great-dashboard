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

The [build example](../../../boards/build-incidents.yaml) reuses the
[incident grant](../../../examples/widgets/incidents-grants.json).
[Shared validation](../../../packages/shared/src/board-config.ts#L211)
requires one labeled request module or one reading.
[Allowlist admission](../../../packages/server/src/allowlist.ts#L135)
checks the manifest pin while retaining the native pipeline operation.
The [authorizer](../../../packages/server/src/allowlist.ts#L288) matches
the existing request grant and separate image approval. Each POST goes
through the [same route](../../../packages/server/src/app.ts#L184).
The board and [client](../../../packages/client/src/useBoardConfig.ts)
negotiate the request variant separately. Neither sends a build reading
to the module.

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L40)
retains one frame through source failures. After the first observation
or failed fetch, [BuildRequest](../../../packages/client/src/BuildRequest.tsx)
measures the remaining area. Insufficient room closes the session and
adds a [board warning](../../../packages/client/src/BoardWarnings.tsx).
The [request session](../../../packages/client/src/WidgetRequestPanel.tsx#L142)
supplies null data, public resource and motion control. The module owns
the POST body and interpretation. The host owns Details, exchange failure
and response age. [Security](../../../packages/client/src/widget-presentation.tsx)
describes the independent permission alongside the build name.

## Evidence

- Give the module an independent reading approval. Confirm the request
  module still gets null data and no build updates.
  See [combined access](DASH-163-combined-widget-access.md).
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

Preview feature `[minor]`. Off rejects configuration and blocks
execution and direct calls. On exercises the packaged module and real
route. Require RoB’s review of authority, layout, lifecycle and disclosures
before promotion. Page trust and mixed inputs need separate decisions.

## Closeout review

### Test walkthrough

- [independent build requests](../../../packages/shared/test/config/widget.test.ts#L411)
  starts with the actual example. Previously its missing reading selector
  caused rejection. A temporary relaxation accepted the page variant.
  [Packaging](../../../scripts/test-packaged-configuration.mjs#L80) checks
  validate and package in preview and rejection when off.
- [request inside a build](../../../packages/server/test/widget-request.test.ts#L992)
  exercises bearer and anonymous calls including the actual destination
  and body. Both initially returned 403. The [refusal rows](../../../packages/server/test/widget-request.test.ts#L1118)
  change just package, endpoint, resource, credential, audience or target
  and require zero fetches. Skipping native startup pin validation let a
  changed manifest through. Omitting negotiation exposed the request to
  a reading-only client. The [Security scenario](../../../packages/client/test/SecurityDetails.test.tsx#L231)
  lost its named region when only whole-panel bindings were selected.
- [one pinned incident module works alongside its whole panel](../../../e2e/build-requests.spec.ts#L173)
  opens Details by keyboard and compares real POSTs and results. The
  original build had no output. Removing signal-field space left 2px
  beneath the timer. [No launch](../../../e2e/build-requests.spec.ts#L242)
  caught a frame on a legacy response or short laptop when the respective
  checks were bypassed. [A busy laptop build](../../../e2e/build-requests.spec.ts#L375)
  keeps the last native check and a keyboard route to the source warning.
- [A selected-check grant](../../../e2e/build-requests.spec.ts#L207)
  exercises a second confirmed run with changed check results and motion
  paused. Passing the envelope instead of null exposed the entire run.
  The probe also checks the exact resource, single body and single launch.
  [Initial transport outage](../../../e2e/build-requests.spec.ts#L198)
  lost its warning under the old polling rule. [Filter retention](../../../e2e/build-requests.spec.ts#L255)
  reverted from critical to all when keyed to source health.
- [A domain error is a reply](../../../e2e/build-requests.spec.ts#L285)
  retained response age under HTTP failure. Suppressing stale evidence
  failed the visibility assertion. [Shrinking](../../../e2e/build-requests.spec.ts#L319)
  observes browser cancellation, focus, a fresh POST and the new result.
  Disabling recovery left focus off the source. [Failure cases](../../../e2e/build-requests.spec.ts#L361)
  deny approval or crash the module while the native build stays readable.

### Whole-change review

[Measurements](../../logs/remote-panels.md#2026-12-28--room-for-an-independent-service)
changed the example size and exposed a collapsed native animation. Keep
one request exchange and two placements. The build alone needs preflight
sizing, focus recovery and explicit omission. A board warning also covers
tiles too short for an inline hint. Existing motion, policy, bounded
diagnostics and image restrictions stay in the same session. The separate
request capability header prevents an old peer from treating the new
shape as a reading. The permission applies to the package and destination,
so moving the same request into a build needs no second reading grant.
The service must still limit all viewer requests.

Temporary viewport comparisons paid for the extra checks on timing and
warning edges. Keep only those regressions and reuse whole-panel protocol
coverage for imports and image CSP. The browser can cancel a pending
exchange but cannot undo service effects. The evidence uses local
controlled origins and replies. It cannot prove publisher responsiveness
at all sizes or establish upstream access policy.

## Result

[Independent build requests](../../board-configuration.md#show-an-independent-request-inside-a-build)
are available in preview. Remove the detail entry to return to the native
build and revoke the grant separately. [Whole-panel promotion](../active/DASH-24-graduate-request-widgets.md)
does not approve this placement. RoB [approved the preview allowlist](../../logs/agent-guidance-principles.md#widget-placement--december-28-2026),
including reuse of the exact request grant across placements in one configuration.
Combined access and embedded pages remain outside this contract.
