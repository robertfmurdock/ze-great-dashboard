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

The host pushes built-in readings through a private port. In the private request
prototype the host downloads the module and the frame checks its pin before
import. Only the browser fixture supplies the exchange callback. The following
flow includes the remaining grant and route work.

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

1. Replace the intercepted exchange with a packaged route to a controlled origin.
   Settle the manifest format, safe manifest acquisition, public request/result API,
   server grant configuration, limits and age policy against the refusal cases.
   Keep the prototype private until the complete path works.
2. Ship the gated path with the interactive showcase, manual approval and revocation
   instructions, author contract and release tests together. Compare the rendered
   states above with today's host disclosures. Reconcile the shared grant rules and
   document any remaining gaps in the independent data-source example for 1.0.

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
No grant or application route yet. Still prove independent instances, replacement,
direct route refusals, limits and host disclosures before exposing the feature.
