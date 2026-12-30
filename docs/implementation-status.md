# Trust Dashboard: Implementation Status

This is the living engineering companion to [the original pitch](./original-pitch.md). The pitch
records the product idea and architectural reasoning as it existed before implementation. This
document records what is actually in the repository, what has been verified, and where reality has
changed the sequence or scope.

The pre-1.0 release promise is recorded separately in [What 1.0 Means](./1.0-commitment.md). That
document is the gate for a 1.0 claim; this page is only the current evidence and implementation
status.

Detailed dated slices are recorded in [the Stage 4 HTTP value log](logs/stage4-http-value-log.md),
the earlier [Stage 2 GitHub Actions log](logs/stage2-github-actions-log.md), and the [dashboard
package and deployment log](logs/dashboard-package-log.md). The current layout-resolution decisions
and verification are recorded in the [layout resolution log](logs/layout-resolution-log.md).
The current distinction between implementation and 1.0 readiness is recorded in the
[1.0-readiness log](logs/1.0-readiness-log.md).

## Product principles

The dashboard is an information radiator, not a convenient place to make unearned assertions. These
principles govern changes to the product and the way it is introduced to prospective users:

- **Evidence over assertion.** A panel identifies the authority behind a reading, says when it was
  observed, and leads back to the source. Unreadable, unknown, stale, and failed states are evidence
  to render, not gaps to hide or turn green.
- **Ownership over extraction.** The operator keeps the dashboard, configuration, and credentials in
  an environment they control. The project is not a hosted analytics service or a system of record;
  secrets remain outside browser configuration and board files, and access is an explicit security
  boundary.
- **Legibility over decoration.** A wall display is only useful when its evidence is readable by the
  people relying on it. Status is conveyed in words and glyphs as well as color, motion cannot be
  the sole carrier of meaning, and the accessible representation retains the same evidence as the
  visual one.
- **Value without lock-in.** The software is MIT-licensed and carries no license or per-user fee.
  It should remain modest to operate and straightforward to leave: infrastructure costs are the
  operator's deliberate choice, and measured operating-cost examples are evidence rather than a
  price promise.

Supported integrations and presentation details will change. These commitments should not: a new
capability earns its place by strengthening them or, where it creates a tradeoff, making that
tradeoff explicit and reviewable.

## GitHub Actions test totals

Standalone and embedded counts use the same [comparison policy](board-configuration.md#github-actions-test-totals).
[DASH-15](work/archived/DASH-15-test-count-retries.md) covers failed attempts, retries
and older browser history without workflow outcomes. The server remains stateless.
[DASH-133](work/archived/DASH-133-test-count-chart-fit.md) keeps the trend
visible in narrower standalone panels with space for another line.

## Deployment status

`public-assets.zegreatrob.com` is live and is the stable public package contract. The release
workflow publishes that tarball's versioned client assets, then deploys the exact pre-publish tarball
through one persistent consumer reference stack. The existing infrastructure provision owns its
artifact bucket and scoped roles. Its board has no third-party source, so it verifies package,
artifact, CloudFormation, Lambda, and hosted-client integration without asserting an upstream panel's
availability.

The verified `main` release publishes the server-only Docker image to GHCR with an exact
semantic-version candidate tag during the check job. The same job smoke-tests that exact image in a
one-shot ECS Fargate task, alongside the reference Lambda smoke test. Only after all release gates
pass does the release job promote that tested image to the `latest` alias. Compose runs the
published image by default and has an explicit local-build override; each stable image defaults
`ASSET_PATH` to the matching immutable public client path while retaining an explicit runtime override.
It never contains the client build or environment-specific configuration.
The ECS task is stopped and its temporary task definition and cluster are removed so the test does
not leave a billable long-running service behind.

The persisted compute-mode migration and ECS dogfooding path are now verified in the real release
workflow. Run `33107035840` for commit `28cda79971ace7a67151336d98987109d0bef84b` completed Build
and check, consumer bootstrap validation, and Release. The validation stacks were repaired through
the reviewed contributor script; the repository’s persistent reference deployment remains Lambda,
while ECS validation remains an ephemeral task with no service or load balancer.

## Current checkpoint

The repository has the immutable web application shell and the first live data slices working
locally. The current implementation includes:

- Immutable client assets with a server-rendered, no-store entrypoint and injected `window.env`.
- YAML board configuration validated once at startup.
- A bounded panel endpoint; the browser supplies a board and panel id, never an arbitrary URL.
- GitHub Actions `pipeline-status` panels with normalized status, source links, timestamps, cache
  validator forwarding, and explicit upstream error envelopes.
  [Build panels](work/archived/DASH-42-build-panel-layout.md#result) group branch, timing and age above optional check reports.
- Opt-in named GitHub checks on a selected Actions run's commit, with bounded check reads and
  incomplete or unavailable evidence disclosed alongside the workflow result.
  [Selected running check previews](work/archived/DASH-16-github-check-progress.md#result) are supported and opt-in.
  [Closed previews](work/archived/DASH-35-running-task-legibility.md#result) wrap to two lines over full-panel animation.
  [Expanded reports](work/archived/DASH-36-check-details-overflow.md#result) replace the preview and wrap long task paths within the checks region.
  [Missing check warnings](work/archived/DASH-34-defer-missing-checks.md#result) now wait for workflow completion by default.
- GitLab CI `pipeline-status` panels with the same bounded server contract, including GitLab.com
  and configured self-managed instances.
- Azure DevOps `pipeline-status` panels with the same bounded server contract.
  Offline replay covers captured Build List and Timeline responses.
- Independent client polling with panel/board/default refresh precedence, adaptive active-run
  cadence, no overlapping requests, 304 preservation, and lifecycle cleanup.
- Server-authoritative client update checks: the browser polls the no-store client identity endpoint
  every 60 seconds and reloads when the server selects a different immutable client.
- Source-agnostic `http-value` panels. They fetch configured HTTP(S) endpoints, accept plain scalar
  text or JSON, and support the deliberately small field-and-index JSON-path subset. One panel can
  also compactly show up to four independently fetched HTTP facts with their own source evidence.
  [DASH-175](work/archived/DASH-175-grouped-fact-reflow.md#result) keeps
  those readings accessible in portrait and lets a short group scroll.
- Radiator layout polish: configured 12-column positions are rendered, narrow screens collapse to a
  readable single column, and every observation discloses relative age with stale readings emphasized.
- Layout reporting is explicit: positions outside the intended 12×12 canvas and overlaps are shown
  through the Diagnostics-adjacent warning control, with authored and legal normalized YAML
  downloads that preserve panel settings.
- Local development watches the configured board file, so editing deployable board configuration
  restarts the server listener without making the example board itself part of the product contract.
- Docker, Lambda bundling, publishable local consumer/AWS packages, fixture-driven tests, and the
  repository-wide `npm run check` gate.

[DASH-40](work/archived/DASH-40-aws-composition.md) verifies an operator-owned
[Lambda composition example](../examples/aws/README.md) locally across AWS packages
0.44.1 and 0.44.2. CloudFormation resolution and effective IAM remain operator checks.

Verification covers the client production build, the core board validator, AWS adapter Lambda
archives, publish staging, the checked-in reference consumer inputs, scoped reference IAM names, and
the release ordering. The GitHub workflow builds exact-version client, AWS and tools tarballs, publishes
the client tarball's versioned files to S3 after rejecting immutable-key collisions, deploys the AWS
tarball to the consumer reference, publishes all three through npm trusted publishing, confirms registry
visibility, and only then creates the Git tag; core and shared remain internal workspace packages.

Direct npm dependencies are refreshed daily by a manually dispatchable workflow that updates the
root project and every workspace, regenerates the lockfile without lifecycle scripts, and opens an
update PR. It enables rebase auto-merge only after the existing Build workflow and normal branch
protection rules accept the change. Tests are release evidence for this path: the fast gate targets
distinct real interfaces and failure modes rather than coverage targets or structural duplication;
an update-caused regression earns the smallest meaningful real-interface regression test. GitHub
Actions and Docker base-image updates remain deliberate review work.

Focused interface checks are encouraged during implementation to preserve fast feedback, but every
commit remains subject to the unified `npm run check` gate. The current updater also deliberately
excludes the pinned npm toolchain; updating npm requires a separate review of the Node 26/npm
11.19.0 CI contract.

Snapshot versions such as `0.6.0-SNAPSHOT` use the same checks and exact tarball path, then run
npm connectivity and publish validation in dry-run mode. They do not publish client assets, AWS
references, npm packages, Docker images, or Git tags. The workflow keeps this as one release
version source and gates only the externally visible boundary, so stable releases follow the same
shared path. Other prerelease conventions are not part of the release contract.

## Current gaps and next evidence

GitHub checks are available within GitHub Actions pipeline panels; independent selection and
cross-panel request sharing remain open. [Provider evidence](work/archived/DASH-3-check-provider-identity.md#result)
shows why a matching name proves neither provider coverage nor a unique run. The scope, remaining design boundaries, and
incremental evidence plan are tracked in the [GitHub Checks initiative](github-checks-initiative.md).

All three CI adapters are available in both modes. The next integration milestone is
to establish the evidence needed for their 1.0 support claims. For each provider, capture
and redact representative real responses, replay them through the normal bounded panel route, and
change support wording only when the full [1.0 integration contract](./1.0-commitment.md#product-and-integrations)
is evidenced. A live functional experiment can complement that evidence, but cannot replace a
replayable corpus.

<!-- biome-ignore format: Biome's Markdown table formatter is non-idempotent for this table. -->
| Integration    | Evidence now                                                                                                                                                   | Evidence still needed before 1.0 support                                                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub Actions | Redacted real captures cover completed success, failure, cancelled, and in-progress lifecycle outcomes; controlled route tests cover cache and error handling. | Add redacted real-response evidence for unknown/no-run, unauthorized, and upstream-failure outcomes.                                                             |
| GitLab CI      | Controlled contract coverage plus one real self-managed GitLab CE success experiment through the bounded panel route.                                          | Add a redacted replayable fixture corpus and non-happy-path evidence, including running, unknown, unauthorized, and upstream-error outcomes.                     |
| Azure DevOps   | A local read-scoped PAT verified the happy path. The panel route replays captured Build List and Timeline responses for the build lifecycle, no runs, and anonymous 401. A controlled 503 covers the service-error mapping.             | Capture a real provider outage response when available. Verify private access denial with restricted credentials. Capture a real throttling response if one occurs. |

Other 1.0 evidence gaps follow in priority order:

1. Persistent verified AWS ECS evidence, including the required operational lifecycle, alongside the
   existing Lambda reference path.
2. Documented and verified Cloud Run and Cloud Functions paths, each with a live reference
   deployment.
3. The remote extension/widget trust contract and independently hosted examples required by the
   extension commitment, planned in the [remote panels initiative](remote-panels-initiative.md).
4. Browser accessibility and resilience evidence across representative boards and every supported
   panel state.
5. A clearly fast local feedback tier if the 21-second unified gate becomes a workflow problem;
   `npm run check` remains the release gate.

## Development workflow log

Recorded 2026-12-27: the [client build](contributing.md#react-compiler) enables React
Compiler and keeps existing manual memoization. The [adoption check](logs/browser-test-audit.md#enabling-react-compiler)
confirmed the added download and build costs. The nine-panel trial established no clear speedup.

Recorded 2026-08-21: browser diagnostics now form a client-only feature boundary: a versioned,
typed event union is recorded through a narrow sink into browser-local retained evidence, and the
footer consumes the store through React's external-store API. Polling lives in `usePanelSignals`,
which preserves fetch, 304, parse-failure, transition, and cleanup behavior without coupling panel
work to `App`, storage, or the diagnostics UI. No server or shared event contract was added because
these are browser-local viewer observations, not source facts or server logs. Keep the explicit
panel branches until the next distinct panel type can introduce a registry that replaces them rather
than duplicating selection and presentation logic.

Recorded 2026-08-18: the server's TypeScript watcher now includes a local `BOARD_CONFIG_URL` path.
This keeps board edits in the normal local feedback loop. Remote board URLs are not treated as
filesystem watch targets, and deployed behavior is unchanged. The realistic team board remains an
example configuration rather than an ongoing product-history concern.

Recorded 2026-08-18: completed the first radiator layout pass. The example board now demonstrates an
asymmetric 8/4 split, while the team board groups build health first, gives the dashboard build a
full-width anchor, and presents published versions in a regular two-column section. Coordinates were
adjusted as a set so panels do not overlap. The client now renders those positions and marks readings
older than five minutes as stale while retaining the exact observation time.

## Deliberate differences from the pitch

### GitHub Actions came before Azure DevOps

The pitch chose Azure DevOps first because it was the immediate need and the harder adapter. In
practice, a legitimate read-scoped ADO fixture source and token were not available, while GitHub
Actions provided real public responses suitable for capture and replay. GitHub therefore became the
first source adapter. Azure DevOps `pipeline-status` is now supported by the released server image,
with real public-response replay for the lifecycle and selected errors. The remaining qualification
gaps are listed above.

### `http-value` is now implemented

The source-agnostic HTTP signal was inexpensive and demonstrated that the board model is not
CI-specific, so it followed GitHub polling rather than waiting for ADO. Its allowlist is derived
from the exact configured URL, and it has no named source or stored credential in the MVP.

### Remote renderer support

[DASH-12](work/archived/DASH-12-feature-incubation.md) gates widget validation,
execution and the author contract behind `ENABLE_PRERELEASE_FEATURES=true`.
The immutable client publishes both editor schemas. Widget promotion awaits owner
review after DASH-9 and DASH-7. Incubation does not meet the 1.0 extension commitment.

[Remote panels](board-configuration.md#remote-panels) can replace a scalar HTTP value or
pipeline view. The [showcase](../examples/widgets/release.mjs) runs on a separate fixture
origin in the packaged browser suite. The client npm tarball includes the same bytes and
a board pinned to its exact version on jsDelivr. [Client 0.35.0](work/archived/DASH-6-remote-panel.md#result)
was verified against the public CDN in Chromium. That release pinned only the module.
On authenticated boards, Security details identifies disabled widgets and shows
enabled widgets’ permissions alongside any reported failure.
[Author policy verification](work/archived/DASH-9-widget-policy.md) now gates frame startup and displays the verified statement in Security details.
Built-in GitHub pipelines support [opt-in head commit names](board-configuration.md#head-commit-names-on-github-actions).
[DASH-7](work/archived/DASH-7-pipeline-contributors.md) adds a separately pinned
[names-only slot](board-configuration.md#share-head-commit-names-with-a-widget)
and packaged example. [Both examples passed public CDN verification](logs/remote-panels.md#2026-12-16--public-widget-delivery)
with client 0.37.0. The development server needs the subsequent frame fix.
The [redesigned crew example](work/archived/DASH-14-contributors-showcase.md) has local package verification only.
[DASH-172](work/archived/DASH-172-steady-credits.md) keeps both preview
contributor slots visible across polls with identical ordered credits.
[DASH-173](work/archived/DASH-173-contributor-position.md) lets a build
[share space with its detail](board-configuration.md#place-a-build-detail-beside-status)
and open reported credits from status. RoB approved both options
independently for preview on 2026-12-29. The [compact follow-up](logs/shape-adaptive-panels-log.md#2026-12-29--compact-build-transfers)
lets approved transfers start in smaller panels using both options.
[DASH-176](work/archived/DASH-176-compact-build-checks.md#result) extends
that row to builds with GitHub checks when the first result fits.
[Selected build readings](board-configuration.md#show-a-selected-build-reading)
add a preview choice of names or check counts. Packaged frames were tested
with controlled origins. Allowlist changes require human review.
[Independent build requests](board-configuration.md#show-an-independent-request-inside-a-build)
reuse the request module contract in preview. The build retains its own
status and reading. A separate [contributor transfer](board-configuration.md#approve-contributor-names-for-a-service)
lets one approved module send ordered names to its API in preview.
RoB approved the `contributors-v1` allowlist change for preview on 2026-12-28.
[DASH-169](work/archived/DASH-169-build-widget-head-sha.md) adds preview
[field lists](board-configuration.md#choose-head-commit-fields) for the
displayed GitHub run's SHA, author and co-authors. Both reading-only and
service modules require separate approval for the selected fields.
RoB approved the field selection allowlist change for preview on 2026-12-29.
[Embedded grants](board-configuration.md#approve-an-embedded-widget)
require a board and panel ID, including for existing contributor slots.
Standalone grants are unchanged.
[DASH-166](work/archived/DASH-166-embedded-releases.md) extends the
protected deployment example to one embedded module on a reviewed board.
Manual approval remains the default.
See the [trust decisions](remote-panel-design.md).

[DASH-18](work/archived/DASH-18-widget-requests.md) adds an incubating
[request panel](board-configuration.md#approve-a-widget-request) with separate server
grants and full JSON responses. The checkout showcase uses controlled module and
policy responses and a real fixture HTTPS service. This is local integration evidence.
[DASH-54](work/archived/DASH-54-widget-panel-space.md) keeps request warnings
above the frame and moves the host and resource into **Details**.
[DASH-55](work/archived/DASH-55-compact-widget-headers.md) extends the wide
header to signal widgets and display pages. Long titles and update warnings
can still need taller panels.
[DASH-57](work/archived/DASH-57-widget-status-emphasis.md) highlights failed and stale
exchanges beside the last response age and places startup errors in the vacant body.
[DASH-59](work/archived/DASH-59-widget-viewport-stability.md) keeps the request frame steady
across single-line status changes. Combined warnings can still wrap.
[DASH-131](work/archived/DASH-131-shallow-request-widgets.md) puts request
status beside the frame in short panels with at least 30rem of content width.
[DASH-49](work/archived/DASH-49-widget-motion.md) lets cooperating preview request
modules and pages [follow Pause motion](widget-author.md#follow-pause-motion).
[DASH-39](work/archived/DASH-39-public-widget-requests.md) adds explicit anonymous
upstream grants in preview. RoB approved the allowlist for incubation on 2026-12-21.
[DASH-30](work/archived/DASH-30-widget-test-harness.md) exercises the
[installed test dashboard](../packages/tools/README.md#test-a-request-module-in-chromium)
from the tools tarball. It pins the matching static client and shares the
AWS CLI's local board validation command. A clean npm install of tools 0.43.0
ran the compact, wide and unavailable examples in Chromium.
[DASH-167](work/archived/DASH-167-embedded-widget-testing.md) adds
[showBuildWidget](../packages/tools/README.md#test-a-widget-inside-a-build)
for changing check and contributor readings or a service inside a build.
[DASH-168](work/archived/DASH-168-share-widget-reads.md) adds opt-in
[shared polling](widget-author.md#follow-one-dashboard-schedule) for
preview request modules on a single open board. Late arrivals wait for
the next read. RoB approved the `share_reads` allowlist change for
preview on 2026-12-28.
[DASH-170](work/archived/DASH-170-transfer-subscriptions.md) extends
sharing to explicitly approved build transfers and tracks one-shot and
shared response ages independently. RoB approved the transfer sharing
allowlist change for preview on 2026-12-29.
[DASH-20](work/archived/DASH-20-credential-access-policy.md) adds prerelease
[viewer approval](board-configuration.md#approve-viewers-for-credentialed-access)
for sources and widget requests. RoB approved the prerelease boundary on 2026-12-18.
Graduation still requires owner review of the supported contract. Independent public installation remains open for 1.0.
[DASH-22](work/archived/DASH-22-widget-upgrades.md) adds eager named imports to
incubating request panels. [Controlled Chromium measurements](logs/remote-panels.md#2026-12-18--eager-upgrades)
show conditional reuse across label changes. RoB accepted this preview.
[DASH-23](work/archived/DASH-23-widget-lazy-loading.md) adds [native dynamic imports](widget-author.md#load-a-chart-on-demand)
in incubation. The browser retrieves code directly from publishers.
[DASH-25](work/archived/DASH-25-widget-import-names.md) lets preview request panels
map exact scoped names and package subpaths to pinned files.
[DASH-26](work/archived/DASH-26-widget-module-count.md) admits larger preview packages
within 64 KiB of metadata and 17 distinct script origins including the entry.
[DASH-27](work/archived/DASH-27-widget-module-queries.md) permits fixed public queries on
request entry and dependency URLs in incubation. The manifest pin covers the complete URL.
[DASH-19](work/archived/DASH-19-widget-reading-grants.md) requires [server approval](board-configuration.md#approve-a-widget-reading) for credentialed push readings. The [display upgrade](board-configuration.md#upgrade-displays-that-use-source-credentials) applies in both modes. RoB approved the allowlist for incubation on 2026-12-18.

[DASH-28](work/archived/DASH-28-widget-image-origins.md) adds [opt-in image providers](board-configuration.md#approve-external-images)
to incubating request modules. Reload open boards after grant changes.
RoB approved the image origin allowlist for incubation on 2026-12-18.
[DASH-171](work/archived/DASH-171-build-transfer-images.md) extends
manual image approval to preview build transfers. Each frame uses its
own panel's permission even when modules share service replies. RoB
approved the transfer image allowlist for preview on 2026-12-29.

[DASH-33](work/archived/DASH-33-federated-request-panel.md) adds [publisher pages](board-configuration.md#approve-a-publisher-page)
to preview request panels. A server grant names the page origin and exact
release. The publisher controls navigation, storage, dependencies and onward
sharing. Preview application HTML refuses framing. RoB approved the page
allowlist, publisher trust model, framing policy and packaged evidence for
incubation on 2026-12-18. The administrator and board author opt in.
Individual viewers receive no consent prompt.
Under [DASH-48](work/archived/DASH-48-request-page-without-bearer.md),
an approved page can still load without its named bearer. Dashboard denies
the POST locally and shows the failure outside the frame.
[Board warnings](work/archived/DASH-37-publisher-page-guidance.md) distinguish
a page sharing Dashboard’s origin from a page without confirmed approval.

[DASH-38](work/archived/DASH-38-display-only-pages.md) adds preview
[display-only pages](board-configuration.md#approve-a-display-only-page).
RoB approved the contract and allowlist for incubation on 2026-12-21.
The board selects only a URL. The administrator links the publisher policy
and can pin a separate HTML download. The packaged forecast needs no hashes,
credential or data channel.

[DASH-32](work/archived/DASH-32-widget-publisher-origin.md) recommends pages
first for independently deployed request panels when every deployer on the
dedicated origin can be trusted with the full reply. Choose modules when
the host must enforce executable pins and network restrictions.

[DASH-50](work/archived/DASH-50-widget-release-policy.md) records RoB’s approval of the
[administrator-owned deployment job](widget-production-releases.md) for
preview request modules. [DASH-134](work/archived/DASH-134-page-job-design.md)
extends the same example to request pages under separate administrator
approval for the dedicated origin. RoB approved this preview contract on
2026-12-22. Each release still needs an exact runtime grant.
The [local walkthrough](widget-production-releases.md#try-the-workflow-locally)
launches packaged candidates from a synthetic promotion and a saved release.
[Warm reload checks](work/archived/DASH-53-widget-release-caching.md) cover code
revalidation and independent helper and statement withdrawal in Chromium.

### The roadmap is execution-oriented here

The original pitch's stages remain unchanged. This repository's practical sequence is:

1. Immutable shell and local deployment.
2. GitHub Actions pipeline status.
3. Independent live polling.
4. HTTP value panels.
5. Fixture-backed Azure DevOps pipeline-status validation, with remaining failure evidence tracked above.
6. Radiator polish: layout, staleness emphasis, and TV-distance legibility.

Authentication, shared caching, trends, test counts, and multi-user credentials are
still outside the current MVP.

## Working rule

When implementation forces a meaningful change in product intent, update this document or a focused
decision record. Do not rewrite `original-pitch.md`; preserving the original reasoning is useful
when evaluating which assumptions held and which did not.

## Watch items

- Completion polling compares client `Date.now()` with source-provided run timestamps. Significant
  wall-clock skew could move the burst boundary; revisit if deployed observations show this matters.
- The pure scheduler tests protect timing policy. Add a focused hook lifecycle regression test only
  if a concrete fetch/timer race appears; avoid duplicating policy coverage through broad timer tests.
