# Remote panels initiative

[DASH-12](work/archived/DASH-12-feature-incubation.md) places widget contracts in
[incubation](contributing.md#feature-incubation). Keep the policy and slot there
until owner review after DASH-9 and DASH-7. Built-in attribution stays available.

The [whole-panel design](remote-panel-design.md) is implemented for scalar HTTP values and
pipeline status. [DASH-6](work/archived/DASH-6-remote-panel.md) records the client 0.35.0
publication and live CDN verification. [DASH-2](work/archived/DASH-2-remote-panel-design.md#result)
settled the [slot contract](remote-panel-design.md#pipeline-contributors-slot).
The questions below record the original brief. [DASH-9](work/archived/DASH-9-widget-policy.md)
owns the shared policy and disclosure work. DASH-7 owns contributor evidence and the slot.

[DASH-157](work/archived/DASH-157-build-panel-widgets.md) proposes [one area inside
a build panel](build-panel-widgets.md). [DASH-160](work/archived/DASH-160-build-panel-blocks.md)
recommends common layout rules for native details and widgets.
[DASH-158](work/archived/DASH-158-build-widget-readings.md) adds selected
build readings in preview and [DASH-159](work/archived/DASH-159-build-widget-requests.md)
adds independent module requests in preview. [DASH-163](work/archived/DASH-163-combined-widget-access.md)
found a late reply race when combining the inputs. [DASH-164](work/archived/DASH-164-crew-artwork-service.md)
uses one transfer grant and a fresh session whenever the run, commit or names change.
[DASH-166](work/archived/DASH-166-embedded-releases.md) demonstrates
optional production updates for a specific embedded module and host.
[DASH-135](work/active/DASH-135-widget-release-integration.md) tracks what
an operator still has to adapt for a whole panel on an existing board (#124).

[DASH-167](work/archived/DASH-167-embedded-widget-testing.md) brings the
installed Playwright workflow to embedded widgets.
[DASH-168](work/archived/DASH-168-share-widget-reads.md) adds
[scheduled subscriptions](widget-author.md#follow-one-dashboard-schedule)
across independently approved instances of the same request module.

## Closing the current widget work

Use these outcomes to decide when to return to the broader roadmap.
The cards can proceed independently.

- [DASH-171](work/archived/DASH-171-build-transfer-images.md) demonstrates
  per-panel image approval and withdrawal alongside build transfers.
  [DASH-144](work/archived/DASH-144-credit-refresh.md) found a visible
  interruption on refresh. [DASH-172](work/archived/DASH-172-steady-credits.md)
  keeps unchanged credits visible while the host refreshes the build.
- [DASH-173](work/archived/DASH-173-contributor-position.md) applies
  [DASH-160's block rules](work/archived/DASH-160-build-panel-blocks.md#result)
  to [sharing a row with build status](board-configuration.md#place-a-build-detail-beside-status).
  Opening reported credits from status is a separate preview choice.
  With both options, a compact transfer can share just the status row
  when neither full layout fits.
  [DASH-174](work/archived/DASH-174-build-detail-reflow.md#result) keeps
  the measured fallback for enlarged text and nested reports while
  avoiding repeated writes to an unchanged column.
  [DASH-176](work/archived/DASH-176-compact-build-checks.md#result)
  gives GitHub checks the full width below the compact status row
  when the context and first result fit, following [the report on #136](https://github.com/robertfmurdock/ze-great-dashboard/issues/136#issuecomment-8205711991).
- [DASH-31](work/active/DASH-31-vite-widget-plugin.md) shows the smallest
  working packaging path for pages and modules.
  [DASH-135](work/active/DASH-135-widget-release-integration.md) establishes
  what an ordinary deploy still requires on an existing board.
  Record the evidence even when existing tools suffice.
- [DASH-24](work/active/DASH-24-graduate-request-widgets.md) records RoB's
  support decisions and proves the approved combinations from first use
  through removal. A deferral should name the missing evidence and what
  would justify reopening the decision.

Review the outcomes and any unresolved issue with RoB before expanding
widget scope. Compare the next investment against the
[remaining 1.0 evidence](implementation-status.md#current-gaps-and-next-evidence)
for built-in signals, deployment and radiator usability.

## Build widget decisions

Keep the same build detail area as capabilities change. For each proposed
combination, show what the author selects, what the administrator approves
and what the viewer can verify. These are the cases needed for
[#134](https://github.com/robertfmurdock/ze-great-dashboard/issues/134).

| Module receives                             | Service access                                 | Current preview or proposed work                                                                          |
| ------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Selected build evidence only                | None                                           | Exact reading grant, including [selected commit fields](work/archived/DASH-169-build-widget-head-sha.md). |
| No build evidence                           | Independent requests and optional shared reads | Request grant today, with explicit sharing approval for each participant.                                 |
| Contributor names or selected commit fields | One-shot requests                              | One transfer grant for the fields, package, source and destination.                                       |
| Approved build evidence                     | One-shot requests and shared reads             | [Explicit sharing approval](board-configuration.md#share-scheduled-reads) on each transfer grant.         |

The board owner chooses placement. The administrator approves each embedded
host and decides separately whether to delegate future releases. Neither
packaging nor promotion can add a field or a permission. The widget owns
its queries and presentation. Dashboard owns accurate build evidence,
delivery to approved recipients and visible exchange failures.
The [combined example](work/archived/DASH-170-transfer-subscriptions.md#combined-example)
for #134 pairs a shared roster with independent lookups for two displayed commits.
[External images](board-configuration.md#approve-external-images) require
separate approval on each request module's own grant, including transfers.
Withholding it leaves the approved service and roster available.

## Privileged widget access

The [request grant](board-configuration.md#approve-a-widget-request) is the first
implementation. It binds a manifest and a dedicated bearer to an exact
endpoint and resource label. It covers request panels and independent build blocks.
Independent [reading grants](board-configuration.md#approve-a-widget-reading) bind the full provider source and selected reading to a recipient.

- [DASH-18](work/archived/DASH-18-widget-requests.md) proves interactive GraphQL
  with a widget-authored POST body. This deliberately
  extends the original push-only design. Unlike the initial
  [#107 brief](https://github.com/robertfmurdock/ze-great-dashboard/issues/107),
  the widget initiates requests and interprets full bounded responses, including
  application errors. The dashboard enforces the approved exchange without
  classifying GraphQL operations or certifying the data. The incubating
  allowlist review is complete. [DASH-20](work/archived/DASH-20-credential-access-policy.md)
  blocks credential use after a viewer policy change in preview. RoB approved
  that boundary for incubation. Stable support still needs owner review.
- [DASH-19](work/archived/DASH-19-widget-reading-grants.md) protects existing
  credentialed readings delivered to whole panels and contributor slots using
  their current pins. A board update alone cannot transfer access to new code.
  RoB approved the allowlist for incubation on 2026-12-18. Stable support
  still needs owner review.

[DASH-24](work/active/DASH-24-graduate-request-widgets.md) tracks moving
request widgets to supported status.

### Shared grant and release checks

Keep the credential and its grant policy in separate server-controlled settings.
Require an explicit match for the approved package, endpoint,
resource and disclosure scope. Bind code and policy transitively for
manifest packages. Default to denial. Allow credential rotation independently
of package approval. Check every path to a protected credential, including
board-selected `token_env` references. Document how administrators inspect the
effective permissions and apply or revoke grants manually from day one.

The private channel isolates widget instances. It cannot hide responses from
authorized board viewers or stop approved code from sharing them. Disclose both
limits alongside the data and network permissions in Security details.

Keep validation in `packages/shared/src/board-config.ts` for board fields and
proxy authorization in `packages/server/src/allowlist.ts`. Flag allowlist changes
for human review in the commit message and summary. Use the existing
[incubation switch](contributing.md#feature-incubation). Off, reject disabled
inputs in the validator and server and prevent execution. On, exercise accepted
and refused cases through real routes and packaged frames. Prove each new
boundary with a failing negative control and restore green. Keep built-in
behavior working in both modes. Require owner review of grants, disclosures,
failure behavior and release evidence before graduation.

### Independent board audiences

[Named boards in one configuration](board-configuration.md#serve-boards-on-multiple-hostnames)
share an authentication policy. Board and panel IDs route requests to configured
instances. [Embedded grants](work/archived/DASH-165-embedded-widget-grants.md)
also require an exact board and panel. Within that panel the owner controls
layout. A whole-panel grant still applies across that deployment.
[Hosted deployments](logs/hosted-deployments-log.md) can
share a listener while keeping separate grants per hostname.

Before allowing independent audiences or editors within one deployment,
revisit board and panel restrictions. Decide whether to bind approval to a
stable audience, board or panel. Test moving a widget into a less restricted
board and changing the audience of an existing board without changing its ID.
Both must preserve the administrator's intended disclosure boundary.

### Future outcome — Review installations and upgrades

Write a card once there is a concrete package and grant format to inspect.
An administrator should be able to inspect an initial installation, compare a
candidate with the approved version and generate a proposed grant for review
without writing server configuration or approving access. Show changes to code,
author policy, endpoints, credential bindings, disclosed data
and network permissions. Keep credential values out of the report.

The decisive example is a renderer-only upgrade. Even when every permission
is unchanged, identify the changed executable code, show which private data
it would receive and leave the existing authorization untouched.

## Pinned module packages

For [#110](https://github.com/robertfmurdock/ze-great-dashboard/issues/110), measure two
independent benefits in sandboxed request panels. An eager widget can reuse dependencies
across upgrades. A viewer who never opens a chart can avoid downloading it entirely.

- [DASH-21](work/archived/DASH-21-widget-loader-experiment.md) found that
  relative chunks fail from blobs. Bare names worked during render and
  host lookup deferred a chart until the click in Chromium. The
  [follow-up](logs/remote-panels.md#2026-12-18--browser-enforcement-and-package-approval)
  demonstrated ordinary relative imports through a dashboard package directory.
- [DASH-22](work/archived/DASH-22-widget-upgrades.md) proves reuse with an entirely eager build.
- [DASH-23](work/archived/DASH-23-widget-lazy-loading.md) uses native static and dynamic imports.
  RoB ruled out server proxying and hosting widget code.

DASH-22 supplies the [eager package support](widget-author.md#reuse-code-across-request-panel-releases)
and controlled-origin evidence. DASH-23 reuses its checks and exercises
the deferred loading path separately. Apply the [shared grant and release checks](#shared-grant-and-release-checks)
to both. Keep single-file widgets working unchanged. Image permissions in
[#109](https://github.com/robertfmurdock/ze-great-dashboard/issues/109) confer no code permissions.

### Package acceptance

Generate one manifest from the final build. Include the entry, transitive files,
exact HTTPS URLs, digests and pinned author declaration. Include aliases for bare specifiers. Keep the
[existing installation flow](board-configuration.md#approve-a-widget-request).
Operators review one package regardless of file count. Show all destinations and
permissions. Verify the inline manifest against its pin before using any URL.
Changing a mapping or digest must fail with the old pin and, after repinning,
deny credential use under the old grant with zero upstream calls.

Exercise the published API through the packaged dashboard and controlled origins.
Reject ambiguous identities. The current file count limit is under review in DASH-26.
Restrict script origins
and executable hashes independently. Test undeclared imports, changed
bytes on approved origins, redirects to other publishers and cache hits.
Review package sizes, publisher trust and caching before granting access.
Change a nested file
at its approved URL on a fresh fetch and prove its execution marker stays absent
while the panel reports failure. Never retry through an unchecked import.

## Request widget follow-ups

Each change can ship independently in incubation under the
[shared grant and release checks](#shared-grant-and-release-checks).

- [DASH-25](work/archived/DASH-25-widget-import-names.md) accepts exact scoped and subpath names.
- [DASH-26](work/archived/DASH-26-widget-module-count.md) replaces the dependency count cap
  with validation of the existing frame limit of 17 script origins.
- [DASH-27](work/archived/DASH-27-widget-module-queries.md) preserves fixed public queries on executable URLs.
- [DASH-28](work/archived/DASH-28-widget-image-origins.md) implements opt-in image origins.
  RoB approved the allowlist for incubation. The administrator decides which providers may receive data.
- [DASH-29](work/archived/DASH-29-widget-cache-reuse.md) identified the Chromium test certificate
  setting behind different transfer costs. Authors can [measure updates](widget-author.md#measure-an-entry-only-update) on target displays.

### Publisher applications and independent permissions

[The page trial](work/archived/DASH-33-federated-request-panel.md) lets
trusted publishers run an application on a dedicated origin.
[DASH-31](work/active/DASH-31-vite-widget-plugin.md) starts with packaging
that application. [DASH-37](work/archived/DASH-37-publisher-page-guidance.md)
makes a refusal understandable under today's policy.

A weather display illustrates two different needs. A publisher can supply
its own content with [no board data](work/archived/DASH-38-display-only-pages.md).
An operator may separately want to authorize a
[public API call](work/archived/DASH-39-public-widget-requests.md) from the
dashboard server. Neither grants access to other board readings. Both are available in preview.
The graduation review covers only the
combinations explicitly accepted by the owner.

## Original outcome

Let a board use independently hosted frontend code (a micro frontend) without forking or rebuilding
the dashboard. There are two extension shapes:

1. **Whole remote panel.** Code hosted elsewhere owns a panel's visual control. Motivating example:
   a **Coupling** panel whose presentation is owned and hosted by Coupling.
2. **Remote panel feature (slot).** A built-in panel keeps its layout and status semantics, and a
   remote component renders one region of it. Motivating example: a component that renders a
   build's **contributors** in a fun way inside the ordinary pipeline panel.

[1.0 commitment](1.0-commitment.md) requires the following for this work:

- a documented trust, isolation, origin and versioning model;
- an extension contract covering lifecycle, data envelope, failure behavior, version pinning and
  security limitations;
- at least two independently hosted widget examples.

## Starting point

The design doc (`ze-great-idea-pit/tool-ideas/trust-dashboard.md`, _Widget Extensibility_) already
sketches shape 1:

- an ES module at a pinned URL that exports `render(ctx)`;
- a host-served bootstrap document inside a sandboxed iframe;
- data pushed in by the host over `postMessage`, never fetched with credentials;
- a per-widget CSP with an empty-by-default `connect` list;
- the widget as a _replacement renderer for an existing signal_, with the widget URL never entering
  the allowlist derivation.

Start from that sketch. Confirm or revise it deliberately. Record any departure in the design doc
rather than letting local precedent drift from it.

## Tensions to resolve

Both motivating examples push past the existing sketch.

### Data beyond built-in signals

A remote panel like Coupling's needs data that is not a built-in signal. The dashboard defines
and tests the API a remote module gets. What a consumer builds on it, including how a module
authenticates to its own origin, belongs to that consumer. Decide:

- how a module declares widget-owned network reach through `connect`, and how the host
  enforces it;
- how the panel discloses that a widget-owned reading carries the widget's authority, not the
  host's;
- what the frame does and doesn't provide to a module that needs its own sign-in. A sandboxed,
  opaque-origin frame has no host token, and browser privacy policy may block the widget origin's
  cookies. Verify that in real browsers so the author guide is accurate.

A consumer-specific server source, such as a Coupling adapter, is out of scope for this initiative.

### Slots

The sketch does not cover slots. Define:

- which built-in panels expose slots, with their names and sizing contract;
- what data a slot receives (a projection of the host panel's envelope, not the whole envelope);
- how a slot fails without degrading its host panel;
- whether slots also need iframe isolation. One iframe per slot per panel affects layout, motion and
  cost.

### Contributor data

GitHub Actions now supplies opt-in head commit names. The separately authorized
[slot](board-configuration.md#share-head-commit-names-with-a-widget) receives only
complete attribution. The client includes a pinned second example. [Client 0.37.0](logs/remote-panels.md#2026-12-16--public-widget-delivery)
served both pinned examples in Chromium. Owner review for graduation remains open.

### Host-owned honesty

A remote renderer must not be able to make an unreadable panel look healthy or blank. Decide what
chrome the host keeps:

- the status glyph and label;
- stale, error and loading disclosure;
- load-timeout and crash disclosure.

Decide what the widget may draw, and how remote failure is projected through `DiagnosticSink`.

## Constraints to preserve

- **Immutable Web Application.** The client bundle stays environment-free. The host serves the
  bootstrap document so the host controls its CSP. Decide where that document lives relative to
  `ASSET_PATH`.
- **Allowlist.** Every rule that decides what the proxy fetches stays in
  `packages/server/src/allowlist.ts`. Any new source is called out for human review.
- **Shared schema.** New config fields and cross-field rules belong in
  `packages/shared/src/board-config.ts`, so that `validate` and the editor schema see them.
- **Panel registry.** Remote panels and slots fit the typed contract in
  `packages/client/src/panel-registry.tsx`. They do not get a parallel list of supported types.
- **Curated dependencies.** The baseline is native ESM, iframes and `postMessage`, not a
  module-federation framework. Any added dependency needs an explicit justification.
- **Versioning and trust.** Widget URLs are pinned and change only through reviewed config. Decide
  whether Subresource Integrity is supported or required, and how it applies to dynamic `import()`.
- **Wall design.** Viewport-scaled type, the validated status palette, status that is never color
  alone, and the [motion rules](motion-design.md) all reach into frames. Decide which theme tokens a
  widget can use.

## Incremental delivery

1. **Design and discovery.** Update the design doc's _Widget Extensibility_ section, or a linked
   design doc. It should cover:
   - both extension shapes;
   - the widget contract: lifecycle, envelope or projection, failure behavior and version pinning;
   - the isolation and CSP model;
   - the data-access contract for readings that are not built-in signals;
   - security limitations.

   Spike the riskiest assumptions and gather browser evidence for at least:
   - opaque-origin module loading with CORS;
   - iframe sizing inside panel and slot layouts;
   - widget-origin authentication under current browser privacy defaults.

   Where a condition cannot be reproduced, record that boundary and the nearest representative
   evidence. Resolve each tension above, or defer it explicitly with a reason. Finish by rewriting
   the remaining slices below into concrete slices. Each slice needs:
   - its own acceptance criteria;
   - its own release marker;
   - negative controls for its security boundary. For example: a widget cannot read host storage,
     cannot reach an origin outside `connect`, and cannot suppress host status disclosure.

2. **Outcome cards**, each owning its own releasable slices. Built-in contributor evidence can proceed independently:
   - [DASH-6](work/archived/DASH-6-remote-panel.md): the whole remote panel API, including the host
     frame, data access, pinning and failure disclosure, proven with fixture modules.
   - [DASH-9](work/archived/DASH-9-widget-policy.md): disclose widget permissions and require
     both code and author policy pins before execution, including for the contributors slot.
   - [DASH-7](work/archived/DASH-7-pipeline-contributors.md): contributor evidence on the pipeline
     panel, and an independently hosted contributors slot.

   DASH-6 delivered the frame and pinning. DASH-7 reuses them with a narrower projection
   of the head commit author and credited co-authors. Consumers own their modules.

Each slice must leave the product and its published configuration coherent and pass
`npm run check`. Do not expose a configuration option before its host and widget behavior work
together.
