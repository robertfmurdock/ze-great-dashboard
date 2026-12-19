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

The test owner supplies a synthetic viewer, board, grants and disposable
server credentials. Keep the production authorization and TLS checks.
Trust a local CA in the test process only. Keep credentials out of browser
data, diagnostics and logs. The author owns application fixtures, UI
expectations and cleanup of their upstream data.

## Feature flow

Today the [packaged scenarios](../../../e2e/widget-requests.spec.ts) exercise
the host inside this repository. Expose a public test helper and Playwright
example that start and stop an isolated installation from a clean project.

```mermaid
flowchart LR
  Frame[Widget frame] -->|load pinned files| Publisher[Fixture artifact origin]
  Frame <-->|sandbox messages| Host[Dashboard client]
  Host -->|request body| Server[Dashboard proxy]
  Server -->|approved call with test bearer| API[Controlled HTTPS service or local HTTPS API]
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
production. Have RoB review the public entry point and version pairing.
While [DASH-24](DASH-24-graduate-request-widgets.md) is open, demonstrate
rejection with preview off and the working example with
`ENABLE_PRERELEASE_FEATURES=true`. No new proxy permissions.

## Plan

1. Package the helper and clean-install example with a controlled upstream.
   Prove authorization, integrity, polling, image independence and teardown
   through public interfaces in the release gate.
2. Document and exercise a caller-supplied HTTPS upstream with a disposable
   local service and CA. Require no consumer stack or live credentials.
