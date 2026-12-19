---

area: remote-panels
review: design
---

# DASH-30 — Test a built request widget against a real dashboard

## Outcome

A widget author can run a versioned dashboard in CI from an npm install and
observe a real panel and its upstream calls. The stand-in host described in
[#114](https://github.com/robertfmurdock/ze-great-dashboard/issues/114)
could pass while the deployed proxy refused every request.

## Trust boundary

The fixture supplies a public loopback board, grants and disposable credentials.
Release checks also supply synthetic signed viewers. Keep the production authorization and TLS checks.
Trust a local CA in the test process only. Keep credentials out of browser
data, diagnostics and logs. The author owns application fixtures, UI
expectations and cleanup of their upstream data.

## Feature flow

The [installed example](../../../examples/widget-test/queue.spec.mjs) imports
the showWidget Playwright fixture from the tools package. Give it a built
module and a reply function. Grid size and resource are optional. The fixture starts the
matching dashboard and supplies publisher responses and in-process API replies.
Authors inspect the returned frame. The release suite owns the synthetic issuer.

```mermaid
flowchart LR
  Frame[Widget frame] -->|load pinned files| Publisher[Fixture artifact origin]
  Frame <-->|sandbox messages| Host[Dashboard client]
  Host -->|request body| Server[Dashboard proxy]
  Server -->|approved preview request| Reply[Author reply function]
  Server -->|separate release check| API[Local HTTPS service]
```

## Evidence

- Install the packed release outside the checkout. Load the built example
  through the real frame CSP. Change one static dependency under its old pin.
  Expect a visible failure and zero API calls.
- Observe the original body and test bearer at the granted endpoint. Change
  only the grant, then separately the viewer, from the working setup. Require
  denial and zero upstream calls in each case. Check for credential leaks.
- Change the reply between polls, then deny access. Show the new reading
  and then a visible failure without presenting old data as current. Withdraw
  image approval separately and verify the reading still works without images.
- Exercise a local HTTPS service with a trusted fixture CA. Revoke the test
  credential and observe denial. Without CA trust the connection must fail.
  Verify teardown even when a scenario fails.

## Delivery

`[minor]` for the optional npm test API. Keep test dependencies out of
production. RoB approved a neutral tools package pinned to its client release.
While [DASH-24](DASH-24-graduate-request-widgets.md) is open, demonstrate
rejection with preview off and the working example with
`ENABLE_PRERELEASE_FEATURES=true`. No new proxy permissions.

## Remaining plan

Before the first release, the npm owner needs to authorize trusted publishing
for `@continuous-excellence/ze-great-dashboard-tools` from this repository's
`main.yml`. Local installation requires no live credentials or consumer adoption.

## Closeout review

### Component map

[Packaging](../../../scripts/package-layout.mjs) keeps the built queue example
and test host in tools. The client supplies only static content.
[Board validation](../../../packages/server/src/packaging.ts) is shared by the tools and AWS CLIs. [showWidget](../../../examples/widget-test/dashboard.mjs)
runs [the host](../../../packages/server/widget-test-host.mjs) in the test process.
The [fixture](../../../examples/widget-test/fixture.mjs) supplies pinned files.
Production startup and proxy checks precede the synthetic service response.
Playwright disposes both local listeners. The lower-level startDashboard
forks the same host for caller-owned HTTPS tests with optional child-only CA
trust. Only the release suite generates certificates.

### Test walkthrough

The [offline install](../../../scripts/test-widget-install.mjs) uses a temporary
project and links only runner tools. It checks the exact client dependency,
validates the public reference board and inspects the incident viewer policy
with preview enabled. With preview disabled the incident board must fail.
Allowing a caret range failed the dependency check. The client contents
scenario rejected the previous tarball containing a testing directory.

Removing OpenSSL from PATH failed all three
starter cases before moving the replies in process. The stalled fixture reply
case requires an actual proxy error response because browser timeout alone
also displayed Unavailable. The starter checks the reading and full
visibility for compact, wide and unavailable cases. Ignoring size made both
width checks measure 46% of the viewport. At 3×2 the text assertion passed
but the viewport ratio was zero. The example uses 3×4 and 9×6.
The [release scenarios](../../../scripts/widget-install/contracts.spec.mjs)
stay outside the starter. The selected resource case reads “Review orders”
and the granted result. The broken reply case verifies that Playwright gets
the original exception after the widget handles the outage. The starter
returns `Response.error()` for an intentional failure. The approved logo
scenario checks the body,
authorization and browser traffic. Changed static dependency, wrong grant and
untrusted certificate each require visible failure and zero HTTP deliveries.
Signed member and outsider exercise the same proxy call with distinct subjects.
Preview off refuses startup. Withdrawing image approval requires the fallback
and a current count. Polling replaces the reading and credential revocation
clears it. A thrown scenario must leave its listener unreachable.
[Downloaded diagnostics](../../../e2e/widget-requests.spec.ts) separately check
the packaged incident panel. The browser example uses public access and the
signed tests cover proxy admission without an interactive login.

Injected a returned disposable bearer and a widget retaining the prior count
into generated files. Only the leak and revocation scenarios failed, observing
the token and stale `3 open` respectively. Rebuild removes both mutations.

### Process retrospective

The gate initially mistook its own reporter arguments for a focused run.
[Checking the browser log](../../logs/remote-panels.md#2026-12-19--installed-request-widget-tests)
exposed the missing scenarios. Decide whether a run is focused before adding
reporters. No extra test runner or new production permission was needed.

The first example made authors adapt the entire release fixture. Keep one
ordinary test easy to copy and check its rendered result. A text match alone
missed a clipped frame and an unreadable foreground.
