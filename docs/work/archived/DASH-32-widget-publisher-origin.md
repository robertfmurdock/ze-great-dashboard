---

area: remote-panels
review: design
---

# DASH-32 — Should federated applications be the primary dashboard extension?

## Outcome

Recommend publisher pages first for independently deployed **request panels**
when the administrator trusts every deployer on a dedicated origin with the
full reply and the board author opts in. Choose modules when the dashboard
must enforce executable pins and network restrictions. Keep host-provided
readings on their existing path.

The deciding benefit is ownership. A team could change framework, split
chunks or add lazy views without teaching the dashboard its build format.
Even if every display cached perfectly, that benefit would remain.
[CORS and cache measurements](../../logs/remote-panels.md#dash-32--publisher-pages)
support the case but depend on hosting and browser settings.
[#116](https://github.com/robertfmurdock/ze-great-dashboard/issues/116)
motivated the experiment. No consumer adoption is required.

## Feature flow

1. The administrator approves an exact dedicated HTTPS origin, separate
   from the dashboard and signed-in apps. The board selects an approved
   app. A shared origin gives every deployer there the same standing.
   A release URL helps with rollback but cannot enforce immutability.
2. The browser loads the page directly. The publisher owns deployment,
   dependencies, caching and network policy. The browser resolves assets.
   The dashboard restricts framing, checks the sender origin and window,
   and reports startup failures and timeouts.
   A ready signal means the page responded. It says nothing about the
   health or freshness of its data.
3. The publisher deploys a new release. The host protocol stays fixed.
   A changed bundle layout needs no host code change. Approve the new
   manifest digest before switching releases. A new request
   scope must always require a separate administrator decision.
4. Removing approval blocks new mounts on reload. An already open document
   needs explicit teardown or a reload. Server checks must stop future
   calls on withdrawal. Previously delivered data remains with the app.

## Release control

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
| Pinned module sandbox                                     | Dashboard-controlled bootstrap, executable checks and network restrictions | Authors must fit the supported module contract                                                                      |

The manifest pin binds the page URL, HTML digest and author policy to the
reviewed release. Inventorying publisher chunks would bring back the build
coupling this investigation aims to remove.

## Trust boundary

The [pitch](../../original-pitch.md) puts CSP under host control. A publisher
page departs from that choice. A restricted board still controls viewers.
It cannot keep an approved publisher from forwarding received data, using
available publisher storage or changing its own CSP. Even an unprivileged
embed exposes a browser visit and may use an existing publisher session.

RoB approved trusting a publisher with the full reply when the administrator
grants access and the board author selects the page. The contract requires
fresh release approval and keeps the endpoint, resource and credential
independently administered. There is no standing grant across releases.

## Closeout review

### Component map

[The delivery experiment](../../../experiments/widget-loader/publisher-origin.mjs)
compares a chart loaded by the dashboard bootstrap with the same chart
loaded by a publisher page. [The entrypoint experiment](../../../experiments/widget-loader/entrypoint.mjs)
separates the browser's integrity check from navigation. [DASH-33](DASH-33-federated-request-panel.md#component-map)
owns the packaged implementation from grant to visible exchange status.

### Evidence walkthrough

- Can a publisher change how the chart loads? [Delivery](../../logs/remote-panels.md#delivery)
  showed the page loading lazy assets with publisher-only CORS. The opaque
  frame failed until the CDN allowed public access. Either can render the
  chart when the publisher can serve public assets.
- Can the host prove which page ran? [Trusted Chromium](../../logs/remote-panels.md#dash-32--trusted-chromium)
  blocked the wrong digest before framing. Rechecking a reused URL still
  let an old page run. Changing URL and digest loaded the new release.
- Who can receive the reply? The [session rehearsal](../../logs/remote-panels.md#dash-32-session-and-grant-rehearsal)
  exercised synthetic credentials. [Packaged scenarios](DASH-33-federated-request-panel.md#test-walkthrough)
  cover release substitution and framing. An approved publisher can forward
  data, and an authorized viewer can submit a request directly. The upstream
  service remains responsible for permissions.

### Whole-change review

Keep the browser responsible for resolving application assets. The host
can enforce release approval and disclose exchange failure independently
of page readiness. Extending the module loader would duplicate browser
work without resolving the difference in trust. Cache reuse varies across
browsers and sites, so the recommendation holds even with a cold cache.

## Result

Investigation complete. RoB approved the [prerelease trial](DASH-33-federated-request-panel.md#result).
The recommendation changes no defaults or grants. [DASH-24](../active/DASH-24-graduate-request-widgets.md)
remains independent. No physical wall display or public deployment was measured.
