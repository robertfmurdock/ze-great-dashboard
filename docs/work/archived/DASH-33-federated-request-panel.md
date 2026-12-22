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
2. The [shared manifest](../../../packages/shared/src/widget-manifest.ts)
   includes `widget.mode: page`, URL, HTML SHA-256, pinned policy and
   full-reply disclosure in the digest. The administrator grants this
   release and its exact `page_origin`. The board author opts in by
   selecting it. No separate viewer consent prompt appears.
3. The viewer's browser verifies policy and HTML directly from the publisher
   without credentials or redirects on those fetches. It then navigates a
   referrer-suppressed iframe with only allow-scripts and allow-same-origin.
   The [HTML check](../../logs/remote-panels.md#dash-32-entrypoint-verification)
   catches drift in fetched bytes. It cannot authenticate the subsequent
   navigation or any dependencies. Never proxy or host publisher code.
4. [Session startup](../../../packages/client/src/widget-session.ts)
   accepts one page handshake from the exact origin and frame window.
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
RoB approved the allowlist, publisher trust boundary, mixed-board framing
and packaged evidence for incubation on 2026-12-18. Keep
[module promotion](../active/DASH-24-graduate-request-widgets.md) independent.
No migration, publisher tooling, new proxy endpoint or standing grant
across releases.

## Plan

Closed in preview. Graduation and the primary extension choice are separate
decisions. No change to the prerelease switch.

## Execution log

The packaged redirect control loaded a dashboard board in a publisher
frame before destination protection. The browser and grant decisions,
including the laptop layout correction, are in the
[framing log](../../logs/remote-panels.md#dash-33--framing-and-approval).

Commit `7222390` delivered the trial. The closeout separates permission
checks from live exchange state and verifies the example's own pins.

## Closeout review

### Component map

[Publish a page](../../widget-author.md#publish-a-page) and give the operator
[one manifest and grant](../../board-configuration.md#approve-a-publisher-page).
The shared manifest adds `widget.mode: page`. The [allowlist](../../../packages/server/src/allowlist.ts)
matches the pinned binding, credential and exact `page_origin` once.
[The board route](../../../packages/server/src/app.ts) adds mount approval
to the public binding and the existing POST handler checks current authority.
The browser verifies its own origin separation, policy and entry bytes.
[The session](../../../packages/client/src/widget-session.ts) gives the page
only the resource label, accepts one port and reuses request handling.
[The panel](../../../packages/client/src/WidgetRequestPanel.tsx) keeps
readiness distinct from failed or stale exchanges.

### Test walkthrough

- [The page example pins the supplied HTML and author policy](../../../packages/shared/test/config/widget.test.ts#L122)
  caught one extra byte in the HTML. [A board author cannot supply the server mount approval](../../../packages/shared/test/config/widget.test.ts#L104)
  failed when the nested request binding accepted unknown fields.
- [v1 displays the selected history and v2 displays the selected history](../../../e2e/widget-upgrades-pages.spec.ts#L139)
  exercise a real click beside a working module. Only v2 retrieves the
  chart. The HTTPS upstream checks the bearer and GraphQL operation.
  [Unapproved page never contacts its publisher](../../../e2e/widget-upgrades-pages.spec.ts#L251)
  failed when the client skipped approval. Skipping integrity lost the
  HTML mismatch alert. [Correct HTML without CORS cannot start](../../../e2e/widget-upgrades-pages.spec.ts#L281)
  isolates the header from changed bytes.
- [Redirect cannot render dashboard HTML beside a working module](../../../e2e/widget-upgrades-pages.spec.ts#L292)
  observes document commits. Ignoring the sender checks lost the timeout in
  [the different-origin redirect](../../../e2e/widget-upgrades-pages.spec.ts#L336)
  and [the approved-origin sibling](../../../e2e/widget-upgrades-pages.spec.ts#L345).
  [Navigation closes the page](../../../e2e/widget-upgrades-pages.spec.ts#L366),
  [denied request leaves readiness visible](../../../e2e/widget-upgrades-pages.spec.ts#L402)
  and [an old reply stays visible with a stale warning](../../../e2e/widget-upgrades-pages.spec.ts#L421)
  separate session failure from exchange evidence.
- [Authorized viewer submits a custom body directly](../../../packages/server/test/widget-request.test.ts#L605)
  anchors the [re-pinned changes](../../../packages/server/test/widget-request.test.ts#L630),
  [grant and call substitutions](../../../packages/server/test/widget-request.test.ts#L657),
  [withdrawal](../../../packages/server/test/widget-request.test.ts#L674) and
  [anonymous viewer](../../../packages/server/test/widget-request.test.ts#L685).
  Each refusal checks zero upstream calls. Omitting the origin comparison
  changed missing and different origin refusals to 200.
- [Packaged editor schemas](../../../scripts/published/client.test.mjs#L109),
  [CLI](../../../scripts/test-packaged-configuration.mjs#L71),
  [disabled startup](../../../scripts/test-packaged-configuration.mjs#L196)
  and [Lambda viewer policy](../../../scripts/test-viewer-policy.mjs#L121)
  cover both modes with the example. The [verified statement scenario](../../../packages/client/test/SecurityDetails.test.tsx#L19)
  failed when page-specific disclosure was removed.

### Whole-change review

The publisher controls the application. The dashboard can verify one
download and the sender origin, never the dependency graph or the actual
navigation bytes. The matched permission serves both routes without a
second credential policy. The client checks permission before starting
exchange timers. Page verification and module URL construction are separate
from shared session lifecycle and port handling. Keep that shared path so
navigation and late replies receive the same treatment in both modes.

### Test review

The redirect check now observes the document Chromium commits. The sender
tests advance controlled time after observing the actual greeting. Allowing
self framing or skipping sender checks broke the corresponding assertions.
The direct-call test verifies the viewer's custom body at the upstream.
Release substitutions use structured changes to the original fields.
The layout review compared the mixed board at 1280×720 and 2560×1440.
The revised example fits all three rows. The test review replaced a mocked
missing-CORS response that also changed bytes with a real header omission.

## Result

The gated release supports independently hosted pages. Browser evidence
uses loopback HTTPS and a test certificate exception. Viewer refusals use
the packaged Lambda and route fixtures. Old-tab checks replay a previous
binding. No consumer rollout or target-display cache measurement.
