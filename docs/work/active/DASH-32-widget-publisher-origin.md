---

area: remote-panels
review: design
---

# DASH-32 — Should federated applications be the primary dashboard extension?

## Recommendation for RoB

Pursue publisher-hosted applications as the first choice for independently
deployed panels **where the operator trusts the publisher to change the app**.
Trial a complete request panel with an explicit per-release server grant.
Keep existing modules separate. No migration, production page mode or new
authority is approved.

The deciding benefit is ownership. A team could change framework, split
chunks or add lazy views without teaching the dashboard its build format.
Even if every display cached perfectly, that benefit would remain.
[CORS and cache measurements](../../logs/remote-panels.md#dash-32--publisher-pages)
support the case but depend on hosting and browser settings.
[#116](https://github.com/robertfmurdock/ze-great-dashboard/issues/116)
motivated the experiment. No consumer adoption is required.

## Feature flow under review

1. The administrator approves an exact dedicated HTTPS origin, separate
   from the dashboard and signed-in apps. The board selects an approved
   app. A shared origin gives every deployer there the same standing.
   A release URL helps with rollback but cannot enforce immutability.
2. The browser loads the page directly. The publisher owns deployment,
   dependencies, caching and network policy. The browser resolves assets.
   The dashboard would retain framing restrictions, validate the sender
   and expected window, and own visible startup failure and timeout.
   A ready signal means the page responded. It says nothing about the
   health or freshness of its data.
3. The publisher deploys a new release. The host protocol stays fixed.
   A changed bundle layout needs no host code change. Approve the new
   manifest digest before switching releases. A new request
   scope must always require a separate administrator decision.
4. Removing approval should prevent new mounts. An already open document
   needs explicit teardown or a reload. Server checks must stop future
   calls on withdrawal. Previously delivered data remains with the app.

## Leading candidate for release control

Approve a trusted dedicated origin and a pair of values for each release,
the immutable HTTPS page URL and its SHA-256 digest. The browser fetches
the HTML directly with integrity checking, no credentials and no redirects.
Fail visibly before framing if that check fails. The publisher must permit
the board origin to read this HTML via CORS, serve identical static bytes
for fetch and navigation and publish a fresh URL for every changed page.
The board can select a release without inventorying any chunks.

[The double-request experiment](../../logs/remote-panels.md#dash-32-entrypoint-verification)
caught a wrong digest. It also ran an old cached page after a successful
check of new bytes at a reused URL. Change URL and digest together.
Budget two cold HTML downloads. Treat immutable headers as caching advice.
The check catches accidental drift in fetched HTML. It cannot attest the
executing document, dependencies or outbound policy. Publisher compromise
is outside this safeguard. A digest update requires review even when access
stays fixed, a tradeoff against fully automatic adoption of new releases.

## What can be pinned?

| Control                                                   | What the operator gets                                                     | Remaining trust                                                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Exact origin and frame window                             | Reject another site or a sibling handshake                                 | Changed HTML, redirects within the origin and later documents can pass the same check                               |
| Hash of an app description or policy verified by the host | Detect a change to the reviewed declaration before sharing                 | The publisher must honor it. A separate fetch or a signed manifest cannot establish which bytes ran in a navigation |
| Publisher release hashes and immutable paths              | Audit and rollback when the publisher enforces retention                   | The publisher controls the HTML that selects scripts and their integrity metadata                                   |
| Current pinned sandbox                                    | Dashboard-controlled bootstrap, executable checks and network restrictions | Authors must fit the supported module contract                                                                      |

Prefer hashing a small reviewed declaration if it protects an actual
operator decision. Leave artifact verification to publisher deployment
where that trust is acceptable. Requiring a dashboard inventory of chunks
would bring back the coupling this investigation aims to remove.

## Decision required before expanding authority

The [pitch](../../original-pitch.md) puts CSP under host control. A publisher
page departs from that choice. A restricted board still controls viewers.
It cannot keep an approved publisher from forwarding received data, using
available publisher storage or changing its own CSP. Even an unprivileged
embed exposes a browser visit and may use an existing publisher session.

**Can an operator approve a specific page release while trusting its
publisher with onward disclosure of the full reply?** The proposal requires
fresh release approval and keeps the endpoint, resource and credential
independently administered. There is no standing grant across releases.

## Evidence and remaining plan

The [session and grant rehearsal](../../logs/remote-panels.md#dash-32-session-and-grant-rehearsal)
used a temporary host adaptation and the existing authenticated request
route with synthetic credentials. It supports these choices for review.

- Reuse the session after an exact-origin, exact-window page handshake.
  Keep policy verification, timeout, request correlation and navigation
  failure. Let the app own rendering. Acknowledge readiness separately
  from host-observed exchange success. Keep identity and reading grants
  out of the request-only scope.
- Include the execution mode, URL, HTML digest, pinned policy and disclosure
  in one manifest digest. Bind that digest to the endpoint and resource
  using the existing server grant. Reapprove the digest on upgrade.
  An authorized viewer can submit arbitrary bodies directly.
- Disclose publisher control over network destinations and storage.
  Retain the sandbox, referrer suppression and independent publisher
  approval. Prove redirects cannot place a dashboard application in a
  privileged frame on a mixed board while preserving legitimate embedding.
  A handshake check alone cannot prevent document loading.

Review the trust decision with RoB before writing an implementation card.
Require a packaged trial with two releases, stale tabs, withdrawal, visible
startup and exchange failures and both prerelease settings. Target browser
cache behavior under normal certificate trust remains unverified.
Keep [DASH-24](DASH-24-graduate-request-widgets.md) independent.

Delivery is a `[none]` investigation. No production sandbox, grant, schema
or proxy changes.
