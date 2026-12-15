# Remote renderer design

[Whole-panel widgets](work/archived/DASH-6-remote-panel.md) receive every pushed
reading, including links and errors. The planned [contributors slot](#pipeline-contributors-slot)
receives only commit attribution. Both narrow the original Widget Extensibility sketch
by requiring integrity and forbidding trusted mode.

## Authority

Keep the actual signal as the panel type. An optional strict `widget` block selects replacement
presentation in the registry. Start with scalar HTTP values and pipeline status. Both have a
single envelope and a host-readable status. Grouped facts and multi-request aggregates need
separate decisions about partial observations. The proxy still addresses exactly the same
panel and never sees the module as a fetch target. No trusted mode, new adapter or credential
handoff. The host keeps identity, source, observation age, delayed updates and status visible.
Widget-owned evidence always carries a separate authority warning. Report bounded failure
categories through the diagnostic sink, never exception text from foreign code.

## Execution

Serve a versioned, environment-free bootstrap route from the dashboard server outside the
immutable client path and bearer API. Require an opaque scripts-only sandbox, including on
the document response. Only a same-origin dashboard parent should frame it. Transfer a private
MessageChannel once, then send only public config and the selected envelope. A new document
cannot inherit the port. Restrict connections before import to the canonical HTTPS module
origin and declared HTTPS origins plus local blob access for verification. Disable network
script dependencies, workers, frames, forms and base changes. Fetch without credentials or
redirects, verify the exact immutable blob with browser SRI, then import that same blob.
Dynamic import alone has no digest argument. Require one self-contained reviewed bundle.
Mount once, push subsequent readings to subscribers and allow best-effort cleanup. Bound
startup and update acknowledgements. Distinguish a rejected download, bad digest, render
failure, empty mount and timeout.

This protects host DOM and storage. It cannot establish truth inside the widget, prevent
approved code sharing data with its servers, or provide process isolation. CSP connection
rules do not prevent all channels such as navigating the frame itself. A blocked event loop
can also delay timers. Keep board authority outside the frame. Browser privacy policy and
the module service own sign-in. No guaranteed cookies, popup flow or host login relay.

## Pipeline contributors slot

This is the [DASH-7 delivery contract](work/active/DASH-7-pipeline-contributors.md#plan).
Only whole-panel widgets ship today. A board owner should make two separate decisions.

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

The only slot is named `contributors`. Construct a fresh value for both initial data
and every update, for example `{"author":"Alex","coAuthors":["Sam","Jo"]}`.
Use an empty array for an author-only commit. Keep raw messages, trailers and email
addresses out of the panel API. Never forward the SHA, provider objects, avatars,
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
