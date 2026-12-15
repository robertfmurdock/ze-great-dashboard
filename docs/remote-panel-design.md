# Remote renderer design

[Whole-panel widgets](work/archived/DASH-6-remote-panel.md) receive every pushed
reading, including links and errors. The planned [contributors slot](#pipeline-contributors-slot)
receives only two account roles. Both narrow the original Widget Extensibility sketch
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

1. **May everyone with board access and everyone near the display see account handles?**
   Leave contributors off unless the team permits that audience. Enabling built-in
   evidence makes the handles readable through the panel API even on a small screen.
2. **May this particular module and its hosting service receive those handles?**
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
same run. Keep handles out of diagnostics, history, logs and persistent caches.

Use only the selected workflow list entry. Show “Run actor” for actor.login and
“Triggering actor” for triggering_actor.login. Preserve bot handles and label both roles
even when the account matches. Never infer authorship, responsibility for failure or
a count of people. Defer [other providers](logs/remote-panels.md#2026-12-15--contributor-evidence-on-the-selected-run)
until an equally narrow role and permitted identifier are established. No extra fetch.

The only slot is named `contributors`. Construct a fresh value for both initial data
and every update. For example, two different accounts produce
`{"actor":"octo-bot[bot]","triggeringActor":"octo"}`. Each key holds a validated
GitHub login or null. Render handles as text. Reject email-like values, controls and
malformed handles independently. The host labels any missing role unavailable. With
neither role usable show “⚠ Contributors unavailable” and mount nothing. Never substitute
a display name, email, ID, avatar, commit or previous run. No provider objects, links,
timing, status, errors, board context or theme. Use empty config and no extra connect
origins. The module origin remains reachable under the existing CSP. No sign-in required.

### What stays on the board

Keep PipelinePanel in charge of status, checks, branch, timing, age, update health and
source action. Place the slot last in evidence with a visible host label identifying
external presentation and access to the plain role values on focus or tap. Give the
frame an accessible title. The module names the same roles and handles in visible
and accessible text. Follow [motion design](motion-design.md), including live reduced
motion. Use decorative shapes and neutral colors for accounts.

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
