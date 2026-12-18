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

The host checks the pinned policy, the frame checks the pinned module and
the private port identifies the sending instance to the host. The server checks
viewer access to the configured route and matches the manifest pin, exact HTTPS
endpoint and resource label to one deployment grant. Only the grant selects
the bearer. The manifest covers both artifacts and full JSON disclosure.

Any viewer can submit arbitrary text directly using those public identifiers.
The server cannot prove which code authored the request. The widget supplies
the whole body. Upstream authorization limits the credential. Reject caller
headers, alternate destinations and redirects. Revisit [placement restrictions](../../remote-panels-initiative.md#independent-board-audiences)
before separating audiences in a deployment.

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
    B --> H[Host verifies policy and loads module]
    H -->|module bytes| W[Frame verifies module before import]
    W -->|body text on its port| H
    H -->|authorized board and panel route| S
    S -->|unchanged body with server credential| U[Controlled GraphQL service]
    U -->|bounded response via server| H
    H -->|matching live port only| W
```

The bootstrap exposes `request(body)`. Bind each port to its host instance,
correlate replies and discard late results after replacement. Recheck board access
and the deployment grant on the server even for direct route calls. The host shows
source, transport failure and last exchange age separately from the widget's verdict.
A successful exchange says nothing about service health. Disclose stale or missing
updates and renderer failure outside the frame.

## Evidence

- **Filter checkout.** Run the packaged dashboard with separate fixture origins.
  Observe the approved POST, exact document, bound variables and server-only bearer
  at the service on mount and selection. Show changed results in place. Return extra
  fields and HTTP 200 with GraphQL errors. Verify full delivery, the showcase's
  error display and absence of a host success claim about incidents. Exercise a
  non-GraphQL body through the same route to expose protocol assumptions.
- **Two instances.** Bind the same module to different services. Interleave replies,
  replace one frame mid-request and attempt to name the other panel from its port.
  Only the initiating live instance receives each result. Check that a widget cannot
  bypass the channel via direct network access in the supported board modes.
- **Denied before fetch.** From a working grant vary one condition at a time, including
  package substitution, unknown route, ungranted hostname, endpoint, resource, malformed
  or extra envelope fields and a credential alias through another adapter. Assert zero upstream
  calls per refusal. A redirect reaches no second destination. Exercise the route
  independently of client validation.
- **Bounded failure.** Control time and hold responses to prove timeout, throttling,
  concurrency limits and recovery. Exercise oversized bodies, denial and offline
  updates. Inspect traffic, logs, diagnostics and Security details for credential
  leaks. Check wall and narrow layouts with keyboard and screen reader labels.

## Delivery

Implemented as `[minor]` under [incubation](../../contributing.md#feature-incubation).
Apply the [shared release checks](../../remote-panels-initiative.md#privileged-widget-access).
RoB completed the human allowlist review on 2026-12-18 for the incubating
contract through `6882a03`. The server leaves API permissions to the upstream
service. No public deployment or consumer adoption was required.

## Plan

Complete for incubation. Graduation requires
[DASH-20](../active/DASH-20-credential-access-policy.md) to prevent a board edit
from widening credential access without renewed administrator approval.
Separate [1.0 evidence](../../implementation-status.md#remote-renderer-support)
still needs an independent installation and owner review for stable support.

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

### 2026-12-18 — Reserved source credential names

The [configuration checks](../../../packages/shared/test/config/board-config.test.ts#L54)
catch both reserved names before an adapter can report a missing credential.
The former validator admitted all six reserved cases across both modes.
No affected consumer board was available. The [representative migration](../../board-configuration.md#credentials)
uses the published example with a conflicting reference and its corrected copy.
The server independently checks names at lookup, including after grant revocation.

## Result

The [incident example](../../../boards/incidents.yaml) filters checkout in place.
The private channel (`4dec5ca`) and gated proxy (`fb48a9d`) were revised in
`336fe0f` after [review](../../logs/remote-panels.md#2026-12-18--widget-request-ownership).
The widget supplies the complete body. Configured placements share an approved
binding within a deployment. Any authorized viewer can use that binding directly.
The server rejects obsolete grants and protects the two reserved settings
(`6882a03`). The [packaged scenarios](#test-walkthrough) establish local behavior.
No release or public installation was performed as part of this closeout.

**Follow-up review, 2026-12-18.** RoB approved the allowlist refactor in
`733d266` for incubation. The server and browser agreed on all eight combinations
of matching and differing package pins, endpoints and resource labels. The
server still checks the route and selects the credential independently.
The [graduation requirements](#plan) remain unchanged.

## Closeout review

### Component map

- [Board admission](../../../packages/shared/src/board-config.ts) checks the inline
  package and disallows mixing push and request recipients. The
  [allowlist](../../../packages/server/src/allowlist.ts) checks the manifest hash,
  finds unique grants and produces both authorization and public disclosure.
- [WidgetRequestPanel](../../../packages/client/src/WidgetRequestPanel.tsx)
  binds the port to the loaded board, panel and package. The [showcase](../../../examples/widgets/incidents.mjs)
  builds the query and variables. The [frame](../../../packages/server/src/widget-bootstrap.ts)
  correlates replies. The [host](../../../packages/client/src/widget-session.ts)
  closes the session on replacement.
- [API](../../../packages/server/src/app.ts) checks board access before the
  exchange. [Transport](../../../packages/server/src/widget-exchange.ts)
  bounds the approved POST. The host owns exchange age and renderer failures.
  Complete JSON, including application errors, goes to the initiating widget.

### Test walkthrough

- [severity selection updates only checkout while orders is pending](../../../e2e/widget-requests.spec.ts#L381)
  holds the orders response across a checkout change. [domain error retains full JSON and neutral transport evidence](../../../e2e/widget-requests.spec.ts#L410)
  distinguishes GraphQL failure from lost transport. The browser intercepts module
  and policy URLs with the example files. The packaged server uses a real
  [HTTPS fixture](../../../scripts/incident-fixture.mjs) checking document,
  variables and bearer. No public deployment is implied.
- [only prerelease boards accept the binding](../../../packages/server/test/widget-request.test.ts#L323)
  and [disabled route](../../../packages/server/test/widget-request.test.ts#L277)
  check admission and execution separately. [changed module bytes cannot start a request](../../../e2e/widget-requests.spec.ts#L161)
  catches skipped pin verification. [module cannot fetch from its own origin](../../../e2e/widget-requests.spec.ts#L231)
  catches a frame that retains network access after download.
- [sends the supplied document and server bearer to the exact endpoint](../../../packages/server/test/widget-request.test.ts#L171)
  establishes the baseline for the denial tables. Removing individual matches
  admitted stale package, endpoint or resource requests. Bypassing the credential guard caused
  [source cannot borrow the widget credential map](../../../packages/server/test/widget-request.test.ts#L288)
  to observe an upstream call. [direct viewer can send unrelated text verbatim with the approved credential](../../../packages/server/test/widget-request.test.ts#L336)
  caught whitespace trimming. The suite [widget grants by hostname](../../../e2e/hosted-deployments.spec.ts#L108)
  distinguishes the ungranted host’s 403 for checkout from the preview host’s
  HTTP 200 error when requesting orders with the checkout credential.
  Sharing the preview grant made the ungranted host succeed.
- [grant cannot bypass board authentication](../../../packages/server/test/widget-request.test.ts#L149)
  and [Security reports the approved bindings without the credential](../../../packages/server/test/widget-request.test.ts#L119)
  cover direct callers and metadata. [an attempted panel override stays on the initiating route](../../../e2e/widget-requests.spec.ts#L283)
  tests path ownership. [closing a session aborts its pending request while the replacement mounts](../../../e2e/widget-requests.spec.ts#L122)
  uses the isolated session harness.
- [a service redirect cannot supply a result from its target](../../../e2e/widget-requests.spec.ts#L273) displayed
  “Redirect followed” when redirects were allowed. Raising the time, concurrency
  and rate limits separately broke the corresponding scenarios in
  [timeout aborts the pending request](../../../packages/server/test/widget-request.test.ts#L378),
  [rejects the fifth concurrent call and admits a retry after completion](../../../packages/server/test/widget-request.test.ts#L406)
  and [rolling minute budget recovers](../../../packages/server/test/widget-request.test.ts#L436).

### Whole-change review

The original push display reports a signal verdict. The request panel keeps
source, failures and interpretation separate. The scenarios
[a lost exchange discloses the failure alongside the previous response age](../../../e2e/widget-requests.spec.ts#L316)
and [silent widget exchanges become stale after two minutes](../../../e2e/widget-requests.spec.ts#L331) cover failure and age.
The [keyboard severity filter](../../../e2e/widget-requests.spec.ts#L345) at 390 and 1920 pixels
kept the control, result and disclosure visible during the earlier layout
review. We checked accessible labels and keyboard use without a live
screen-reader session. Sharing the
permission decision keeps Security aligned with route authorization.
Keep the separate transport and frame responsibilities. Revisit shared grant
types when DASH-19 has concrete source scope.

### Process retrospective

A focused session harness exposed port faults quickly. It could not establish
that the real service received an approved request. Keep the controlled service
as the acceptance example and avoid duplicating its domain cases in the harness.
A visibility check alone missed unreadable colors. Reviewing both screen sizes
before closeout caught that gap.
