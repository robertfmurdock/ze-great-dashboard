# Remote renderer design

[DASH-12](work/archived/DASH-12-feature-incubation.md) places widget contracts in
[incubation](contributing.md#feature-incubation). Keep the policy and slot there
until owner review after DASH-9 and DASH-7. Built-in attribution stays available.

[Whole-panel widgets](work/archived/DASH-6-remote-panel.md) receive every pushed
reading, including links and errors. The [contributors slot](#pipeline-contributors-slot)
receives only commit attribution. Both narrow the original Widget Extensibility sketch
by requiring integrity and forbidding trusted mode.

For [embedded widgets](board-configuration.md#approve-an-embedded-widget),
the administrator approves each host by board key and panel ID. This
applies to both forms of contributor display, selected checks and independent
requests. A whole-panel grant cannot authorize an embedded widget. Geometry
and order within an approved host belong to the board owner.

## Widget-initiated requests

[Request panels](board-configuration.md#approve-a-widget-request) use a separate
contract from the pushed readings described below. A board carries the public
manifest text, its pin and the endpoint and resource it expects. The server
verifies that pin at admission. It intersects configured bindings with independent
server grants at boot. Security details and the authenticated route use the same
effective permissions. The endpoint in a call only detects stale clients. Only
the matched grant supplies the destination and selects a bearer or explicit anonymous access.

The browser identifies the sending frame through its private port. The server
checks board access and the package configured at that route. A viewer can
copy the public binding and submit a different body without running the module.
The server forwards the body unchanged. The upstream service or gateway owns
authorization for every action, including access based on network origin. The public resource
label selects the grant and is also available to the widget.

The host verifies the policy without credentials. The isolated request
frame loads modules directly from approved publishers, assigns request IDs
within one port and resolves replies independently of render acknowledgements.
Host evidence describes exchanges. The widget interprets the entire result.
[Design record](logs/remote-panels.md#2026-12-18--request-grants-and-disclosure).

### Publisher pages

[Publisher pages](work/archived/DASH-33-federated-request-panel.md) share
the request route and exchange protocol. The server derives mount approval
and request access from the same grant. A missing bearer leaves an approved
page free to load but blocks the POST before any upstream request. Only
an explicit anonymous grant allows a POST without a bearer. Withdrawing the
grant stops new page approvals and calls from open tabs after restart.
The board author cannot supply `pageApproved`. The browser requires a page
origin different from its own. Before navigation it verifies the policy
and a separate HTML download.
It accepts one port from that window and the exact publisher origin. The
page receives the resource label, then replies to its own requests.

RoB approved this exception to the pitch's host-controlled CSP for preview
request pages. The publisher controls assets, storage and onward sharing.
Only modules use the bootstrap and network restrictions below. Preview
application documents refuse framing to prevent a redirect into the
dashboard. See the [framing evidence](logs/remote-panels.md#dash-33--framing-and-approval).

## Authority

Keep the actual signal as the panel type. An optional strict `widget` block selects replacement
presentation in the registry. Start with scalar HTTP values and pipeline status. Both have a
single envelope and a host-readable status. Grouped facts and multi-request aggregates need
separate decisions about partial observations. The proxy still addresses exactly the same
panel and never sees the module as a fetch target. No trusted mode, new adapter or credential
handoff. The host keeps identity, source, observation age, delayed updates and status visible.
Widget-owned evidence always carries a separate authority warning. Report bounded failure
categories through the diagnostic sink, never exception text from foreign code.

## Module execution

Serve a versioned, environment-free bootstrap route from the dashboard server outside the
immutable client path and bearer API. Require an opaque scripts-only sandbox, including on
the document response. Only a same-origin dashboard parent should frame it. Transfer a private
MessageChannel once, then send only public config and the selected envelope. A new document
cannot inherit the port. For push widgets restrict connections before import to the canonical HTTPS module
origin and declared HTTPS origins plus local blob access for verification. Disable network
script dependencies, workers, frames, forms and base changes. Fetch without credentials or
redirects, verify the exact immutable blob with browser SRI, then import that same blob.
Dynamic import alone has no digest argument. Push widgets require one self-contained reviewed bundle.
For [request panels](widget-author.md#reuse-code-across-request-panel-releases),
the response limits external scripts to approved HTTPS origins independently
of the bootstrap nonce. The classic bootstrap installs an integrity map,
then adds a hash-only script policy before importing any module. The browser
resolves the graph, checks pins and applies publisher cache headers. A
publisher can observe request URLs, even when execution fails. The frame
blocks direct connections with `connect-src 'none'`.
Mount once, push subsequent readings to subscribers and allow best-effort cleanup. Bound
startup and update acknowledgements. For push widgets distinguish download and integrity failures.
Native imports report a common module failure because the browser can
reject resolution, transport or integrity with the same error. Keep render
failure, empty mount and timeout distinct.

This protects host DOM and storage. It cannot establish truth inside the widget, prevent
approved code sharing data with its servers, or provide process isolation. CSP connection
rules do not prevent all channels such as navigating the frame itself. A blocked event loop
can also delay timers. Keep board authority outside the frame. Browser privacy policy and
the module service own sign-in. No guaranteed cookies, popup flow or host login relay.

## Pinned author policy

**The author controls publication. The operator controls approval. The dashboard
enforces integrity and discloses trust.** This is the [DASH-9 plan](work/archived/DASH-9-widget-policy.md).
Whole panels use the paired check in incubation.

For every whole view and slot, require an independently pinned public security and
privacy statement alongside the module. The `security_policy` block carries
its own canonical HTTPS `url` and SHA-256 `integrity`. Review both files and record
both pins in board configuration. Review the pair again on changes and roll back as
a pair. Authors choose their hosting and versioning. Encourage immutable URLs and a
change history. The pins bind bytes even when a URL is reused.

Provide a standard template in the author guide. Ask what inputs the widget uses
and why, what leaves the browser, who receives it, what is retained and for how long,
and how to report security issues. A local-only widget can say so briefly. Publish a
statement for each showcase using the same contract as external authors.

Before each new mount, the dashboard must obtain and verify the policy before
allowing module evaluation or delivery of readings. Use a bounded, credential-free
browser read with CORS, no redirects or referrer, and request fresh bytes. Keep
policy access separate from widget connection permissions and the server proxy.
Require nonempty UTF-8 text. Display the exact verified content as inert text,
including any Markdown syntax. Never execute HTML or load embedded resources.
Verify the module independently using the existing sandbox path.

If either file is unavailable, times out or fails verification, refuse execution
even on boards without Security details. Identify the artifact and failure in a
host-owned warning. Preserve source evidence and the slot's plain fallback. Never
use a previously approved copy to bypass a failed check. Authors can take either
file down. A running frame can continue until remount, and intermediaries can still
serve cached bytes. Withdrawal cannot recall prior disclosures.

## Widget disclosure in Security details

**The dashboard owns identity disclosure policy, and the widget owns personalization.**

Today the [Security details dialog](../packages/client/src/SecurityDetails.tsx) describes
access policy on authenticated boards. Extend it where it already appears. Keep the
existing access explanation and add a host-rendered entry for each configured external
renderer on the current board. A viewer should be able to answer four questions.

- **Which code?** Identify the panel, whole view or slot, and module origin.
- **What can it receive?** Name the data categories from the same policy that builds
  the payload. Whole views get public widget configuration and the full selected
  reading, including source links and error details. Contributor slots get author and
  co-author names and any explicitly selected identifier representation. Show categories
  only. Never echo actual names, identifiers, config values, source URLs or errors.
- **Where can it connect?** List the module origin even with an empty connect list,
  plus any additional allowed connection origins. Describe permission separately
  from delivery. Loading a module does not itself send the reading to its web server.
  The dashboard cannot attest to what the code forwards or retains.
- **What does the author declare?** For modules and request pages, show the
  verified statement from this load alongside the external link. Warn that
  the live policy may have changed. Keep both if the widget later fails.
  Without a verified statement, report that fact and withhold the link.

For example, a names-only slot entry might look like this.

> **Build · Contributors** — Code from widgets.example.org can read the head commit
> author and co-author names. It receives no email identifiers. It can connect to
> widgets.example.org. Trust the widget author with these names. Their code can
> send the names elsewhere.

An approved display-only page has a separate, administrator-supplied policy
link. Label it external and unverified. Show **HTML check off** when the grant
omits the digest. With a digest, show **HTML download matched** only while
the display is ready. A check failure gives **HTML check failed**. While
loading or after detecting a later navigation, show **HTML match unconfirmed**.
The check covers one separate download and cannot attest the navigation
or the publisher’s dependencies.

Keep this information available when a frame fails or never mounts. An unavailable
policy must not appear as “nothing shared”. Never rely on widget self-reporting.
Explain the same trust decision in board guidance for operators, including on boards
without the dialog. Pinning verifies bytes. Sandboxing limits access to the host.
Neither controls how a module uses data deliberately given to it.

## Selected build readings

[One external block](board-configuration.md#show-a-selected-build-reading)
can present ordered contributor names or just selected check counts.
Each new binding requires administrator approval, including public sources.
The board request and response must both opt in with `X-Dashboard-Details: 1`.
Older servers can echo arbitrary panel fields. A matching reading binding on
every poll is also required. The opaque frame must greet with `widget-detail-v1`
before receiving data. Version 1 fixes the two projections. A wider disclosure
requires a new reading and approval. See [update and fit rules](build-panel-widgets.md#what-fits).

## Pipeline contributors slot

This is the [DASH-7 delivery contract](work/archived/DASH-7-pipeline-contributors.md#plan).
Whole panels and the names-only slot are incubating. A board owner should make two separate decisions.

1. **May everyone with board access and everyone near the display see commit author and co-author names?**
   Leave contributors off unless the team permits that audience. Enabling built-in
   evidence makes those names readable through the panel API even on a small screen.
2. **May this particular module and its hosting service receive those names?**
   Keep the built-in display unless both are trusted. Review the self-contained code,
   HTTPS URL, exact SHA-256 and origin together. A shared CDN can serve other publishers
   on that origin. Change or roll back URL and digest together in board review. Removing
   the slot stops future deliveries after reload. It cannot recall a previous disclosure.

### What crosses the boundary

Only the built-in GitHub Actions pipeline may opt in. Keep both switches off by
default. Reject a slot without evidence enabled, either option alongside a whole-panel
widget, and unsupported sources or panel types in the shared schema. A whole-panel
widget already receives its entire envelope. Enrichment must never silently widen that
grant. When disabled omit the field on the server, even for a second panel reading the
same run. Keep names out of diagnostics, history, logs and persistent caches.

Label the evidence “Head commit” and distinguish “Author” from “Co-authors”.
Use the selected run’s head commit, even when a newer run is queued. This describes
the attribution recorded on one commit. It cannot establish who contributed across
a range, what a workflow checked out, or who caused a failure. A merge commit carries
its own attribution. Never substitute a run actor, committer or parent commit.

On GitHub Actions require head_commit.id to match the full head_sha. Read
head_commit.author.name and parse repeated, case-insensitive `Co-authored-by`
entries from the final Git trailer block in head_commit.message. Ignore mentions
in prose and other trailers. Extract only the name from each `Name <email>` value
on the server. Preserve order and distinct entries even when display names match.
[Observed workflow lists](logs/remote-panels.md#2026-12-15--commit-attribution)
support this without another fetch. Defer Azure and GitLab until matching commit
metadata can be obtained within reviewed authority.

Treat names as unverified, author-controlled personal data. Bound length and count,
reject address-like values, control characters and blank names, and render as text.
Show “⚠ Contributors unavailable” for missing or mismatched commit identity or no
usable names. Keep readable names with a visible incomplete warning for missing
author, unreadable message, malformed attribution or exceeded limits. A readable
message without co-author trailers is an ordinary author-only case. Preserve pipeline
status throughout. Use plain host detail alone for partial or unavailable evidence.

Both `contributors_widget` and the selected `contributors` reading share this contract.
Construct a fresh value for initial data and each delivered update, for
example `{"author":"Alex","coAuthors":["Sam","Jo"]}`. Within one session,
skip consecutive identical credits under the [callback rules](widget-author.md#display-head-commit-contributors).
Check eligibility on every poll before comparing credits.
Use an empty array for an author-only commit. Keep raw messages and trailers out of
the panel API. Start with names only. The current contract omits identifiers. Adding them requires a separately reviewed grant. Candidate operator choices are omission, a deterministic email
hash or the original address. A hash can still be guessed or correlated. Neither
identifier mode is approved by enabling names. If introduced, enforce the choice on
the server before data reaches the board, explain that board viewers can inspect it,
and disclose the exact representation in [Security details](#widget-disclosure-in-security-details).
Never forward the SHA, provider objects, avatars,
links, timing, status, errors, board context or theme. Use empty config and no extra
connect origins. The module origin remains reachable under the existing CSP. No
sign-in required.

### What stays on the board

Keep PipelinePanel in charge of status, checks, branch, timing, age, update health and
source action. Place the slot last in evidence with a visible host label identifying
external presentation and access to the plain attribution on focus or tap. Give the
frame an accessible title. The module names the same roles and names in visible
and accessible text. Follow [motion design](motion-design.md), including live reduced
motion. Use decorative shapes and neutral colors for contributors.

Reserve one 2em row at the panel font size, assigning the frame the remaining width
after the label. Never let child content resize the panel. [Measurements](logs/remote-panels.md#2026-12-15--slot-fit-inside-pipelinepanel)
support trying this at 4×4 and larger. Skip the frame on shallow or symbol-only tiles
and whenever the row would clip or overlap existing evidence. Offer the built-in detail
through a compact accessible control in the host chrome instead. Recheck on resize and
content changes. Preserve existing controls and focus. No extra frame cost in fallback.

Reuse the sandbox, pin check and private port above with a separately typed payload.
Mount at most once per eligible panel at a time. Hide outdated content while awaiting
the latest acknowledgement. Close and remove the frame on lost eligibility, rejected
or delayed readings, source error or unmount. Keep source disclosure outside it.
For download, integrity, crash, empty, navigation or eight-second startup/update timeout,
replace only the frame with a host warning and plain detail. Report panel ID and bounded
reason through DiagnosticSink. Do not retry a broken module on every poll.

The parent of an opaque frame cannot inspect child layout. Have the bootstrap check document
overflow after render and updates and observe size changes for slots. Report detected
overflow as a slot failure. Keep clipping at the frame boundary even when code conceals
overflow or paints misleading content. Neither an acknowledgement nor a size check
proves a truthful, visible render. The plain host detail remains authoritative.
