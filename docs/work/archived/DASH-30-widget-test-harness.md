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
While [DASH-24](../active/DASH-24-graduate-request-widgets.md) is open, demonstrate
rejection with preview off and the working example with
`ENABLE_PRERELEASE_FEATURES=true`. No new proxy permissions.

## Result

Published [tools 0.43.0](https://www.npmjs.com/package/@continuous-excellence/ze-great-dashboard-tools/v/0.43.0).
The [npm provenance](https://registry.npmjs.org/-/npm/v1/attestations/@continuous-excellence%2fze-great-dashboard-tools@0.43.0)
identifies [main.yml run 50508929877](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/50508929877/attempts/1)
at commit `5a7c4e2`. This settles the first-release prerequisite.

On 2026-12-19 a fresh npm project outside the checkout installed the matching
client 0.43.0 through tools, Playwright 1.66.1 and Testmints 0.0.11.
The published [compact and wide](../../../examples/widget-test/queue.spec.mjs#L8)
cases showed fully visible counts of 0 and 12345 in Chromium.
[Service unavailable](../../../examples/widget-test/queue.spec.mjs#L24)
showed the full warning. These cases use synthetic replies. Widget authors
still supply their own service expectations. Request widgets remain in preview.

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

The [offline install](../../../scripts/test-widget-install.mjs#L10) uses a temporary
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
stay outside the starter. [Selecting a resource](../../../scripts/widget-install/contracts.spec.mjs#L20) reads “Review orders”
and the granted result. [A broken reply](../../../scripts/widget-install/contracts.spec.mjs#L30) verifies that Playwright gets
the original exception after the widget handles the outage. The starter
returns `Response.error()` for an intentional failure. [The approved logo scenario](../../../scripts/widget-install/contracts.spec.mjs#L277) checks the body,
authorization and browser traffic. [Changed static dependency, wrong grant and untrusted certificate](../../../scripts/widget-install/contracts.spec.mjs#L315) each require visible failure and zero HTTP deliveries.
[Signed member and outsider](../../../scripts/widget-install/contracts.spec.mjs#L360) exercise the same proxy call with distinct subjects.
[Preview off](../../../scripts/widget-install/contracts.spec.mjs#L400) refuses startup. [Withdrawing image approval](../../../scripts/widget-install/contracts.spec.mjs#L347) requires the fallback
and a current count. [Polling replaces the reading](../../../scripts/widget-install/contracts.spec.mjs#L295) and
[credential revocation clears the last reading](../../../scripts/widget-install/contracts.spec.mjs#L305).
[A failing scenario](../../../scripts/widget-install/contracts.spec.mjs#L378) must leave its listener unreachable.
[Downloaded diagnostics](../../../e2e/widget-requests.spec.ts) separately check
the packaged incident panel. The browser example uses public access and the
signed tests cover proxy admission without an interactive login.

Injected a returned disposable bearer and a widget retaining the prior count
into generated files. Only the leak and revocation scenarios failed, observing
the token and stale `3 open` respectively. Rebuild removes both mutations.

### Whole-change review

Keep the two entry points. The starter exercises the production proxy with
an author-supplied reply. The child process isolates CA trust for real HTTPS
checks. Combining them would bring certificate setup back into the starter.
The release tests establish a visible `3 open` before changing the reply or
revoking access. That catches stale readings the starter's initial outage
cannot expose. The public install confirms authors can run the starter
without the checkout's linked test runners.

### Process retrospective

The gate initially mistook its own reporter arguments for a focused run.
[Checking the browser log](../../logs/remote-panels.md#2026-12-19--installed-request-widget-tests)
exposed the missing scenarios. Decide whether a run is focused before adding
reporters. No extra test runner or new production permission was needed.

The first example made authors adapt the entire release fixture. Keep one
ordinary test easy to copy and check its rendered result. A text match alone
missed a clipped frame and an unreadable foreground.

### Follow-up review on 2026-12-19

The [reply callback](../../../scripts/widget-install/contracts.spec.mjs#L69)
now checks exact request text separately from [frame width](../../../scripts/widget-install/contracts.spec.mjs#L95).
Reserializing JSON removed a space and failed the text comparison. Polling
and revocation share a [visible starting reading](../../../scripts/widget-install/contracts.spec.mjs#L269).
The [browser traffic check](../../../scripts/widget-install/contracts.spec.mjs#L244)
now reads both sets of headers and requires readable API and navigation bodies.
In separate temporary copies, adding the disposable bearer to a response
header failed the leak assertion and making an API body unreadable failed
verification. The test reports a boolean for exposure to keep the bearer
out of assertion output.
