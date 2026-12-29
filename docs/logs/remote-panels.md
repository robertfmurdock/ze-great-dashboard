# Remote panel decisions

## 2026-12-14 — Whole-panel isolation spike

Playwright Chromium 156 and Firefox 157, fresh headless contexts with intercepted HTTP
dashboard and HTTPS module test sites, reported opaque origins in scripts-only frames.
Both imported a blob after a matching SHA-256 fetch and rejected the same source plus a
space before import. This works even on the HTTP fixture where Web Crypto is unavailable.
At 1280×720 and 3840×2160 the sample 45vw × 30vh panel measured 576×216 and 1728×648.
A 20vw × 6vh slot measured 256×43 and 768×130. That small height rules out assuming
the whole-panel layout will fit a slot.

Both reported a synthetic Secure SameSite=None cookie in first-party and explicitly
credentialed embedded fetches with credentialed CORS for the opaque origin. Interception
observes browser request headers, not real provider acceptance or normal user tracking
protection. Never promise sign-in or assume ambient credentials are impossible. The
[design](../remote-panel-design.md) separates the credential-free download from author
requests. Public hosting remains pending by operator choice.

## Packaged frame evidence

The browser fixture serves the example file at the board's separate HTTPS origin through
Playwright routing. Omitting a CORS header in an intercepted response still let the module
load. Naming a different allowed origin produced a real browser refusal. The browser
cannot reliably distinguish that refusal from a network error, so the host reports both
possibilities. An empty mount has its own disclosure.

Temporarily removing both sandbox restrictions and accepting a non-opaque handshake let
the storage probe read a count. Widening connect-src let the excluded service respond.
Skipping SRI lost the one-byte failure disclosure. Lying about origin status left the
hostile widget visible without the source warning. Dropping the update message left the
showcase at its first version. Each broke the corresponding browser assertion. A fixture
origin proves browser behavior, not availability or headers at a future public deployment.

Collapsing download, timeout and empty failures into a generic crash, and misreporting a
crash as a timeout, broke each matching disclosure assertion. First-poll transport failure
also needed separate evidence. A missed refresh test starts with a confirmed reading,
whereas the original update-health path discarded failures before the first confirmation.
Aborting that first proxy request reproduced a perpetual loading notice. Widget panels now
report unavailability without inventing a confirmation time.

## 2026-12-14 — Authoring and wall readability

A disposable HTTP value module in a separate directory used only the documented render
context. It showed a changed reading and then an offline error in Chromium through the
development dashboard. The exercise revealed a missing local feedback loop. The guide now
includes a two-file preview with controlled readings. A click and Right Arrow exercised
change, repeat, error and recovery. This was an author simulation by someone familiar with
the code. An independent author's first attempt and public hosting remain unobserved.

The showcase compares delivered readings. A busy widget can skip intermediate polls, so
claiming the previous poll would overstate the evidence. A repeated value clears the
comparison and an error clears the baseline. The illustrated parcel is decorative. The
value and comparison remain text. On a 1280 × 720 display the 4 × 4 panel originally
wrapped the authority notice and reserved source-link space down the entire panel.
Keeping that space beside the host controls and shortening the age gave the module 383 × 101
pixels instead of 343 × 87. The disclosure still names unverified data and opens an
explanation. The laptop, wall and compact browser checks include clipping. Temporarily
forcing a 22em frame pushed the version out of view and failed the compact assertion.
A 390 × 844 phone preview also fit. The [board guide image](../assets/remote-release.png)
is the laptop panel after the simulated 5.8.1 to 5.9.2 change.

The bootstrap is type-checked with the server and delivered as two self-contained functions.
Their emitted JavaScript is the CSP hash input. Capturing an outer helper would break the
frame when a bundler renames or inserts bindings. In addition to the container browser suite,
Chromium mounted the example using local responses from the packaged and minified Lambda
handlers. No AWS deployment was involved. Hashing an extra space caused an inline script
CSP refusal before the disposable module mounted.

### Test miss during layout review

The initial geometry check established that both controls were visible. It missed the
source link covering the top edge of the disclosure button because it measured clipping
and clicked the center. The packaged compact case reproduced 7.28 pixels of overlap when
we compared both clickable rectangles. Reserving the corner across the host evidence
kept the full frame width and separated the targets in all four measured layouts.

## 2026-12-14 — Publishing through the client package

The showcase rides the existing client npm publication. Only the reviewed module and
a public example board go in the sibling `widgets/` directory. The preview and any
operator configuration stay out. The existing CloudFront upload takes only `client/`.
The packaged board gets its URL and schema version at pack time so a tag calculation
cannot leave a guessed version in a copyable example. The reviewed source pin remains
authoritative. A one-byte edit caused packaging to refuse the stale pin.

This shares publication cadence while allowing boards to select widget and client
versions separately. Sharing a CDN also permits connections to other publishers'
paths on that origin. The guides distinguish that convenience from a dedicated origin.

The previous tarball lacked the widget directory. The new extracted example passed
the built validator and rendered two controlled readings in Chromium using the
extracted module at its simulated jsDelivr URL. Both jsDelivr and UNPKG returned the
same bytes as npm for an existing 0.34.2 client script with an opaque-origin request.
That release predates the widget. The first live widget check still needs publication.

## 2026-12-15 — First public release widget

The [published widget procedure](../test-architecture.md#verify-a-published-widget)
used client 0.35.0. Only AGENTS.md differed between the tag and the checkout at
the start of the review. Docker occupied port 3000, so the development server used
3218. The [card result](../work/archived/DASH-6-remote-panel.md#result) records the
public bytes, headers and Chromium observations. The two identical observation times
matter. A comparison can advance on a repeated delivery without a new upstream sample.

## 2026-12-15 — Contributor evidence on the selected run

The [GitHub captures](../../fixtures/github-actions/README.md) are individual runs.
The [adapter](../../packages/server/src/adapters/github-actions.ts#L651) selects from a
list and may skip the newest entry. To check the actual response shape, anonymous GETs
inspected keys and types on public list endpoints. No identities were retained.

- [Workflow runs](https://api.github.com/repos/robertfmurdock/ze-great-dashboard/actions/workflows/main.yml/runs?per_page=5)
  had string actor and triggering actor logins and a head author name in five of five
  rows. These are separate relationships. Nothing here establishes a complete author
  list or permission to display a name.
- [Azure builds](https://dev.azure.com/azure-sdk/public/_apis/build/builds?api-version=7.1&definitions=5525&queryOrder=queueTimeDescending&%24top=1)
  exposed displayName and uniqueName on requestedFor. The
  [saved fixtures](../../fixtures/azure-devops/README.md) deliberately strip identities.
  Neither field establishes a suitable public handle.
- The [GitLab pipeline list](https://gitlab.com/api/v4/projects/gitlab-org%2Fgitlab/pipelines?per_page=1)
  returned one row without a user or author. This matches the limits of our
  [list read](../../packages/server/src/adapters/gitlab-ci.ts#L94).

These are samples, not provider guarantees. Start with GitHub account roles under
explicit consent. Adding a detail call would expand authority and cost for a different
question. Keep it out of [DASH-7](../work/archived/DASH-7-pipeline-contributors.md).

## 2026-12-15 — Slot fit inside PipelinePanel

Fresh headless Playwright Chromium 156 and Firefox 157 on macOS used the development
dashboard on IPv6 loopback with controlled board and panel responses. A failed Build
on main showed duration 72 seconds, age and a source action. After baseline measurement
a disposable script appended a flex row to the evidence container (height 2em, gap
0.5em, “Actor · external” plus a flexible borderless frame). It called the actual
[startWidget](../../packages/client/src/widget-session.ts) and /widget/v1 with a
matching SHA-256 and intercepted HTTPS module with wildcard CORS. The script supplied
a synthetic login directly in JavaScript, bypassing the current Envelope type. Both
browsers acknowledged a text mount in every case. Replacing the row contents manually
with “⚠ Contributor display failed” simulated disclosure at the same height.

| Viewport  | Grid | Panel px | Frame px, Chromium / Firefox | Host observations                                |
| --------- | ---- | -------- | ---------------------------- | ------------------------------------------------ |
| 1280×720  | 6×6  | 616×267  | 300×44 / 300×44              | Metadata moved up 44px                           |
| 3840×2160 | 6×6  | 1896×975 | 300×56 / 300×56              | Metadata moved up 56px                           |
| 1280×720  | 4×4  | 405×173  | 215×35 / 214×35              | Status moved up 12px, 10px to first metadata row |
| 1280×720  | 3×2  | 300×78   | 92×40 / 91×40                | Row began at y=219, panel ended at y=181         |

Rounded bounding boxes put status, metadata and the extra row in order inside the
first three panels. The source action stayed fixed, including after replacement.
The shallow control already placed some metadata outside the box before insertion.
A ready message cannot establish fit. The wall frame also retained its intrinsic
300px width. Explicitly allocate remaining width and skip the frame where evidence
cannot fit. This probe measured outer boxes only. Long handles, dense running panels,
accessible text, live failure recovery and the final showcase still need release tests.

## 2026-12-15 — Commit attribution

Rob clarified “yeah author and coauthor trailers stuff is really what i meant by contributor”.
The earlier actor choice answered who ran the workflow. It missed the requested
authorship evidence. Use the selected run’s head commit as the unit of attribution.

In the same public GitHub workflow list query above, all five head_commit IDs matched
head_sha and all five entries included an author name and message. Piping each message
through `git interpret-trailers --parse` and counting Co-authored-by keys without
regard to case returned 0, 0, 1, 1 and 2 for runs 49548951627, 49548566235,
49452984210, 49414243730 and 49400860087 respectively. Git was an offline reference
for this investigation. No additional GitHub request per commit is needed for those
examples. Missing data must stay visible. This sample cannot establish completeness
for every event or message length.

The Azure and GitLab list samples also returned sourceVersion and sha respectively,
including merge refs. A revision alone cannot supply attribution. Defer additional
reads to separate review. [DASH-7](../work/archived/DASH-7-pipeline-contributors.md#plan)
now tests the distinction between trailer data, prose and unrelated identities.

## 2026-12-15 — Approving the author's declaration

A live policy link can drift while module bytes stay pinned. Rob asked to pin the
policy too and accepted withdrawal by the publisher. [DASH-9](../work/archived/DASH-9-widget-policy.md)
moves shared disclosure out of the contributor card. The dialog should preserve the
verified text for the current mount alongside the link. Rechecking at mount bounds
the promise without adding polling to every running widget. Caches and open frames
limit withdrawal. This is a design decision, with browser and migration proof pending.
The current strict widget schema has no policy field. Requiring it affects both
existing boards and older validators, so the migration needs explicit release planning.

## 2026-12-15 — Head commit disclosure

The rendered diagnostic projection omitted names, but a Chromium probe found them
in persisted fetch events. Those events also keep the received envelope. A hook
test now follows one reading through display, diagnostics and history. Strip names
before the diagnostic sink and send enriched responses with `no-store`.

Older clients also keep raw responses. An already open widget can keep polling a
panel ID after its board definition changes. The panel route therefore requires
both board consent and an explicit `?contributors=names` request. The query selects
a representation and adds no upstream capability. Any authorized board viewer can
request it. This keeps ordinary polls safe across client rollbacks and leaves
[DASH-7](../work/archived/DASH-7-pipeline-contributors.md) free to add separate frame
consent after policy verification.

## 2026-12-15 — Widget permissions survive a failed display

A fixture module sent its config and source error to an approved origin before
throwing. Basing disclosure on mounted frames would have hidden that permission
just when it mattered. Security details uses the loaded board and shares the
frame's connection origin calculation. Access metadata loads separately, so a
failed access explanation cannot erase configured permissions. The dialog makes
no claim about actual forwarding or retention. DASH-7 still needs its own data
description when the slot projection exists.

## 2026-12-16 — Widget incubation

[DASH-12](../work/archived/DASH-12-feature-incubation.md) moves a previously
published contract. Rob reported no widget users and approved a one-time minor
migration to avoid declaring 1.0. No consumer widget board was available locally.
The extracted npm client 0.35.0 `widgets/release.yaml` passed the old validator
and packaged runtime. The new validator refused it at `boards.releases.panels[0].widget`
with the removal and opt-in choices. Changing only the modeline to the candidate
prerelease schema and enabling the switch admitted the same module and digest.
A one-byte addition to the module stopped packaging at the reviewed pin check.

A loose panel admits undeclared keys, so the default branch explicitly rejects
widgets. The editor projection must enforce that refusal too. Ajv adds five
development-only packages to exercise draft 2020-12 against actual boards from
the packed client. Runtime validation retains URL formats and relational checks.
Neither shipping package depends on Ajv.

## 2026-12-16 — Incubation follow-up

The original gate stopped requests correctly, yet a disabled client still offered
“Unverified widget data” and described an ability to read and connect. The security
dialog also gave identical descriptions for a successful render and a crash.
[Dashboard modes](../../packages/shared/src/dashboard-mode.ts) now own widget
availability and editor identity. One client choice pairs the renderer and
disclosure. Failure evidence belongs to the mounted panel, so a reused panel ID
cannot inherit an earlier board’s failure. Retain permissions on failure because
the reporting module can send its receipt before throwing.

A provider with limited replay evidence can still be available in both modes.
The integration milestone measures evidence quality independently of incubation.

## 2026-12-16 — DASH-9 paired widget approval

A new server serving the earlier bootstrap would let a cached older client skip
policy verification. Retiring v1 and changing the handshake makes that mismatch
fail closed. Replace old servers too. Running frames cannot be recalled.

The public HTTP browser fixture exposed a limitation of SubtleCrypto that the
authenticated HTTPS scenario missed. The host now checks a bounded in-memory blob
with browser SRI, preserving the HTTP path without giving the frame policy access.
The 64 KiB limit bounds retained text per mounted panel. The eight-second deadline
is separate from the frame timeout so slow publication cannot consume render time.
The dialog uses the mounted panel object as its key and keeps the verified text
through module failure. A live author page can change independently.

## 2026-12-16 — Fitting the head commit crew

A 405px laptop tile initially left only 120px to the probe. The automatic grid
column followed intrinsic metadata width before a frame existed. Giving that
column the remaining width during measurement allows a fixed two-em row without
using an iframe as a sizing input. The same failed run now fits at 4×4 on laptop
and wall. A clipped or too narrow row falls back before the policy request.

Names remain the entire grant. An email hash would permit correlation and guessing
without improving this example. The shared session waits for the newest acknowledgement
so an older render cannot reappear while the next callback stalls. The opaque frame
checks its own document overflow. A dishonest module can hide content or draw a
false success, so plain attribution and pipeline evidence stay outside the frame.

## 2026-12-16 — Public widget delivery

Tag [0.37.0](https://github.com/robertfmurdock/ze-great-dashboard/tree/0.37.0)
points to ee8b9d1. The npm client archive matched the registry SHA-512.
Both YAML boards, both modules and both statements on jsDelivr matched the
extracted files. All six returned HTTP 200 without redirects, wildcard CORS
and immutable one-year caching. Both modules used application/javascript.
Chromium verified both pairs of SHA-256 pins against the responses.

At 1280×720 the published client with a locally bundled server displayed
TypeScript 7.0.2 and advanced from “Published version” to “Same as last reading”.
The unmodified contributors example showed access denied without GITHUB_TOKEN.
With only token_env removed in a temporary copy, the public actions/checkout
workflow returned complete author-only attribution twice. The accessible badge
matched the panel response. Status, timing, plain detail and source remained
visible. This checks repeat delivery, not a change of author.

The same public artifacts on the tsx server timed out before module download.
Serializing the connection function also serialized a call to a loader-injected
helper for the nested overflow function. Its definition stayed in Node. The
production bundle did not inject the helper. Passing the size check as a separate
function keeps its dependencies explicit. The regression scenario runs the
development route through tsx and serves that response to Chromium. Both
public examples also passed two live polls on the corrected tsx server.

## 2026-12-18 — Privileged widget access

A correctly pinned upgrade can still harvest every reading its predecessor received.
[Independent administrative approval](agent-guidance-principles.md#server-authority-over-widget-data-access--2026-12-18)
therefore applies even when the endpoint, operation and author policy stay unchanged.
Existing pushed readings expose this risk without any new request API. That makes
their protection independently useful and lets either card establish the first grant.

For [#107](https://github.com/robertfmurdock/ze-great-dashboard/issues/107), RoB
chose widget initiation, GraphQL in the first proof, one pinned manifest and full
bounded responses. This extends the original push-only design. Parsing GraphQL
cannot establish the effects of an arbitrary HTTP exchange. Operators review
repeated execution and disclosure, authors interpret responses, and the host can
attest to transport and time. The [initiative](../remote-panels-initiative.md#privileged-widget-access)
tracks the two outcomes and defers comparison tooling until real grants exist.

## 2026-12-18 — Private widget request channel

An empty connect list still let a push widget fetch from its module origin.
The browser experiment for [DASH-18](../work/archived/DASH-18-widget-requests.md)
reached that origin before the change. For request sessions the host fetches
the module after policy verification and sends bytes through the port. The
sandbox verifies the pin on the blob it imports. Its connect-src allows only
blobs. This closes the tested fetch path. Navigation and approved code sharing
data remain separate risks.

The session receives an exchange callback owned by the host. No board can
supply one yet. A reply must be handled while render is still pending because
render can await its first request. Keep readiness separate from replies and
from any future transport disclosure. The browser fixture uses a bundled session
and the packaged preview frame with intercepted exchanges. It establishes no
server authorization or incident health.

## 2026-12-18 — Request grants and disclosure

For [DASH-18](../work/archived/DASH-18-widget-requests.md) the operator copies
one reviewed JSON manifest into a literal board field. Pinning the UTF-8 text
preserves exactly the reviewed document and avoids a server fetch to a
board-selected manifest URL. The final newline counts. The board asserts its
expected endpoint and resource. Only a separate grant can select the bearer and
destination. Echoing the binding in each host request prevents a retained tab
from silently following a replacement. Security details uses the same permission
set and filters against the loaded version.

A credential named by an ordinary source could outlive the grant that was
supposed to protect it. Reserve the widget credential map from adapter lookup
even when grants or incubation are removed. This leaves existing push-reading
approval to DASH-19. The server checks the original argument keys because
record parsing silently dropped an extra `__proto__` key in a direct route probe.

The first keyboard check passed with nearly invisible light-on-white text and
a clipped wall tile. The module now paints its background and the unpositioned
request panel reserves five grid rows on wide screens. Requiring the result,
control and interpretation label to fit together exposed the prior clipping.
The two-minute warning measures time since the last complete response only.
The service may have returned old data or application errors.

Importing the runtime manifest reader through board-config also pulled the
GitLab adapter default into published browser assets. The package check caught
what the browser tests missed. Keep the public manifest parser in its own shared
module. Board fields and cross-field validation remain in board-config.

## 2026-12-18 — Widget request ownership

The DASH-18 review supersedes the earlier operation templates. Naming an
operation cannot establish what the service does. The widget builds the body
and interprets the response. The dashboard controls access to the exact
destination and credential. The service or gateway determines what it permits.
Every viewer can exercise that authority directly. A pin identifies an approved
package but cannot authenticate the origin of a browser POST.

Board and panel identify configured routes within a shared audience. One
deployment grant covers repeated placements. Independent hostnames retain
separate grants. The [audience follow-up](../remote-panels-initiative.md#independent-board-audiences)
records when to revisit placement. Reject obsolete restrictions so upgrades
require a deliberate review of the wider access.

## 2026-12-18 — Eager upgrades

[DASH-22](../work/archived/DASH-22-widget-upgrades.md) uses native static
imports by bare name. An import map in the opaque frame resolves each name
to one verified blob without rewriting source or granting network access.
Only the bootstrap needs the nonce for this map. A second script policy
takes effect before entering author code. Keep the verification helper at
top level because the development loader inserts a reference to an unavailable
name helper when serializing a nested arrow function.

Run `npm run test:browser -- widget-upgrades` from the root. The packaged
Chromium fixture serves the [example build](../../examples/widgets/build-incidents.mjs)
over HTTPS with wildcard CORS, strong filename ETags and
`Cache-Control: public, max-age=3600` even for policy. This deliberately tests
a fresh cache entry. The host requests fresh policy and revalidates package
code on each mount. No intercepted routes, compression or lazy imports.
A new document in the same browser context loaded B after A. A fresh context
loaded B separately. The fixture only publishes absent files.

| Artifact |      Cold A |     Warm B |      Cold B |
| -------- | ----------: | ---------: | ----------: |
| Policy   |   222 / 500 |  222 / 500 |   222 / 500 |
| Entry    |   125 / 402 |  126 / 403 |   126 / 403 |
| Summary  |   140 / 419 |    0 / 289 |   140 / 419 |
| Runtime  | 1848 / 2128 |    0 / 290 | 1848 / 2128 |
| Total    | 2335 / 3449 | 348 / 1482 | 2336 / 3450 |

Cells show body bytes / total HTTP response bytes at the origin socket,
excluding request headers, TLS, dashboard and service traffic. Warm B paid
579 bytes for two 304 responses. The policy and entry returned 200.
Changing only the runtime from B to v2 transferred 1848 runtime bytes and
revalidated the entry and summary. Eviction, intermediaries and other
browsers can change these results. Withdrawal takes effect at the next
mount seeing the removal. It cannot recall running code or revoke a grant.

The original single-file loader returned 200 twice. Forcing `no-store` on
the package lost both expected 304s. Skipping SRI for dependencies lost the
integrity alert for a fresh tampered runtime and a 304 under a mismatched
pin. Both faults were reverted. Ignoring TLS errors globally also caused
repeat downloads. Pinning the temporary test key with Chromium's SPKI flag
restored conditional requests. Docker launches Chromium with that specific
flag because Playwright's general server filters client-supplied launch flags.

## 2026-12-18 — Frame and cache review

The original frame installed its network script restriction just before
import. A direct Chromium probe of the isolated document could load an
external script with the bootstrap nonce before the host sent any bytes.
The probe injected the attempt through Playwright. Ordinary widget code
already ran after the restriction. Moving the network restriction into the
response makes it independent of that ordering.

The two response policies intersect. The second permits inline processing
so the first can check the bootstrap and import map. It admits only blob
URLs for external scripts. A header-only trial let a widget copy the nonce
and execute inline text. Retain the final blob-only policy before the
first author import. The packaged tests distinguish these cases with
“the isolated document refuses external scripts before the host sends code”
and “the import map nonce cannot run inline widget scripts”. The first
returned loaded against the prior response. The second displayed Executed
when the final policy was omitted.

A local Vite 8.4.4 library build (ES format) split an entry and dynamically
imported chart sharing one exported object. Both imported the same relative
`./runtime-….mjs`. The entry also referenced `./chart-….mjs`. In the development
frame under Chromium 156.0.8078.4 the entry failed to render from its blob.
Bare `runtime` and `chart` imports with both files supplied before mount
preserved object identity during render. Removing nonce authorization
blocked the import map under the bootstrap hash policy. Keep the existing
manifest and static import contract. This probe did not test fetching
after mount or measure deferred transfer.

The upgrade suite now uses a separate Chromium service on the same Docker
network, sharing the packaged dashboard. Only this browser trusts the
ephemeral incident key. Native runs scope the launch argument to the same
suite. The extra Docker service starts with Compose even on filtered runs.

## 2026-12-18 — Loading a chart after render

For [DASH-21](../work/archived/DASH-21-widget-loader-experiment.md), keep
DASH-22's eager bare imports. For DASH-23, try a host lookup by exact package
name on first use. Build each module as ES library output, externalize the
shared runtime under the same bare name in both builds and replace the
optional import at author build time with a lookup and blob import. Generate
pins last. No source rewriting follows verification. A one-file bundle
remains the simplest fallback when deferred transfer is unnecessary.

From the repository root with dependencies and Playwright Chromium installed,
run `npm run build:packages` then `node --import tsx experiments/widget-loader/run.mjs`.
Node 26.15.1, Vite 8.4.4 and Chromium 156.0.8078.4 produced the following
results. The [probe](../../experiments/widget-loader/run.mjs) prints import
lines, SHA-256 pins, console messages and origin tuples (path, status, body
bytes). Each case starts cold except the label upgrade. Counts include the
18-byte policy and uncompressed module bodies, excluding the harness,
headers and dashboard. These tiny files measure overhead, not typical savings.

| Build                     | At summary or failure | Total after click | Outcome                                       |
| ------------------------- | --------------------: | ----------------: | --------------------------------------------- |
| relative                  |                   990 |                 — | Widget crashed before summary                 |
| dynamic                   |                   911 |               911 | Chart unavailable                             |
| bare                      |                   972 |               972 | Chart unavailable                             |
| eager                     |                   985 |               985 | Shared runtime, chart evaluated during render |
| lookup                    |                   869 |              1118 | Shared runtime, chart evaluated on click      |
| lookup after label change |                   745 |               745 | New summary, both dependencies revalidated    |
| tamper                    |                   869 |              1142 | Chart unavailable, SRI failure                |
| unknown                   |                   895 |               895 | Chart unavailable, no unlisted request        |

The host fetched policy, summary, runtime and chart once each (200) in
the relative build. Both modules imported `./runtime-djy6RC-S.js` and
the summary referenced `./chart-CEBP7zsD.js`. A blob URL provides no
directory for either. The bootstrap reports only the crash. Inlining
the summary's data to isolate the dynamic edge removed the runtime request.
Clicking then gave “Failed to resolve module specifier './chart-C524cI8t.js'”.
Neither build evaluated the chart.

With bare names the frame checked each blob via SRI and installed its
import map before execution. The runtime evaluated once and the summary
rendered. Both bare cases paid for all four files up front. Moving
`import("chart")` from render to the click gave “Failed to fetch dynamically
imported module: blob:null/…” after bootstrap cleanup revoked the URLs.
Keeping URLs alive alone would save no transfer.

In lookup, only policy, summary and runtime arrived before the click.
The [fixture host](../../experiments/widget-loader/host.jsx) uses the real
request frame's exchange callback solely for this experiment. It matches
one declared name, fetches with SRI and returns the verified ArrayBuffer.
The summary imports those bytes unchanged from a fresh blob. The chart's
bare runtime import reuses the evaluated module even after revocation.
The same 249-byte chart as eager now costs a separate round trip. The
larger summary adds 133 bytes overall. Changing Today to Latest transferred
727 summary bytes plus policy. Runtime returned 304 at mount and chart
returned 304 on click. Reuse depends on browser cache availability.

Appending a marker after pinning produced a 273-byte response blocked
before either chart marker ran. Passing the asset origin's unlisted URL
instead of the name failed before fetch. Both kept the summary visible.

This isolates resolution using two HTTP loopback origins and a trusted
fixture inventory. It skips server admission, TLS, grant checks and the
credentialed proxy. Do not multiplex asset selection with API bodies in
production. DASH-23 still needs a separate bounded operation under the
approved package, packaged HTTPS evidence and disclosure review. Only
a lazy leaf importing an already evaluated dependency was demonstrated.
Arbitrary relative graphs, fresh nested lazy dependencies and other
browsers remain unproven. Ask the owner to review publisher visibility
of selection and timing and withdrawal between mount and click before
adoption. Keep fresh policy checks and conditional code requests.

## 2026-12-18 — Native imports by URL

Rob asked whether authors could simply list the targets they already
publish. Yes for the relative ES module graph tested here. The earlier
[DASH-21 comparison](#2026-12-18--loading-a-chart-after-render) established
a limitation of blob entry URLs. It did not establish a need for authors
to name imports, transform their bundles or adopt a dashboard plugin.

A temporary browser probe built the same summary with Vite 8.4.4 in ES
library mode (Today, eager false, optional null). It used each emitted
filename under a common base URL and SHA-256 of the emitted code, plus
the entry URL. No dependency edges were supplied. Chromium 156.0.8078.4
loaded the entry by URL from a test document sandboxed with allow-scripts
on both the iframe and response. The document allowed scripts at the
individual file paths and supplied [import map integrity](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap)
for each URL. This intentionally varied the production blob-only script
policy on loopback with synthetic data.

- Direct publisher URLs loaded summary and runtime first. Open chart
  fetched the chart once and plotted against the same array. Changing
  the chart body at its pinned URL failed integrity. An unlisted sibling
  path was blocked before contact.
- Importing the chart path with an extra query reached the publisher
  and executed a different response with an added console marker. A 302
  from the listed chart to an unlisted sibling reached that sibling
  before integrity rejected its response. [CSP source matching](https://www.w3.org/TR/CSP3/#match-url-to-source-expression)
  ignores queries and skips path matching on redirect.
  Integrity metadata for one URL cannot close those gaps.
- An active dashboard service worker substituted a deliberately wrong
  entry for an unsandboxed control, producing an integrity error and no
  publisher request. With the opaque sandbox restored the browser fetched
  directly from the publisher. Do not rely on that interception here.
- Serving the files under a dashboard-owned package directory preserved
  relative imports. The test server matched the entire incoming request
  target against a fixed table, fetched only the corresponding publisher
  URL with redirects disabled, checked the digest and returned those bytes.
  The same plot worked on click. The query reached only the dashboard.
  The redirect target received no request. Tamper and redirect both left
  the summary showing Chart unavailable.

For [DASH-23](../work/archived/DASH-23-widget-lazy-loading.md), consider a
package directory if unchanged output is important. A relay gives the
server new outbound work and network reach. The fixture proves neither
server authorization nor safe deployment. Review who approves server
fetches, limits, cache reuse and what query data can enter dashboard logs
before choosing it. The browser-only host lookup remains an alternative.
The experiment covered relative imports within one directory and skipped
production admission, authentication and TLS. No production policy changed.

## 2026-12-18 — Browser enforcement and package approval

Rob asked how much the browser can enforce. Keep the author input to an
entry URL and the generated URLs and digests alongside the existing policy.
For ordinary relative imports, prefer a dashboard package directory for
[DASH-23](../work/archived/DASH-23-widget-lazy-loading.md) if server retrieval
is acceptable. Let the browser resolve the graph, load on demand, reuse
module instances and check integrity. Keep exact artifact selection and
redirect refusal at the boundary that contacts the publisher.

Run `node experiments/widget-loader/native.mjs` from the repository root
with dependencies and Playwright Chromium and Firefox installed. The
[probe](../../experiments/widget-loader/native.mjs#L109) records publisher
requests after the entry and runtime, plus execution markers. Its assertions
capture observed behavior, including the unsafe outcomes. Reassess them if
browser behavior changes. Node 26.15.1, Vite 8.4.4, Chromium 156.0.8078.4
and Firefox 157.0 produced the same results across 42 runs.

All frames use sandbox allow-scripts, a file path CSP and import map
integrity. After bootstrap, a second policy restricts scripts to the
listed paths (paths and relay) or approved hashes (hashes). All cases
except baseline add [Integrity-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Integrity-Policy)
with `blocked-destinations=(script)`. The [frame](../../experiments/widget-loader/native.mjs#L60)
uses the same query variant and changed chart bytes in each query case.

| Case                                         | Direct paths                     | Direct paths plus hashes         | Relay                  |
| -------------------------------------------- | -------------------------------- | -------------------------------- | ---------------------- |
| open                                         | Shared plot                      | Shared plot                      | Shared plot            |
| tamper                                       | Rejected                         | Rejected                         | Rejected               |
| baseline, unpinned import without header     | Changed code ran                 | No contact                       | No contact             |
| query, unpinned import with header           | No contact                       | No contact                       | No contact             |
| self, script supplies changed file's digest  | Changed code ran                 | No contact                       | No contact             |
| reuse, script supplies approved chart digest | Query sent, bytes rejected       | Query sent, bytes rejected       | No contact             |
| redirect, chart returns 302                  | Target contacted, bytes rejected | Target contacted, bytes rejected | Target never contacted |

Contact here means a request reaching the publisher. The successful cases
downloaded the chart once on click. Tamper and redirect showed Chart
unavailable. Requiring metadata closed the ordinary unpinned import gap.
A script element can supply its own metadata. Even checking the approved
hashes separately still allowed a query to leave the browser before the
response failed verification. That query could carry private data.

The [relay](../../experiments/widget-loader/native.mjs#L41) looks up the
entire request target in a fixed inventory and rejects redirects. It also
checks bytes before returning them, so its tamper case includes server
verification. These loopback frames deliberately vary production CSP.
They establish feasibility for this graph, without exercising deployment
grants, TLS, cache behavior, arbitrary URL layouts or other browsers.
A production relay would change server network authority and needs human
review. If that cost is unacceptable, retain the earlier browser host
lookup option and its author build trade-off. No production change here.

## 2026-12-18 — Eager upgrade acceptance

RoB accepted [DASH-22](../work/archived/DASH-22-widget-upgrades.md) in
incubation, including the controlled measurements, conditional reuse,
fresh policy checks, withdrawal at the next mount that sees removal,
package approval, disclosure and current limits. Named imports remain a
preview mechanism. This decision leaves the prerelease switch in place.

Follow [DASH-21's two-browser comparison](#2026-12-18--browser-enforcement-and-package-approval)
for [DASH-23](../work/archived/DASH-23-widget-lazy-loading.md). Prefer ordinary
build output so the browser can resolve imports, load on demand, check
integrity and share module instances. Evaluate a dashboard package directory
first because integrity checks alone can reject execution after an unapproved
request has already reached a publisher. Server retrieval still needs review
of outbound authority, resource costs, cache behavior and query logging.

## 2026-12-18 — Viewer approval across releases

[DASH-20](../work/archived/DASH-20-credential-access-policy.md) started with a packaged
Lambda and controlled discovery, signing keys and upstream responses. Editing only
the subject list changed the same viewer's panel GET and direct widget POST from
403 to 200. Removing auth changed anonymous requests from 401 to 200. Both calls
carried synthetic upstream credentials.

RoB approved a versioned pin and suggested fitting it into the existing update
cycle. Inspection is an explicit validation option because ordinary CI logs should
omit subject and claim lists. AWS parameters preserve the administrator's decision.
Packaging checks it for early feedback and startup checks the loaded board again.
Deriving approval during packaging would let a board editor authorize the change.

Following the actual adapter reads exposed a gap in using the AWS credential list
alone. Azure DevOps also reads local delegated files. Include those paths in
approval without changing how AWS resolves maps. The process serving multiple
hostnames now inherits common settings lazily so it can check each host's own
approval before accessing its bearer map.

RoB completed the human allowlist review of `846129f` and `502e90f` on
2026-12-18. Approval covers the prerelease credential check. Deployment
administrators still review their own viewer policies. Ordinary validation
now reports the fingerprint in either mode to support migration.

## 2026-12-18 — Deferred directory traffic

For [DASH-23](../work/archived/DASH-23-widget-lazy-loading.md), run
`node experiments/widget-loader/directory.mjs` with Playwright Chromium and
Firefox installed. The [probe](../../experiments/widget-loader/directory.mjs)
uses the same Vite output for both cold cases. The eager frame imports the
chart before render. Counts are uncompressed JavaScript response bodies
from the loopback publisher, excluding headers, HTML and policy. Chromium
156.0.8078.4 and Firefox 157.0 agreed.

| Mount                         | Ready bytes | Cumulative after open | Publisher responses in request order |
| ----------------------------- | ----------: | --------------------: | ------------------------------------ |
| Cold eager                    |       1,081 |                 1,081 | 200, 200, 200                        |
| Cold deferred                 |         826 |                 1,081 | 200, 200, 200                        |
| Deferred label edit           |         710 |                   710 | 200, 304, 304                        |
| Chart withdrawn on next mount |           0 |                     0 | 304, 304, 404                        |

The 255 bytes are a tiny fixture, not an estimate for a chart library.
Each deferred mount requested only entry and runtime at readiness. Adding
an integrity-pinned modulepreload before render in Chromium failed the
directory request comparison with an extra chart even though the evaluation
check passed. Opening exercised the chart's runtime reference comparison.
Closing and reopening reused the widget's loaded module with one evaluation.
Withdrawal left the latest summary visible with Chart unavailable on open.
The already mounted chart has no revocation check.

Conditional reuse still tells the publisher which file was selected and when.
Even with a browser cookie installed, publisher requests omitted cookies,
authorization and referrer. Every request cost a server fetch. This controlled
publisher uses digest ETags. The directory constructs its own conditional
header only on an exact match. A publisher with unrelated validators can
return full bodies on every mount. Measure that cost before choosing a
general cache strategy. A 304 supplies no bytes for server verification,
so cache hits still depend on browser integrity enforcement.

The experiment substitutes one in-memory build for an approved inventory.
It does not address concurrent packages, TLS, production limits, access
logs or deployment authorization. Keep the [enforcement comparison](#2026-12-18--browser-enforcement-and-package-approval)
for query, corruption and redirect evidence. Neither fixture grants the
dashboard permission to retrieve board-selected URLs.

RoB explicitly rejected proxying widget code. The directory above is
experimental evidence only. Use the browser lookup fallback. The publisher
sees the viewer's network address and optional file timing directly.

## 2026-12-18 — Browser-only chart delivery

RoB approved the browser-only warning on [DASH-23](../work/archived/DASH-23-widget-lazy-loading.md#browser-delivery)
for incubation. The publisher serves files directly. A widget selects a
name over its private channel. The parent has one download per listed
optional file per mount and never accepts a widget-provided URL. A static
import of an eager name in the chart resolves through the existing map.
This costs authors a build convention and avoids new server authority.

Run `npm run test:browser -- widget-upgrades` for packaged Chromium with
the controlled HTTPS publisher. The same History files transferred 3,045
body bytes eagerly and 2,457 at deferred readiness, including 234 policy
bytes. Expansion added 588 chart bytes. Removing the eager download filter
failed “summary transfers no chart” with an extra chart request. The label
upgrade revalidated runtime and chart with 304. A changed chart pin rejected
the cached bytes. These are example file sizes, excluding headers, API calls
and dashboard assets.

In the 640 × 420 packaged view the last row initially clipped and the
summary left a white strip. Sizing against frame height as well as width
and coloring the document background kept all three rows visible. Reviewed
summary, open chart and unavailable detail again at that size.

## 2026-12-18 — Native request modules

RoB approved trusting each listed code publisher with widget data,
reviewing package size before approval and relying on publisher cache
headers. This supersedes the earlier exact request target, redirect,
per-file byte limit and forced revalidation requirements for request
widget code. API grants, bearer handling, author statement verification
and push widgets retain their boundaries. No dashboard file server.

The browser can now resolve the original graph. Two independent decisions
matter. Only declared publisher origins may receive script requests. Only
approved bytes may execute. An integrity map supplies the expected digest
for each URL. A hash-only script policy rejects imports without metadata.
Removing it let an undeclared chart render. Removing the origin policy
allowed a request to reach a second HTTPS listener after a redirect.
An intercepted target had missed that fault. The same-origin control
allows contact and rejects the substituted module.

In a direct browser probe the module bootstrap worked in Chromium 156
but Firefox 157 rejected the entry without contacting the publisher.
Installing the map from a classic script before the first import worked
in both. Exercised the development frame with both engines using controlled
responses for valid, changed and undeclared modules. Both reused a fresh
hour-long cached file in the preliminary probe after publisher withdrawal.
With `no-cache`, a new load saw the 404. A valid 1,048,577-byte module ran
in both. Safari remains unverified.

Packaged Chromium used a controlled HTTPS publisher. Run
`npm run test:browser -- widget-upgrades widget-requests`.
The native History example transferred 2,447 body bytes at summary readiness
including 234 policy bytes. Opening added 593 chart bytes for 3,040 total.
The static control prepends an import to the entry, so its total includes
those extra source bytes. File sizes exclude HTTP headers, dashboard assets
and the API response. See [DASH-23](../work/archived/DASH-23-widget-lazy-loading.md#closeout-review).

### 2026-12-18 — Bound reading delivery (DASH-19)

A board-only decision goes stale when an open page polls a reused panel
address after restart. The server now matches administrator JSON against
the configured source and disclosure at startup. The board and each permitted
response carry the same public digest. This is a consistency check, never a
bearer or proof of caller identity. A denied widget loses its frame while
host polling continues. The viewer can still inspect the original response.
The browser ties delivery to the panel object and accepted envelope, since
both old and new board definitions can use the same ID. No revocation
protocol can recover readings previously disclosed to approved code.

### 2026-12-18 — Reading grants across rollback

Review of a40bd43 exposed two boundaries. The browser's history key includes
a source alias that can be reused. An approved running envelope acquired a
prior 90-second estimate during reconciliation. Retain the source envelope
for whole widgets and keep local estimates in the built-in presentation.

A tab can survive changing the server's incubation flag. In supported mode
the old server path returned 200 to both an obsolete client and an opaque
frame. A pre-grant dashboard's version header does not identify which mode
it loaded. Refuse obsolete credentialed polls in either mode and advertise
the protocol on both current clients. This changes older client compatibility
and requires a minor release before 1.0. No board schema migration applies.
The packaged check switches a live tab's next poll to a second cold-started
host without the grant, preserving the actual browser and server headers.

## 2026-12-18 — Reading grant approval

RoB approved [DASH-19](../work/archived/DASH-19-widget-reading-grants.md)
through `3657bb6` for incubation. The decision includes the client upgrade in
both modes because disabling preview cannot retire code in an open tab.
Individual grants remain with the server administrator.

## 2026-12-18 — Image grants and running frames

DASH-28 uses an independent copy of the manifest pin for image approval.
Changing the ordinary request grant alone must not approve new recipients.
The server derives destinations from the pinned declaration. The host checks
the image-enabled frame’s URL before sending the module or opening exchanges.
A restarted server can refuse future requests but cannot rewrite a document’s
CSP. Security details therefore separates the running frame from new grants.

## 2026-12-18 — Exact module queries

[DASH-27](../work/archived/DASH-27-widget-module-queries.md) reproduced rejection
in both modes. The publisher chooses what a query means. The dashboard can
verify the full manifest and code bytes without interpreting parameters.
The existing import map already used complete URLs. Removing the extra
query prohibition during review broke exactly the endpoint, policy and
push-module controls after rebuilding the shared package. Server tests
consume the build, so rerunning Vitest alone missed the first two faults.

## 2026-12-18 — Larger module graphs

[DASH-26](../work/archived/DASH-26-widget-module-count.md) removed the 15-dependency
cap. The old reader rejected 16 on one HTTPS origin (2,006 bytes). The same
frame rendered even the largest graph below. No observed cutoff justified
another fixed file budget. The frame's 17-origin ceiling does matter because
an admitted package could otherwise fail at mount.

A temporary harness used the [Vite fixture](../../experiments/widget-loader/fixture.mjs)
with tiny static relative imports added to the emitted entry, one lazy chart,
and pins computed on final bytes. It called the reader separately and drove
the actual isolated frame via MessageChannel from an HTTP loopback parent.
Headless Chromium 156.0.8078.4, one self-signed HTTPS loopback publisher
(test certificate errors ignored), uncompressed JS, strong ETags and
no-cache. Each row starts in a fresh context, then navigates in that context
with a new entry URL, label and pin. Dependency URLs and pins compared equal.
One observation per load after the change, milliseconds from navigation to
frame ready. Byte counts exclude headers, frame, policy text and dashboard
assets. The frame CSP header value stayed at 272 bytes. Hash CSP is the
additional in-document policy.

| Dependencies | Manifest B | Hash CSP B | Cold / warm ms | Summary requests / body B | Expanded total requests / body B |
| ------------ | ---------- | ---------- | -------------- | ------------------------- | -------------------------------- |
| 2            | 518        | 172        | 93 / 10        | 2 / 825                   | 3 / 1080                         |
| 16           | 2006       | 928        | 31 / 17        | 16 / 1295                 | 17 / 1550                        |
| 25           | 2969       | 1414       | 32 / 17        | 25 / 1610                 | 26 / 1865                        |
| 45           | 5109       | 2494       | 50 / 18        | 45 / 2310                 | 46 / 2565                        |
| 603          | 65316      | 32626      | 145 / 113      | 603 / 22842               | 604 / 23097                      |

Every chart waited for the click. Requests and body bytes matched on both
loads. Every warm request transferred a body in this setup. The packaged
revalidation scenario demonstrates a possible saving under other conditions.
Neither loopback latency nor tiny modules predict display performance.

## 2026-12-18 — Entry-only updates

[DASH-29](../work/archived/DASH-29-widget-cache-reuse.md) reproduced both
[DASH-26](#2026-12-18--larger-module-graphs) and the packaged saving by
changing how headless Chromium 156.0.8078.4 accepted a self-signed
publisher certificate. The [fixture comment](../../scripts/incident-fixture.mjs)
predicted the difference. Each pair used a fresh native Playwright context
with default caching, then two same-tab navigations with an expansion each.
The production sandbox and module integrity checks stayed in place.

| Fixture and phase       | First load | Update with fixture key exception | Update ignoring HTTPS errors |
| ----------------------- | ---------: | --------------------------------: | ---------------------------: |
| Loopback entry          |  200 / 708 |                         200 / 708 |                    200 / 708 |
| Loopback runtime        |  200 / 117 |                           304 / 0 |                    200 / 117 |
| Loopback chart on click |  200 / 255 |                           304 / 0 |                    200 / 255 |
| Packaged policy         |  200 / 234 |                         200 / 234 |                    200 / 234 |
| Packaged entry          | 200 / 2122 |                        200 / 2121 |                   200 / 2121 |
| Packaged runtime        |   200 / 91 |                           304 / 0 |                     200 / 91 |
| Packaged chart on click |  200 / 593 |                           304 / 0 |                    200 / 593 |

Cells give publisher status / uncompressed body bytes, excluding headers.
Both publishers sent no-cache and quoted ETags (loopback SHA-256 pins,
packaged filenames including runtime.js and chart.js). Only the 304 rows
received If-None-Match, equal to the corresponding ETag. Playwright response
events showed 200 even on those validations. Every file reached the publisher,
so no purely local hit was observed. The packaged policy was fetched
unconditionally each time. Keep the author guide's no-store recommendation.

- Loopback used the [two-import build](../../experiments/widget-loader/fixture.mjs)
  from the earlier experiment with Cold.js then Warm.js. HTTP parent
  127.0.0.1:53949, HTTPS publisher 127.0.0.1:53948. The temporary parent
  handed the manifest directly to the frame, skipping policy retrieval.
  Ignored errors, key exception, ignored errors, key exception gave the
  same results per setting. Both labels and plotted bars rendered.
- Packaged used HTTP preview.dashboard.test and HTTPS host.docker.internal
  (ports 53884/53881 with fixture key, 53977/53974 ignoring errors).
  History and Latest from [buildHistory](../../examples/widgets/build-incidents.mjs)
  showed two incidents and the chart list. Both builds in each comparison
  shared exact dependency URLs, contents and pins.

Reproduce from the repository root with native Playwright Chromium and Docker.

```sh
PLAYWRIGHT_DOCKER=0 npm run test:browser -- e2e/widget-upgrades.spec.ts -g 'label upgrade|changed pin|^.* chart leaves'
```

For the negative control in a disposable checkout, remove the fixture
SPKI argument in [test.use](../../e2e/widget-upgrades.spec.ts) and set
`ignoreHTTPSErrors: true` there. Run just the label upgrade twice. Both
runs failed the expected chart and runtime 304 assertions with 200s.
Restore the key exception and rerun the command. To inspect validators,
include `etag` and `req.headers['if-none-match']` in the
[publisher transfer log](../../scripts/widget-upgrades.mjs), print all
`transfers()` after expansion and compare with page response events.

The switch sufficed within each setup, so we stopped before varying sites,
schemes or navigation. This isolates a test setting. It says nothing about
retention on a specific wall display, other engines or ordinary public TLS.

## DASH-32 — Publisher pages

On 2026-12-18 [DASH-32](../work/archived/DASH-32-widget-publisher-origin.md)
shifted from a delivery workaround to a question of application ownership.
The [production frame](../../packages/server/src/widget-frame.ts) needs
the approved entry and imports. A publisher page rendered the same summary
and lazy chart without giving its module list to the parent. This moves
responsibility for release integrity and outbound traffic to the publisher.
The evidence supports exploring independent apps. It leaves data access open.

### Reproduce

From the root with dependencies installed, Node 26, OpenSSL and Playwright
Chromium available, build the shared workspace first if needed.

```sh
npm run build:packages
node experiments/widget-loader/publisher-origin.mjs
node experiments/widget-loader/publisher-origin.mjs --partitioned
```

The [experiment](../../experiments/widget-loader/publisher-origin.mjs)
uses headless Chromium 156.0.8078.4 in this run. It maps test names to
loopback HTTPS on one ephemeral port and makes an exception for only the
temporary certificate key, following [DASH-29](#2026-12-18--entry-only-updates).
No normally trusted deployment, other browser or real viewer was tested.
The partitioned run explicitly requests SplitCacheByNetworkIsolationKey.
The default here describes this harness only.

Each fresh context first visits page.demo.test/app, then board.demo.test,
board.one.test twice, board.two.test and board.one.test again. Each working
view opens the chart and displays the expected bars. Compare CDN logs
(path, Origin, status, body bytes, If-None-Match) with browser resource
timing (transfer and decoded bytes). Files use quoted SHA-256 ETags.
No policy fetch, production parent or HTML cost is included.

### Delivery

With CORS limited to page.demo.test the current frame and a publisher
page with only allow-scripts failed at the entry. The partitioned run
recorded Origin null on both. Retaining the dedicated origin succeeded.
Allowing * on public static assets also fixed the current frame without
changing dashboard permissions. This remedy requires publisher control
of those responses and suitability for public distribution.

With public CORS and one-year immutable caching, each full transfer from
cdn.demo.test was 709 entry + 117 runtime + 255 chart bytes uncompressed.
The initial app visit transferred all three. Subsequent body bytes were

| Chromium mode and frame       | Same-site board | First one.test | Repeat | two.test | Back to one.test |
| ----------------------------- | --------------: | -------------: | -----: | -------: | ---------------: |
| Default, either working frame |               0 |              0 |      0 |        0 |                0 |
| Partitioned, current sandbox  |            1081 |           1081 |   1081 |     1081 |             1081 |
| Partitioned, retained origin  |               0 |           1081 |      0 |     1081 |                0 |

Zeros had no CDN requests and three zero-transfer entries with the expected
decoded sizes. The origin-specific page repeated the same pattern. With
no-cache instead, its warm hits became three matching conditional requests
and three 304s. No display latency or production byte saving follows from
these fixture sizes.

### Who received the synthetic reading?

The separate channel probe checks the exact sender origin and window,
transfers a port to that origin and deliberately permits a new handshake.
It tests the limit of that rule, with no dashboard credentials.

- Original and changed documents at the same URL had distinct observed
  HTML hashes. Both received the reading and triggered a successful call.
  The experiment observes responses after loading. A prior hash check on
  a different response cannot bind the browser's later navigation.
- A same-origin redirect and a replacement after navigation also succeeded.
  The latter got a fresh port. This does not demonstrate old port survival.
- A sibling was rejected in every case. A wrong origin and a redirect away
  produced zero calls. Removing the synthetic grant denied the next request
  on the replacement's open channel.
- The separate other.test origin recorded the reading and successful
  replies in URLs. Withdrawal could not erase that disclosure. The fixture
  models neither publisher CSP enforcement nor real server authorization.

### DASH-32 entrypoint verification

RoB proposed hashing just the immutable application page to catch accidental
drift at a trusted publisher. This preserves publisher ownership of the build.
A release change costs one URL and digest update regardless of chunk count.
For a mutable release channel that approval cost would defeat unattended
updates. Choose deliberately between those two deployment contracts.

Run the [entrypoint experiment](../../experiments/widget-loader/entrypoint.mjs)
with the same setup as [the publisher comparison](#dash-32--publisher-pages).

```sh
node experiments/widget-loader/publisher-origin.mjs --entrypoint
node experiments/widget-loader/publisher-origin.mjs --entrypoint --partitioned
```

The parent first consumes a CORS fetch with SHA-256 integrity, omitted
credentials and redirects rejected. Only success creates a sandboxed
publisher-origin iframe at the same URL. Each fresh context visits the board
twice. The browser checks the visible release against the message from the
expected window and origin. The log pairs publisher requests (mode, Origin,
status, body bytes) with browser observations (initiator, transfer size,
decoded size). The fetch sent the board origin, navigation omitted it.
The fixture uses self-contained HTML, no cookies, no proxy and no real data.

Across 14 cases on each of board.one.test and board.demo.test, Chromium
156.0.8078.4 gave the same results for both sites. Each cell lists publisher
responses on first visit / repeat. A dash means no request reached the
publisher. Every 200 in this table returned 82 HTML bytes, every 304 matched
the quoted SHA-256 ETag and returned no body.

| HTML caching                        | Default harness       | Explicit partitioning |
| ----------------------------------- | --------------------- | --------------------- |
| public, max-age=31536000, immutable | 200 / —               | 200 + 200 / —         |
| Same plus Vary Origin               | 200 + 304 / 304 + 304 | 200 + 200 / —         |
| no-cache                            | 200 + 304 / 304 + 304 | 200 + 200 / 304 + 304 |
| no-store                            | 200 + 200 / 200 + 200 | 200 + 200 / 200 + 200 |

On immutable repeats both browser entries showed zero transfer and 82
decoded bytes. Budget for two cold HTML bodies. This says nothing about
duplicate application asset downloads. Only navigation executes the HTML.

- **changed-before, no-cors, redirect** all stopped before creating a frame.
  The redirect target would return approved HTML but was never requested.
  Temporarily removing fetch integrity made changed-before display changed
  instead of blocked. Restoring integrity restored the refusal.
- **warm-drift, recheck** overwrote the same URL while retaining the old
  pin. Default fetching reused approved cached bytes. Forcing validation
  with fetch cache no-cache detected the new body and blocked mounting.
- **same-url, same-url-recheck** updated the pin too. The cached old response
  failed the new digest. Forcing validation let the new 80-byte HTML pass,
  yet the partitioned iframe reused the old 82-byte page and showed the old
  release. Default Chromium showed the new one. **versioned** changed
  /v1/index.html to /v2/index.html with the pin and showed the new release
  in both runs. Revalidation alone cannot make an overwritten URL reliable.
- **split, split-vary** returned approved bytes to fetch and different
  bytes to navigation, both marked immutable. With partitioning the changed
  page ran. With default settings it ran when the publisher varied by
  Sec-Fetch-Mode. Both headers and a successful digest check can coexist
  with execution of different HTML. Require a consistent static object for
  both requests. Neither headers nor the host can establish that promise.

These results use the loopback key exception above. They do not establish
cache behavior on other browsers or a normally trusted deployment.

### DASH-32 session and grant rehearsal

Before scoping implementation we tried two independent HTML releases against
one host. Request integration looks feasible without changing how a server
matches credentials. The publisher must be trusted with the full reply and
its onward disclosure. A release approval remains a separate choice.

#### Reproduction outline

This was a temporary experiment on loopback HTTPS with the same Chromium
and key exception as [the page comparison](#dash-32--publisher-pages).
The disposable Vite build adapted [startWidget](../../packages/client/src/widget-session.ts)
in memory. After the unchanged policy check, replace the module frame URL
construction with the [entrypoint fetch](../../experiments/widget-loader/entrypoint.mjs)
and direct navigation. Attach the load and message listeners just before
navigation. Accept a page-specific greeting with a transferred port from
the expected window and exact publisher origin. Keep the existing session
timer, push, reply and close paths. Use allow-scripts and allow-same-origin
on the cross-origin iframe and suppress the referrer. Allow blob: in the
fixture parent's connect-src for the existing policy integrity check.
Without it the host reported policyIntegrity before mounting.

Use a synthetic parent on board.one.test and two static pages on page.demo.test.
The first page uses inline code. The second imports its label from an extra
module absent from the host manifest. Each transfers a MessageChannel port,
displays the initial signal, acknowledges with ready, displays the pushed
update and acknowledges again. A button sends a numbered request with a
string body. The host supplies the public binding and viewer authorization.
Forward the browser POST and its headers to the real
[createApp route](../../packages/server/src/app.ts) via app.request.
Recreate the app between deployments while leaving the browser tabs open.

Use the authenticated ops/feed fixture shape from the
[request tests](../../packages/server/test/widget-request.test.ts), a synthetic
viewer verifier and a recording upstream fetcher. For this comparison only,
put the HTML URL and digest in the existing widget fields together with the
pinned policy and full-json disclosure. Hash the serialized manifest for the
grant. Run deriveValidatedAllowlist before mounting each configuration.
This reused a permissive URL field for the experiment. Production needs an
explicit page discriminator inside the hashed manifest so a module approval
cannot be reinterpreted as authority to run a publisher page.

#### Grant outcomes

| Scenario                                                                               | Observed result                                                                |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| v1 with v1 approval, then v2 with v2 approval                                          | Each displayed both signals and the upstream reply. One server bearer per call |
| v2 with v1 approval, then old v1 tab under v2 approval                                 | Both 403, no upstream calls                                                    |
| Change URL path, HTML digest, publisher or policy digest separately under old approval | Each 403, no upstream calls                                                    |
| Change endpoint or resource in the request                                             | Each 403, no upstream calls                                                    |
| Omit viewer authorization                                                              | 401, no upstream call                                                          |
| Authorized viewer directly submits a different body with the approved binding          | 200, body reached the upstream unchanged                                       |
| Remove the grant and click again in the open v2 tab                                    | 403, no upstream call                                                          |
| Navigate that tab's frame after startup                                                | Session reported navigation                                                    |

The synthetic pushes exercised transport only. They confer no authority
to send readings to a request panel. The prototype skipped React, production
authentication, the packaged parent and real upstream permissions. A page
can still receive an initial mount before its first call fails. Never put
sensitive data in that mount on the strength of the request grant alone.

#### Framing and network ownership

With parent img-src none and connect-src excluding other.test, an unrestricted
publisher frame still reached other.test by image and fetch. Adding img-src
none and connect-src none to the publisher response stopped both requests.
The port exchange still worked. In both runs publisher local storage worked,
parent DOM access failed and a popup did not open. Publisher network policy
can change independently of the HTML digest, including in response headers.

Keep permission to frame a document separate from permission to exchange
messages. After a successful HTML check, redirect only navigation to a third
origin or the dashboard. A publisher-only parent frame-src blocked both
destinations before they received requests. The host timed out. Allowing
self as well, as a mixed board might for the existing bootstrap, let a
dashboard landing page render in the frame. Giving that synthetic landing
page frame-ancestors 'none' prevented rendering. This was a benign static
page and did not attempt a handshake. It demonstrates a destination policy
difference, not a demonstrated disclosure. Check existing dashboard
embedding needs before applying any blanket framing change. Preserve the
existing bootstrap's ability to be framed by the dashboard.

### DASH-33 — Framing and approval

The packaged dashboard accepted a publisher navigation redirect to
`/boards/preview` inside an allow-scripts, allow-same-origin frame beside
a working module. Chromium committed the dashboard URL in that frame.
Checking messages alone would leave the document loaded. Restrict the
destination with `frame-ancestors 'none'` on prerelease application HTML,
including the root and other boards. A page on one board can target any
other, including after grant withdrawal. No supported dashboard embedding
use surfaced in the guides or tests. OIDC restoration uses the same tab.
The module bootstrap retains its own sandbox and self framing policy.
Operators should close old pages before disabling preview or rolling back.

Keep the administrator's exact origin on each release grant. Derive both
mount approval and POST authority from the same matched permission. An
origin alone cannot approve a release. The client separately knows its
actual browser origin and refuses a same-origin mount, including behind a
reverse proxy. A credentialed API cannot identify which code made a call.

The first laptop capture showed only one chart row. Sizing the example
against the frame and placing its control alongside the results kept all
three rows visible at 1280×720 and 2560×1440. The host continues to report
exchange age separately from page readiness.

### DASH-32 — Trusted Chromium

On 2026-12-19 the [investigation](../work/archived/DASH-32-widget-publisher-origin.md)
repeated the delivery and entrypoint comparisons in full headless Chromium
156.0.8078.80 in the Playwright v1.64.1 Noble container with external
networking disabled. Temporary launchers used the same loopback names,
a one-day CA and a leaf with the fixture DNS names. Without the CA the
board failed with ERR_CERT_AUTHORITY_INVALID. Importing the CA into the
container's NSS database allowed normal chain and hostname checks. No
certificate exception or workstation trust change was needed.

Both default and explicitly partitioned runs matched the partitioned
columns in [Delivery](#delivery) and [entrypoint verification](#dash-32-entrypoint-verification).
The publisher chart reused all three immutable assets on a repeat visit
to board.one.test. The opaque module frame transferred all three again.
Across 14 HTML cases on each board, immutable HTML cost two 82-byte bodies
cold and no requests warm. With no-cache both repeat requests returned 304.
With no-store both returned 200 again.

In same-url-recheck the fetch verified changed HTML while the frame still
showed the previous release. In versioned the new URL and digest displayed
the new release. Keep fresh URLs and budget for both downloads. The browser
build, platform and launch mode also changed since the first run, so the
difference in defaults cannot be attributed to certificate trust alone.
These are synthetic browser observations, with no claim about fleet savings.

## 2026-12-19 — Installed request widget tests

DASH-30 pairs the Node test host and immutable assets in the client tarball.
The bundled server adds about 2.8 MiB unpacked outside client/. A separate
server install would require authors to coordinate two releases. Only the
fixture board read is supplied in memory. Startup, discovery, key retrieval,
authorization and upstream HTTPS still run through production code. A child
process limits extra CA trust to the test dashboard and drops ambient credentials.

The first full run skipped the example because the coordinator adds reporter
arguments. Capture user filters before that mutation. The next Docker log
showed all eleven installed scenarios, including changed static bytes,
untrusted TLS, signed viewer denial and disposal during a thrown failure.
The runner shares development tools through links after an offline npm install.
Publisher responses are controlled in Chromium. This does not establish
registry availability, interactive sign-in or publisher hosting behavior.

## 2026-12-19 — Start from the panel

RoB asked for a short path from a built module to inspecting different
dashboard configurations. The Playwright fixture now owns the local service,
pins, board, grants, navigation and teardown. Only the release suite needs the
synthetic identity provider. Keep the single-file example separate from the
multi-file integrity and image tests.

At 1280×720 the original 3×2 frame left the entire reading below the panel
header. Chromium still matched its text. A full intersection assertion caught
that failure. The wide frame also needed an explicit background for white text.
Inspect both sizes when changing the sample. An intersection test cannot prove
contrast.

## 2026-12-19 — Keep certificate setup in release tests

RoB agreed to drop the HTTPS prerequisite for widget previews. The existing
fetch boundary lets the fixture answer only the synthetic endpoint after
authorization. Running the dashboard in the Playwright process lets the
callback use ordinary test state. Keep the isolated child for real HTTPS
services that need their own CA trust.

All three starter cases originally failed on missing OpenSSL. Run them with
a restricted PATH in the offline install before running the separate TLS
suite. A stalled callback exposed another risk. The browser showed Unavailable
after its own timeout even though the proxy never replied. Require the actual
proxy error response and honor the exchange abort signal in the fixture.

## 2026-12-19 — Distinguish fixture mistakes from outages

DASH-30 now uses one resource value for the widget binding and test grant.
The original preview ignored the selected label. It also let a broken reply
pass an outage test. Keep the normal proxy failure visible to the widget and
surface the original callback error to Playwright during teardown. Authors
return `Response.error()` for a deliberate outage.

A fresh npm project installed the candidate tarball with Playwright 1.66.1
and Testmints 0.0.11. Replacing the deliberate outage with an undefined
variable identified the offending line in the copied spec even though the
widget rendered its fallback. This was a headless run against the tarball.

## 2026-12-19 — One install for board and widget authors

RoB approved moving DASH-30 to a provider-neutral tools package. Authors
can validate boards and preview widgets without installing deployment tools.
The AWS CLI shares its existing validation path, including operation checks.
The static client carries no test server. Tools depends on that exact client
version so the preview uses the browser assets built alongside the host.

A temporary registry served the packed 9.8.7 fixtures to an empty project.
Installing only tools brought in client 9.8.7, exposed showWidget and validated
the reference board. This verifies local packaging. The npm owner still needs
to authorize the new package for trusted publishing before release.

### 2026-12-21 — Display-only publisher approval

RoB approved the [DASH-38](../work/archived/DASH-38-display-only-pages.md)
contract and allowlist for incubation. The administrator uses the existing
viewer-reviewed grant array, but the server separates display entries before
building request permissions. A distinct panel and disclosure keep missing
credentials from changing the meaning of a request. An ordinary page needs no
Dashboard code. Without a handshake the host can verify downloads, but a frame
load event cannot distinguish a working application from a browser error page.
Label content unverified and let the publisher explain its data and failures.

### 2026-12-21 — Optional display check

[DASH-38](../work/archived/DASH-38-display-only-pages.md) originally needed
HTML, policy and manifest hashes even for a static forecast. RoB asked to
make the HTML check an administrator choice and use an ordinary policy link.
The exact URL identifies the approved destination, including origin, path and
query. The server keeps the check independent of board edits. A conflicting
unpinned entry blocks approval. The policy link is public and unverified.
This supersedes only the display preview. Request pages still receive data
and retain all existing checks.

## 2026-12-21 — Explicit anonymous upstream access (DASH-39)

RoB chose `anonymous: true` instead of a credential field and retained viewer
approval for every request grant. A server's network location can itself confer
access. Resolving a unique binding before checking the bearer prevents removal
of a secret from selecting a second, anonymous grant. The viewer cannot choose
the mode. Page origin approval remains independent.

## 2026-12-21 — Request page approval during credential rotation

RoB approved continued publisher contact for an exact preview request grant
in [DASH-48](../work/archived/DASH-48-request-page-without-bearer.md).
An absent bearer previously hid the publisher’s explanation of unavailable
data. Keeping page approval separate means the publisher can observe viewers
and use its sessions during rotation. Operators must withdraw the grant,
restart instances and reload boards to stop new loads. Proxy access and
Security disclosure still require the named bearer for credentialed grants.

RoB completed the human allowlist review of `80800da` on 2026-12-21 and
approved the separation of page approval from proxy permission.

## 2026-12-22 — DASH-49 request motion

An older bootstrap can treat any unsolicited message as a pushed reading
and report an empty frame during import. Both page and module loaders must
opt into changes on the verified port. The initial boolean distinguishes
support from absence. Replaying at subscription closes the gap after the
initial message. The module loader subscribes before import and retains
the latest state for render. System preferences stay local to each frame.

## 2026-12-22 — Widget release setup

[DASH-51](../work/archived/DASH-51-widget-release-setup.md#result) found
the same board and grant on both paths. The job saves the per-release approval
handoff only after an administrator trusts promotion and supplies protected
readers and activation. Keep the example and demonstrate that wiring before
adding another tool. The fixture's fresh cache also masks a conflict with
the module withdrawal guidance.

## 2026-12-22 — Local widget launch

[DASH-52](../work/archived/DASH-52-widget-job-walkthrough.md) moved candidate
assembly into the example. Serializing the approved board alone failed at
packaged startup because the old browser helper supplied a schema modeline
after the job returned. The caller now derives the prerelease header from
the same asset path it passes to the host. Keep the packaged reload as the
check on that handoff. Schema validation of the object alone cannot see it.

## 2026-12-22 — Warm request module withdrawal

[DASH-53](../work/archived/DASH-53-widget-release-caching.md) repeated ordinary
Chromium reloads on the packaged fixed deployment without routing. With a
year of freshness, the publisher saw only the statement request, without
If-None-Match. Even after removing the helper the widget rendered “Incident
feed incomplete”. Removing just the statement returned 404 and blocked
startup because the client already bypasses the policy cache.

Keep version contents fixed but require code revalidation. With strong ETags
and no-cache, both code requests carried If-None-Match and received 304
while retained. The same conditional helper request got 404 on withdrawal.
The no-store statement still fetched unconditionally. This procedure cannot
shorten freshness already granted to browsers or revoke service access.

## 2026-12-22 — Shared widget headers

[DASH-55](../work/archived/DASH-55-compact-widget-headers.md) found that
a single line of signal evidence was shorter than the absolute source target.
The target overlapped the frame by five pixels even with the notice clear
of it. Reserve height for linked headers and check the top edge as well as
the bottom reading. Display pages have no source action and keep the space.

## 2026-12-22 — Widget body corners

[DASH-56](../work/archived/DASH-56-widget-body-edges.md) found that
rounded clipping cut into focus rings even when the whole control fit
inside the frame. Square the two lower panel corners for full-panel
widgets so publishers can use the last pixel without guessing a host
radius. Keep the header inset resolved at panel font size because
container queries can independently scale its children.

## 2026-12-22 — Clipped names on a two-row board

[DASH-131](../work/archived/DASH-131-shallow-request-widgets.md) exposed a
gap in the [194px slot check](../../e2e/widget-space.ts). A reading fixed
to the bottom of that frame stayed visible. On the packaged 1366 × 768
board a compact five-column panel at row 11 measured 546.5 × 85.7px.
The header left 36px of an 82.9px frame visible. Both rows of names fit
inside the frame from y=20.7 to 62.3, yet even the first name failed
Chromium’s full intersection check through the clipping host. The board
uses twelve equal tracks with gaps, so its slightly taller allocation than
the reported 81px still reproduces the failure. Keeping the real grid
and moving the header beside the frame exposed all six names.

The longer title “Today’s live support rotation” wrapped to two lines
and names including Alexandra and Florence still fit. The unbroken
FlorenceMarieSmith needed horizontal scrolling inside the publisher
frame and became fully visible. A hyphenated version wrapped to three
lines and read clearly, though its box intersected at 99.8% after
scrolling. The six-name regression keeps the full intersection requirement.

## 2026-12-22 — Request status and the live page

[DASH-59](../work/archived/DASH-59-widget-viewport-stability.md) used the
[history page](../../examples/widgets/pages/v1.html) alone in a 194px high
slot. The first reply moved the frame up 3.86px at 796px wide and 3.06px
at 360px. The pending border disappeared and the baseline changed.

A temporary packaged Chromium probe added a second button inside the
page. Show history disables itself during requests, so the probe focused
Help and invoked Show history without moving focus. A controlled clock
and replies took the waiting page through success, one minute, failure,
both warnings at two minutes and recovery. History unavailable changed
back to 1 · 3 · 2 and both warnings cleared. The original Help button
retained focus. Resizing to 500px reached the page as 498px inside the borders.

With one badge line reserved, mutation and resize observations showed
no extra jumps. At 796px the frame stayed 794 × 151.4 throughout. At
360px and 369px the frame height changed from 134.5 to 116.7 only when
Details needed another line, then returned on recovery. At 370px all
states fit one line. These are fixture measurements. Longer titles or
different fonts can wrap earlier.

An early minimum height let the flex row shrink under pressure. Chromium
reported Details fully in the viewport even as the iframe covered the
bottom 9.4px. Comparing the two edges caught it. Preventing shrink kept
both warnings and the whole button visible without reserving a second
line on healthy panels.

## 2026-12-22 — Delegating a page release

[DASH-132](../work/archived/DASH-132-page-release-approval.md) asks whether a
protected job can advance an exact page grant. The existing
[module job](../../examples/widgets/production-release.mjs) rejected a
parseable page with a matching manifest digest and approved policy before
reading its HTML. It excludes page mode and its artifact list admits
JavaScript and text. A page needs a separate administrator decision and
a grant naming its origin.

### Pairing a board and grant

A temporary local copy of the job accepted page mode, HTML and policy
files under one version directory, required full JSON disclosure and
fixed the resource to checkout. It used an in-memory promotion and
artifact map, the existing local archive and atomic file replacement,
and synthetic data. Each version had inline JavaScript, no subresources
and the same reviewed policy. The job checked the manifest, HTML and
policy bytes. It had no inventory of subsequent browser requests.

Starting from version 11, we varied only one input to version 12 each
time. A different HTML origin with updated manifest pin, changed
disclosure with updated pin, altered HTML under its original pin and
resource `orders` each left the active file byte-for-byte unchanged.
The resource trial changed a fixture input against a fixed expected
scope. Production must keep the entire approval outside deployer control.
The intact candidate advanced. Revoking 11 blocked rollback and kept 12
active. Restoring eligibility recovered the original file with production
lookup unavailable.

The [reload scenarios](../../e2e/widget-upgrades-deployments.spec.ts#L378)
used two packaged deployments built from those files. Switching API
routing at reload changed “No incidents” to “Incident feed incomplete”
on the same GraphQL error. Switching back restored the earlier message.
This demonstrates the two exact pairs. It cannot establish fleet cutover,
production permissions or cache behavior. The fixture shared a local
server for publishing and API traffic. A real page needs a dedicated
trusted origin.

### Which document got the reply?

On a separate load the fixture served version 12 unchanged for verification
and changed only the navigation response at the same URL. Chromium saw
two bodies. The first read the error message. The second read
`extensions.trace` and displayed “public fixture detail” from the reply.
That required a successful handshake and request. Even a verified HTML
download cannot constrain the next document or its dependencies.

We removed the trial and reran both module reload directions and both
[manually granted pages](../../e2e/widget-upgrades-pages.spec.ts#L151).
All four passed. Keep manual approval by default. Consider delegation
only where every deployer on the origin may receive the full reply.
Choose pinned modules when Dashboard must enforce executable integrity.

## 2026-12-28 — Can the same build row carry both kinds of widget?

[DASH-157](../work/archived/DASH-157-build-panel-widgets.md) asked whether
the crew could be one example of an embedded widget. Two experiments
changed the answer. These are design probes, not shipped capabilities.

### What a ready frame proved

A temporary Playwright spec used the [contributor board](../../e2e/contributors.spec.ts#L23)
with its genuine pinned crew. After measuring the rendered row, hide the
crew frame and insert a second sandboxed frame in its place. Bundle
[startWidget](../../packages/client/src/widget-session.ts#L63) as in the
[request tests](../../e2e/widget-requests.spec.ts#L32). Serve fixture bytes
and policy with matching pins through browser routes. Use the packaged
bootstrap, mirror its ready visibility and record state transitions.
This substitutes the proposed wiring, including approval and fit decisions.
The crew had already received names. The second module was a different
recipient. No claim about total publisher traffic follows.

Push only two synthetic counts, first 2 of 3, then 0 of 5 to stand for
a new run. A module drawing on mount and subscribing with onData showed
0/5. Remove the subscription alone. After the second ready message the
assertion excluding “2/3 checks” failed. Restore it and the assertion passed.
Even with a listener the sequence was loading, ready, ready. Neither the
[host](../../packages/client/src/widget-session.ts#L112) nor the
[bootstrap](../../packages/server/src/widget-bootstrap.ts#L175) recognized
a slot without an author field. The whole signal widget can rely on
independent host status. A run-specific decoration can contradict it.
Make update rules explicit for embedded readings. This was a payload
experiment outside the supported types, not a defect in a shipped checks slot.

### Where the answer disappeared

For the other path, mount with null data and let the module request
`{}` through a controlled exchange. A 503 alongside Passed produced
“Request failed” and “Unknown”. A successful reply alongside Failed
produced “3 incidents”. The temporary host changed its own label after
the exchange. A short warning alone lost the name of the failing source.
The first unstyled probes also produced blank white captures despite
matching DOM text. Give fixtures dark surfaces and contrasting text,
wait for frame paint and inspect the actual captures.

With the same short reading, simulate a later failure by putting
“Incidents · ⚠ Request failed · Response 2m ago” and a Details button
beside it. These were representative controls, not the production
request header. Compare CSS pixels on the same 4×4 allocation.

| Board       | External label and checks | Response age and incidents | Combined warning and Details |
| ----------- | ------------------------: | -------------------------: | ---------------------------: |
| 1280 × 720  |                  294 × 35 |                   266 × 35 |                      14 × 35 |
| 3840 × 2160 |                 1146 × 56 |                  1102 × 56 |                     735 × 56 |

On the laptop the text needed 70 px of height. Only “3” survived.
The wall showed the full phrase. Measuring the outer row alone missed it.
Keeping a 2em body and moving the controls to a separate 1.6em line
restored the width. On a running 6×6 laptop panel with elapsed time,
1,248 tests and a missing Analysis check, that stack still failed full
viewport intersection (248 px content in 244 px). At 6×8 it passed on
both boards and the missing check remained visible. These are examples,
not grid thresholds. Reserve the host's worst state before starting work.
An optional decoration can disappear. A separate source needs an explicit
unavailable state or a whole panel when the space is unreliable.

The probes did not exercise a new proxy route, a real run transition,
keyboard operation of the mock Details button or a live resize of an
embedded request. Use the existing grant, keyboard and lifecycle tests
as baselines and prove those handoffs again if the design is adopted.

## 2026-12-28 — Artwork arriving after the crew changes

[DASH-163](../work/archived/DASH-163-combined-widget-access.md) tried a
single module with both inputs. A disposable Testmints Playwright spec
reused [the packaged session fixture](../../e2e/widget-requests.spec.ts#L66).
Serve pinned policy and module bytes, provide a controlled exchange to
[startWidget](../../packages/client/src/widget-session.ts#L63) and push
names before the handshake. The [bootstrap](../../packages/server/src/widget-bootstrap.ts#L82)
already supplies both inputs in this experiment. No board, grant or real
upstream was involved. Neither deployed widget type gains a capability.

### Which name survives

The module renders a pending label, starts a request without awaiting it
and subscribes to updates. Record the actual parsed bodies and port sends.
Hold the first exchange, push Pat, wait for Pat Star and then release
Alex’s Moon. The module marks each completion separately from the visible
name. After both marks the assertion expecting Pat Star received Alex Moon.
The bodies were exactly `{"author":"Alex","coAuthors":["Sam","Sam"]}`
and `{"author":"Pat","coAuthors":[]}`. Request IDs resolved each promise
correctly. They said nothing about which promise could still paint.

- A module that increments a counter on each draw and checks it before
  painting kept Pat Star after both completions. The earlier request
  still transmitted the names. A publisher convention cannot enforce
  isolation across runs.
- Repeat with the original unguarded module. Close the old session,
  replace the iframe and mount Pat. The old signal aborted. Even when
  the controlled service ignored abort and completed late, only Star
  was sent on the observed ports. Repeat with Alex on both mounts and
  the same result. Teardown without replacement produced no reply.
  Inspecting sends after the old exchange completed distinguishes
  suppression from Chromium silently dropping a send on a closed port.
  The experiment invoked teardown directly. It did not test revocation
  detection, a live build poll or automatic mounting.
- A new names object with identical contents caused the lookup module
  to call the service again. Delivering the same object before Pat
  yielded exactly the first Alex and then Pat requests through Pat’s
  paint. The current session compares references. Production would
  still need to check permission, freshness, run and ordered values
  before reusing a projection.

### Does art require a lookup per run?

No. One module requested `{"theme":"night"}` and received a fixture
catalogue mapping Alex to Moon and Pat to Star. After the second paint
that was still the sole request. This saves calls and the body contained
no names. Only use catalogues safe for all viewers to inspect. The
module still could have forwarded names. A fixed mapping bundled in
the pinned module avoids the service altogether. Neither approach can
distinguish two people named Alex. No identifier or run key was sent.

These fixtures represent art with text. They exercise data flow and
ordering, not artwork quality, display latency or a third-party image host.

## 2026-12-28 — Approving a reading inside a build

[DASH-158](../work/archived/DASH-158-build-widget-readings.md#closeout-review)
uses one measured External row. A 4×4 crew fit at 1280×720 and 3840×2160.
With three native check rows the smaller display needed that space for the
failure. Keep native evidence first and omit decorative counts when crowded.

An older server can echo an unknown board field, including board-authored
approval metadata. Removing the board response version check launched a
frame against that older response. Require matching board protocol, poll
binding and bootstrap greeting. The new grant always names the projection,
including for public builds. The previous contributor spelling and scope
stay intact. No request capability follows from either reading.

## 2026-12-28 — Room for an independent service

[The incident module](../../boards/build-incidents.yaml) uses the same bytes,
policy, controls and exact grant inside and alongside a build. One request
block can inspect its own service. It receives no pipeline reading.
The host waits for a build observation or transport failure before
measuring the remaining area. A hidden sizing element reserves two header
lines plus a usable frame even when failed, stale and response age appear
together. Budget 32em across at the request label size, 4em for the header
and 18% of area width for content, bounded between 7rem and 11rem.
These are minimums for admission. Publishers still own their layout.

Temporary Testmints cases ran the packaged client with controlled origins
and three GitHub check rows. At 1280×720 the 4×4, 6×6 and 6×8 builds
omitted the module. Warnings kept source and resource accessible even
where the inline hint disappeared. At 3840×2160 they left 1225×263,
1862×594 and 1862×924 pixels for the iframe. A 390px phone showed the
hint below the checks without a tall blank area. With ordinary facts
and animation off the 6×8 laptop frame was 594×160, including during
a failed exchange with an old reply. Runway and radial needed more room.
The example uses 6×10. At this size runway, orbit, radial and signal-field
left 159–202 px of height for the module.

The first layout let a size-contained signal field collapse to a 2px bar.
The response and Details still worked. An explicit 3em basis restores
the field and a separate clock row. With 90s elapsed of a 300s estimate,
the visual measured 34px beside the service and 257px on an ordinary
6×10 build. The [side-by-side case](../../e2e/build-requests.spec.ts#L173)
checks the bar as well as the publisher output. Frame intersection alone
could miss either a collapsed native treatment or a covered Details button.

## 2026-12-28 — Running an embedded widget from the tools install

The installed queue starter could show “42 open” while a check for
“Build · failure” found nothing. The frame alone gives the author nowhere
to inspect a host refusal. [DASH-167](../work/archived/DASH-167-embedded-widget-testing.md)
keeps that return type for whole panels and gives embedded authors the
native panel, frame and a way to advance the build together.

Feeding synthetic workflow and check responses into the server let the
installed adapter, grant checks and client decide when to withdraw the
reading. The test host serves its own index before forwarding upstream
requests. This keeps unknown build URLs inside the fixture even if a new
adapter call appears. Waiting for the panel response also covers the
contributor query string. Authors wait for visible output before advancing.

With three checks in a 4×4 panel, the 3840×2160 wall left 1225×257 for
the queue. On a 1280×720 laptop the failed check stayed legible and
the keyboard warning still identified the resource after the frame closed.
Translating the matching output below the frame dropped its intersection
to zero. Text alone would have passed.

## 2026-12-28 — Two views of one incident feed

[DASH-168](../work/archived/DASH-168-share-widget-reads.md) used the same
pinned checkout module in a build and a standalone panel. Chromium ran
the packaged client. Each POST passed through the dashboard route and its
own grant before a controlled upstream counted calls. Holding the first
reply open exposed two identical requests before either resolved. Starting
at 1280 × 400 allowed the standalone view to finish first. Expanding to
1280 × 720 added the build widget and raised the count from one to two.
Both views rendered “all alerts” in both runs. The count measures this
fixture, not how often real deployments overlap.

RoB wanted identical reads to follow one dashboard schedule and chose
to wait for the next tick after a late mount. A server process cannot
coordinate all the Lambda invocations for an open board. The loaded board
can own one timer without retaining a response. The server partitions
current permissions by board, exact binding and credential name or anonymous
access. A public digest identifies the resulting membership. Each watched
POST must match both a current permission and its current group. Removing
one member invalidated the open board's group before any upstream call.
Reloading gets new groups. A service owner still has to determine whether
repeating the POST is safe.

With both grants opted in, two build panels at 1920 × 1080 rendered the
first exchange from one upstream call. Filtering one added one call.
In the staggered mixed placement run, expanding the board kept the
count at one and showed “Waiting for shared read” without an age.
Both panels received the second exchange together, exposed a failure
while retaining their last success age, then recovered together on the
fourth exchange. Imperative calls still reached the service twice.

## 2026-12-28 — Contributor artwork with a service

After [the race experiment](#which-name-survives), RoB requested
[combined access](../work/archived/DASH-164-crew-artwork-service.md).
The new approval covers the transfer itself. With ordinary reading and
request grants, an author could otherwise take names approved for display
and post them to a destination approved only for unrelated requests.
In a controlled route test, skipping the transfer check accepted a POST
from a former branch even though the current board selected another one.
Checking the same source-bound approval on the board, poll and POST
blocks both a stale display and a stale caller.

The host retains run and commit identifiers to decide when to replace
the frame. The publisher receives just the names and controls the lookup.
The service can still receive a request before a frame closes. Browser
cancellation protects the current display and cannot undo that disclosure.
A separate keyboard check found that removing a focused Details control
on withdrawal left focus outside the build. Keeping the native panel
mounted gives the disappearing block a stable source link to focus.

## 2026-12-29 — Build evidence and shared reads

The first plan for #134 assumed a transfer could already subscribe.
The [grant rule](../../packages/server/src/allowlist.ts) explicitly forbids
sharing for transfers and the [host](../../packages/client/src/WidgetRequestPanel.tsx)
withholds the subscription function. Removing those guards alone would leave
the group pin insensitive to a changed transfer scope on another panel.
The host also has one age and failure state for both kinds of exchange.
A successful roster refresh could hide a failed individual lookup.
These are design risks found by inspection. The combined mode is disabled.

[DASH-169](../work/archived/DASH-169-build-widget-head-sha.md) can demonstrate
field selection with one ordinary call. [DASH-170](../work/archived/DASH-170-transfer-subscriptions.md)
can demonstrate safe sharing with existing names. The second delivery owns
the joint example. Neither plan approves wider access.

The same independence matters for #115 and #124. Judge the Vite plugin by
the packaging work an author can remove. Judge deployment by what an
ordinary deployer still has to do after administrator opt-in. A mismatch
with the example job's file layout is evidence for the deployment review
even when the package works with manual approval.

## 2026-12-29 — Selecting commit fields

RoB preferred a bounded list to a tag per combination. The
[shared schema](../../packages/shared/src/widget-reading.ts) rejects
unknown and repeated fields before authorization. One canonical order
keeps reordered approvals equivalent without granting another field.
The names-only strings remain distinct. Giving the same pin a names
grant could otherwise accidentally approve a new SHA transfer.

The [GitHub adapter](../../packages/server/src/adapters/github-actions.ts)
already returns the displayed workflow's full SHA. Removing the names
requirement for SHA alone would also have removed the implicit GitHub
source restriction. The board now checks the source explicitly. Incomplete
credits cannot suppress a valid SHA. A missing SHA cannot establish a
match to the reported head commit, so today's adapter has no verified
names in that case. A service failure leaves the verified build intact.

In the browser, printing the full JSON in a two-em reading row correctly
triggered the host's overflow refusal. The probe now renders field names
and stores the complete received payload for inspection. The host keeps
its existing fit check.

The [compact timing check](../../e2e/board-layout.spec.ts#L960) caught
a regression outside the widget. Importing disclosure text from the slot
component moved pipeline CSS ahead of the frame's equal-specificity
shallow layout rule. The final timing row extended 5.1875 px below the
content at 1280×720, reproduced in isolation. Moving the wording to a
[plain module](../../packages/client/src/commit-fields.ts) restored the
original stylesheet order and zero row gap. The unchanged compact checks
passed at 1280 and 3840. Keep shared text independent of styled components.

## 2026-12-29 — Independent widget response ages

One approved incident module could already use a shared feed and a
one-shot lookup. In [packaged Chromium](../../e2e/build-requests.spec.ts#L464)
each successful reply erased the other operation's failure and stale age.
Both directions showed only “Response just now”. Previous cases had
exercised each operation in isolation.

Keep a separate last reply and failure for each operation. Compact
labels appear only while using both. At 1366×768 two simultaneous stale
failures initially wrapped to four lines and hid the second on a 5×2
standalone panel. The [short layout](../../packages/client/src/RemotePanel.module.css)
now gives the pair enough width for two lines. The
[regression](../../e2e/build-requests.spec.ts#L639) checks both badges,
Details and the frame control alongside an embedded running build.

## 2026-12-29 — Shared reads on approved transfers

The [names-only pair](../../packages/server/test/widget-request.test.ts#L1348)
with `share_reads: true` initially failed at grant parsing. RoB
[approved opt-in for preview](agent-guidance-principles.md#sharing-scheduled-reads-with-build-transfers--december-29-2026)
on each exact transfer. Existing grants gain no watch. Review the whole
reply and use only services safe for repeated reads.

Lifting that refusal alone would leave an old viewer's group valid when
one sibling changed branch under the same panel ID. Restoring the old
yes/no membership check produced HTTP 200 on the unchanged sibling's
stale schedule. The group now includes each transfer's approval digest.
The [scheduler](../../packages/client/src/widget-reads.ts) also sends the
current initiator's own approval. Removing that field lost the build's
authority when a standalone subscriber left.

The [combined example](../work/archived/DASH-170-transfer-subscriptions.md#combined-example)
uses one unchanged roster query through a commit change. The host cannot
prove which fields a module sends or whether a service performs writes.

### 2026-12-29 — Image approval on a build transfer

[DASH-171](../work/archived/DASH-171-build-transfer-images.md) reproduced
[#135](https://github.com/robertfmurdock/ze-great-dashboard/issues/135)
with the installed Tools host. The schema refused the declaration, the
grant parser refused the second pin and even omitting it left the
service unavailable. The client also refused to start this combination.

The transfer already identifies the exact panel, package and service
for the frame. Reuse that binding for the image policy. The administrator
must review each provider for the selected commit fields and service
response. Neither shared replies nor a different release carry image
approval. A running frame still decoded an approved image after the
local server stopped. Replacing the frame applied the new policy.
RoB approved per-transfer image approval for preview on 2026-12-29.
