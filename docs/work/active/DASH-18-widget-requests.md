---

area: remote-panels
review: allowlist
---

# DASH-18 — Let a widget initiate an authorized HTTP request

## Outcome

A viewer can filter checkout incidents by severity without reloading the board.
An independently hosted widget makes its first GraphQL query on mount and another
on selection. Its author supplies the request and interprets the result. The operator
reviews one pinned manifest, binds a resource and grants access without writing request
code. Use a controlled incident service and the published widget API.

This is the first proof for [#107](https://github.com/robertfmurdock/ze-great-dashboard/issues/107).
The [initiative](../../remote-panels-initiative.md#privileged-widget-access) records
the agreed changes to that brief and the grant rules shared with DASH-19.

## Trust boundary

**Ownership over extraction.** The server owns the exact HTTPS endpoint and bearer
credential. The pinned manifest binds module and author policy digests, named HTTP
operations, typed inputs and the complete response disclosure. A pinned GraphQL
document is ordinary JSON string data. Bind variables structurally. Fix the service
in the grant and constrain widget choices to declared severity values. Reject unknown
or overriding inputs before fetching. No executable templates, redirects, caller headers,
destination selection or request chaining.

The operator approves repeated execution and upstream privileges. HTTP methods cannot
establish freedom from side effects. The widget owns refresh, domain errors and resource
interpretation. Return the entire size-bounded JSON result, including GraphQL errors.
Every board viewer can inspect it and approved code can share it. Choose an endpoint
whose entire result is safe to disclose. Keep credentials, request headers and raw
failure diagnostics private. Bound time, bytes, concurrency and request rate server-side.
Document limits, upstream call costs and how to revoke access.

## Feature flow

A request panel starts without a polled reading. The host downloads the
module after checking policy. The isolated frame checks the module pin before
import and receives a session-scoped request function. The operator separately
approves the manifest and its public binding on the server.

```mermaid
flowchart TD
    A[Operator grant] --> S[Server allowlist]
    B[Board and verified manifest] --> S
    B --> H[Host verifies policy and module]
    W[Sandboxed instance] -->|operation and typed arguments on its port| H
    H -->|authorized board and panel route| S
    S -->|fixed request with server credential| U[Controlled GraphQL service]
    U -->|bounded response via server| H
    H -->|matching live port only| W
```

The bootstrap exposes request(name, inputs). Bind each port to its host instance,
correlate replies and discard late results after replacement. Recheck board access
and the operation grant on the server even for direct route calls. The host shows
source, transport failure and last exchange age separately from the widget's verdict.
A successful exchange says nothing about service health. Disclose stale or missing
updates and renderer failure outside the frame.

## Evidence

- **Filter checkout.** Run the packaged dashboard with separate fixture origins.
  Observe the approved POST, exact document, bound variables and server-only bearer
  at the service on mount and selection. Show changed results in place. Return extra
  fields and HTTP 200 with GraphQL errors. Verify full delivery, the showcase's
  error display and absence of a host success claim about incidents. Exercise a
  non-GraphQL JSON operation through the same route to expose protocol assumptions.
- **Two instances.** Bind the same module to different services. Interleave replies,
  replace one frame mid-request and attempt to name the other panel from its port.
  Only the initiating live instance receives each result. Check that a widget cannot
  bypass the channel via direct network access in the supported board modes.
- **Denied before fetch.** From a working grant vary one condition at a time, including
  package substitution, unapproved board, endpoint, operation, fixed service, malformed
  or extra input and a credential alias through another adapter. Assert zero upstream
  calls per refusal. A redirect reaches no second destination. Exercise the route
  independently of client validation.
- **Bounded failure.** Control time and hold responses to prove timeout, throttling,
  concurrency limits and recovery. Exercise oversized bodies, denial and offline
  updates. Inspect traffic, logs, diagnostics and Security details for credential
  leaks. Check wall and narrow layouts with keyboard and screen reader labels.

## Delivery

Expected [minor] under [incubation](../../contributing.md#feature-incubation).
Apply the [shared release checks](../../remote-panels-initiative.md#privileged-widget-access).
No dependency on DASH-19, consumer adoption or public deployment. Human allowlist
review required. No GraphQL parser, mutation classifier, response projection or
subscription protocol.

## Plan

The gated path and showcase are implemented. **Human allowlist review remains
required.** Review the grant and disclosure model, preset limits, failure behavior
and packaged evidence before graduation. Keep the API incubating. Separate
[1.0 evidence](../../implementation-status.md#remote-renderer-support) still
needs an independent installation and a supported contract.

## Execution log

[Design decisions](../../logs/remote-panels.md#2026-12-18--privileged-widget-access).

### 2026-12-18 — Private session prototype

[Browser scenarios](../../../e2e/widget-requests.spec.ts) exercise mount without a
reading, selection with complete GraphQL error JSON, reverse completion order,
changed module bytes, transport failure and a direct fetch to the module origin.
The prior frame allowed that fetch and lacked request on mount. Skipping import
integrity let changed bytes render. Routing every reply to the first promise
prevented the second result appearing.

[Channel design](../../logs/remote-panels.md#2026-12-18--private-widget-request-channel).
At this milestone only the browser fixture supplied the exchange.

### 2026-12-18 — Gated route and showcase

The [operator guide](../../board-configuration.md#approve-a-widget-request) and
[author API](../../widget-author.md#request-data-on-demand) cover manual approval,
refresh, revocation and [the chosen limits](../../logs/remote-panels.md#2026-12-18--request-grants-and-disclosure).
The [example board](../../../boards/incidents.yaml) is rejected by the built
validator when disabled and admitted with incubation enabled.

## Closeout review

### Component map

- [Board admission](../../../packages/shared/src/board-config.ts) checks the inline
  package and disallows mixing push and request recipients. The
  [allowlist](../../../packages/server/src/allowlist.ts) checks the manifest hash,
  finds unique grants and produces both authorization and public disclosure.
- [WidgetRequestPanel](../../../packages/client/src/WidgetRequestPanel.tsx)
  binds the port to the loaded board, panel and package. The [showcase](../../../examples/widgets/incidents.mjs)
  chooses severity. The frame correlates replies and closes on replacement.
- [API](../../../packages/server/src/app.ts) checks board access before the
  operation. [Transport](../../../packages/server/src/widget-exchange.ts)
  bounds the approved POST. The host owns exchange age and renderer failures.
  Complete JSON, including application errors, goes to the initiating widget.

### Test walkthrough

- [severity selection updates only checkout while orders is pending](../../../e2e/widget-requests.spec.ts#L383)
  holds the orders response across a checkout change. [domain error retains full JSON and neutral transport evidence](../../../e2e/widget-requests.spec.ts#L412)
  distinguishes GraphQL failure from lost transport. The browser intercepts module
  and policy URLs with the example files. The packaged server uses a real
  [HTTPS fixture](../../../scripts/incident-fixture.mjs) checking document,
  variables and bearer. No public deployment is implied.
- [sends only the pinned document, structural variables and server bearer](../../../packages/server/test/widget-request.test.ts#L163)
  establishes the baseline for the denial tables. Removing individual matches
  admitted stale package, endpoint or resource requests. Ignoring operation or
  enum checks admitted another operation or case variant. Bypassing the
  [credential guard](../../../packages/server/test/widget-request.test.ts#L287)
  made the adapter contact upstream. [ordinary JSON uses author-defined field names](../../../packages/server/test/widget-request.test.ts#L335)
  exercises a different body shape.
- [grant cannot bypass board authentication](../../../packages/server/test/widget-request.test.ts#L141)
  and [Security reports the approved operation without the credential or unapproved search](../../../packages/server/test/widget-request.test.ts#L112)
  cover direct callers and metadata. [an attempted panel override stays on the initiating route](../../../e2e/widget-requests.spec.ts#L285)
  tests path ownership. [closing a session aborts its pending request while the replacement mounts](../../../e2e/widget-requests.spec.ts#L124)
  uses the isolated session harness.
- The [redirect scenario](../../../e2e/widget-requests.spec.ts#L275) displayed
  “Redirect followed” with redirect following enabled. Raising the response cap,
  [timeout](../../../packages/server/test/widget-request.test.ts#L379),
  [concurrency](../../../packages/server/test/widget-request.test.ts#L407)
  or [minute budget](../../../packages/server/test/widget-request.test.ts#L437)
  independently broke the corresponding failure or recovery assertion.

### Whole-change review

The original push display reports a signal verdict. The request panel keeps
source, [failed exchange](../../../e2e/widget-requests.spec.ts#L318),
[stale age](../../../e2e/widget-requests.spec.ts#L333) and interpretation separate.
[Keyboard layouts](../../../e2e/widget-requests.spec.ts#L347) at 390 and 1920 pixels
now keep the control, result and disclosure visible. This checks accessible
labels and keyboard use, without a live screen-reader session. Sharing the
permission decision removed a risk of Security showing every declared operation.
Keep the separate transport and frame responsibilities. Revisit shared grant
types when DASH-19 has concrete source scope.

### Process retrospective

A focused session harness exposed port faults quickly. It could not establish
that the real service received an approved request. Keep the controlled service
as the acceptance example and avoid duplicating its domain cases in the harness.
A visibility check alone missed unreadable colors. Reviewing both screen sizes
before closeout caught that gap.
