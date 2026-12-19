---

area: remote-panels
review: allowlist
---

# DASH-33 — Run an independently published web application as a request panel

## Outcome

A team can ship an ordinary web application and display it on a restricted
dashboard. It can change frameworks or split a chart into lazy chunks without
changing host code or giving the dashboard a dependency inventory. The
operator reviews one immutable page release and grants access to a specific
API. Viewers can tell whether the application started and when the dashboard
last received a reply, even if the application displays an old result.

## Trust boundary

[Ownership over extraction](../../implementation-status.md#product-principles)
guides the split. The publisher owns its build, assets, storage and network
policy. The administrator approves a dedicated HTTPS origin separate from the
dashboard and signed-in applications. Trust everyone who can deploy there
with the full reply. The page can send data elsewhere, use available publisher
sessions and change CSP independently of the HTML. The dashboard cannot
enforce the module sandbox's image restrictions inside that document.

The server administrator separately approves the viewer policy, exact
release, endpoint, resource and credential. Board edits cannot expand them.
The page supplies the entire request body. Any authorized viewer can submit
one directly. The upstream owns API permissions. Only the server attaches
the bearer. Share no viewer token, identity or host readings with the page.

## Feature flow

1. The publisher serves a versioned static HTML entrypoint and a pinned
   policy, both readable by the board via CORS. Serve identical HTML to
   verification and navigation. Publish a fresh URL and digest together
   on upgrade. Budget for two cold HTML transfers.
2. Extend the [shared manifest](../../../packages/shared/src/widget-manifest.ts)
   with an explicit page mode. Include the mode, URL, HTML SHA-256, pinned
   policy and full-reply disclosure in the manifest digest. Preserve existing
   module manifests and pins. Require independent server approval of the
   publisher and matching release grant before mounting.
3. The viewer's browser verifies policy and HTML directly from the publisher
   without credentials or redirects on those fetches. It then navigates a
   referrer-suppressed iframe with only allow-scripts and allow-same-origin.
   The [HTML check](../../logs/remote-panels.md#dash-32-entrypoint-verification)
   catches drift in fetched bytes. It cannot authenticate the subsequent
   navigation or any dependencies. Never proxy or host publisher code.
4. Adapt [session startup](../../../packages/client/src/widget-session.ts)
   to accept one page handshake from the exact origin and frame window.
   Reuse the port, request IDs, failure reporting, timeouts and teardown.
   Close on navigation or replacement and discard late replies. Keep
   readiness separate from [exchange health](../../../packages/client/src/WidgetRequestPanel.tsx).
5. Reuse the request route and [server authorization](../../../packages/server/src/allowlist.ts).
   A new release needs a new grant digest even when endpoint and resource
   stay fixed. Withdrawal stops future calls when the new settings take
   effect. Reload open boards to remove old pages. Delivered data cannot
   be recalled.

## Evidence

Turn the [DASH-32 rehearsal](../../logs/remote-panels.md#dash-32-session-and-grant-rehearsal)
into release evidence against the packaged dashboard.

- **Two releases, one host.** Serve a working showcase from a separate
  HTTPS fixture using only the documented protocol. Change the second
  build to import a chart on demand. Display an upstream result in both
  versions after approval. Observe the click, chart and exact server-side
  request. Keep credentials out of browser traffic and public config.
- **Approval survives neither substitution nor withdrawal.** Start from
  a working grant. Change mode, origin, URL, HTML pin, policy, endpoint
  and resource individually. Reject the old tab after upgrade, the new
  release under the old grant, an unauthorized viewer and calls after
  withdrawal. Assert zero upstream calls per refusal. Exercise direct
  authorized submission too. Check that an unapproved page never mounts.
- **Frame isolation.** Reject wrong-origin and sibling handshakes. Exercise
  redirects and subsequent navigation on a board containing both module
  and page panels. Prove dashboard application documents cannot load in
  the publisher frame while legitimate embedding still works. A refused
  handshake alone misses the document load. Check existing embedding needs
  before imposing any global framing restriction.
- **Honest status.** Show policy or HTML mismatch, CORS failure, startup
  timeout, navigation, denied exchange and stale results with accessible
  labels and glyphs. Review alongside working panels at laptop and wall
  sizes. Security details must explain publisher control, the verified
  policy, data exposure and the limits of the HTML check.
- **Incubation.** In one build, verify the editor schema, built validator,
  startup and execution with the switch off and on. Reject disabled input
  explicitly and prevent page loads and calls. Preserve existing widgets,
  their grants and network controls. Cache performance on target displays
  is optional evidence. No consumer deployment is required.

## Delivery

`[minor]` behind [ENABLE_PRERELEASE_FEATURES](../../contributing.md#feature-incubation).
Human review is required for allowlist changes. Flag them in the implementation
summary and commit message. RoB must review the publisher trust boundary,
mixed-board framing and packaged evidence before graduation. Keep
[module promotion](DASH-24-graduate-request-widgets.md) independent.
No migration, publisher tooling, new proxy endpoint or standing grant
across releases.

## Plan

1. Establish the mixed-board framing baseline and capture failed controls
   for release substitution and redirects. Resolve where framing policy
   belongs before enabling a page to run. Keep probes with the feature
   until the full gate passes.
2. Ship one complete gated request flow with the two-release showcase,
   refusal cases, visible states and operator and publisher guides. Document
   approval, upgrade, rollback to a previously approved release and removal.
   Review design and tests separately at [closeout](../closeout.md).
