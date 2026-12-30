# Widgets inside build panels

[Selected build readings](work/archived/DASH-158-build-widget-readings.md)
are available in [preview](board-configuration.md#show-a-selected-build-reading).
The [original names slot](remote-panel-design.md#pipeline-contributors-slot),
[independent requests](work/archived/DASH-159-build-widget-requests.md)
and [contributor transfers](board-configuration.md#approve-contributor-names-for-a-service)
are also in preview. Each requires [approval for its board and panel](board-configuration.md#approve-an-embedded-widget).

[DASH-160](work/archived/DASH-160-build-panel-blocks.md#result) recommends
ordinary build blocks. Keep one external block in the first experiment.
Allow it to share a line only where both groups retain their evidence.
The [measurements](logs/shape-adaptive-panels-log.md#2026-12-28--build-panel-blocks)
explain why a fitting outer row alone is insufficient.

## One area inside a build

Let the board author give **one block in the build panel** to an
external presenter. Start with a single area so viewers can associate one
external label, one disclosure and one failure with the right frame.
The panel still works when the publisher goes away. The widget owns the
pixels inside the area, including typography, artwork and interaction.
It cannot replace the status, timestamps, source, warnings or accessible
built-in detail. A full panel remains a better choice for a chart or
interactive workflow that must always have space.

Imagine the checkout build on the wall. Under the elapsed time, the team
could show a decorated crew, a visualization of selected check results,
or the latest checkout incidents. Only the first two describe this build.
“3 incidents” must never imply that the run caused them.

### What the board author chooses

All choices use the preview schema. Each binding below stands for an existing pinned object.

```yaml
# Inside a pipeline-status panel with contributors enabled
detail_widget:
  reading: contributors
  module: <pinned module and policy>
```

```yaml
# Inside a pipeline-status panel with GitHub checks selected
detail_widget:
  reading: check-progress
  module: <pinned module and policy>
```

```yaml
# Independent of the pipeline source
detail_widget:
  label: Checkout incidents
  request: <manifest, integrity, endpoint and resource>
```

```yaml
# Author and co-author names plus the approved service
detail_widget:
  label: Crew artwork
  transfer: contributors-v1
  request: <manifest, integrity, endpoint and resource>
```

For [commit evidence](board-configuration.md#choose-head-commit-fields),
use a bounded field list in `reading` or `transfer`. Keep the names-only
strings for existing modules. Review each new field before admitting it.
Avoid arbitrary paths into the client model.
For example, a GitHub check contains a provider, URL and free text.
A count does not need them. If a later visualization needs summaries,
review that disclosure explicitly. The existing whole-panel renderer
remains the choice for a full signal envelope.

Use a strict choice of reading with module **or** request. Reject a
mixture, standalone page, second slot, conflicting whole-panel renderer,
unsupported source or missing prerequisite during validation. Selecting
a widget must never turn on contributor collection, extra checks or
another poll. Keep the same `contributors_widget` YAML, bytes and
fallback. Require an explicit grant even for public names. Reuse its implementation for the
equivalent names-only choice. No automatic conversion to a wider grant.
Removing the entry restores the ordinary panel. Revoke grants separately.

## What fits

[Preview placement](board-configuration.md#place-a-build-detail-beside-status)
lets the board try a second column. The panel reserves native status,
wrapping facts and the start of the check report. Each block declares its
minimum in CSS. The panel checks the resulting overflow before
startup. Use a full row if either side loses evidence. Keep one
frame mounted across reflow. The status can independently take over the
native contributor action. When both options are selected and a transfer
cannot fit either full layout, try a compact frame in the status row.
Keep the title and facts full width and reserve a footer for exchange
health and Details. Give [checks](work/archived/DASH-176-compact-build-checks.md#feature-flow)
the remaining height at full width. Keep their scroll position across
layout trials and require the context and first result to fit.
Neither choice changes a permission.
See the [comparison](logs/shape-adaptive-panels-log.md#2026-12-29--sharing-space-with-build-status).

Use the same layout rules with different space requirements.
[Browser measurements](logs/remote-panels.md#2026-12-28--can-the-same-build-row-carry-both-kinds-of-widget)
show why. The laptop displayed the whole crew, yet the warning and
Details button left just 14 px for an incident reading in the same row.

- **Build reading.** Start with the existing compact row, external label
  and accessible frame title. Try a taller allocation for detailed art
  on roomy boards. Let the publisher adapt to its viewport. Show the
  native detail alone when space runs out. Never resize the panel based
  on a publisher's claimed dimensions.
- **Independent API.** Reserve a separate host line for external source,
  waiting, response age, failure or staleness and keyboard Details.
  Measure the remaining frame rectangle against the worst warning,
  neighboring evidence and clipping ancestors before mounting. Stack the host evidence above the frame. Keep the frame stable across ordinary label
  changes. If it cannot fit, show “Checkout incidents unavailable —
  needs more space” through a visible host warning with accessible
  detail. Do not start hidden work. On loss of fit, return focus to a
  stable host control, close the session and abort pending work. Explain
  that remount can repeat a request. Where even the warning cannot fit,
  use the board warning surface and recommend a separate panel.

A separate grid panel already solves independent sizing. It cannot keep
the reading inside the build when the board rearranges. A second grid
entry pointing at the build would also need rules for orphaned targets,
order and duplicate instances. Try local configuration first. Keep the
existing one-widget-per-panel accounting for diagnostics and grants.

## What crosses the frame

### A presentation of build evidence

Follow the [reading grant](../packages/server/src/allowlist.ts#L244)
through the [poll](../packages/client/src/useWidgetReadings.ts) to the
[build view](../packages/client/src/PipelinePanel.tsx#L265). Bind the
board key, panel ID, specific projection and version, source, selectors,
code and policy. Keep whole-panel grants unchanged. Check the server binding before
any delivery, including subsequent polls. Strip new bindings for clients
without the required protocol. Revoke before parsing an untrusted reply.
A denied or obsolete widget must leave the native panel usable.

Use the existing push author experience, with empty config and no request
capability. Deliver a fresh, explicitly constructed value at mount and
on updates. For the crew preserve ordered names, repeats and roles.
Decoration can map those names to local artwork without new identifiers.
For a second example try “2 of 3 selected checks finished”. Count completed
checks including failures. Never label completion as success. Require an
unambiguous, complete match for each selection against the current commit.
Suppress counts on missing, duplicated, truncated, ambiguous or errored
evidence, even while the native UI defers a missing-check warning.
Keep the checks' own observation time visible outside the frame.
[Check summaries](../packages/client/src/GithubChecks.tsx#L58) describe
progress _inside_ a check. Transmitting that text is a different choice.

Make the embedded update rule explicit in the session and bootstrap.
Only legacy slots select this behavior by the presence of `author`. Preserve the
old protocol for old clients and ordinary whole views. Hide a superseded
reading immediately, retain only the latest pending update, require a
subscriber on change and reveal only on the latest acknowledgment.
Withdraw on delayed, rejected or invalid input. Never let an old promise
revive the frame. Equal output cannot establish permission or run identity.
To avoid the [blink on refresh](work/archived/DASH-144-credit-refresh.md),
the [contributor session](work/archived/DASH-172-steady-credits.md) compares
the next credits with the latest accepted list, including any pending change.
An equal list leaves the current visibility and acknowledgment deadline alone.

### An independent reading from the widget's own API

Reuse the [request author contract](widget-author.md#request-data-on-demand).
The module receives null data, its public resource, request and motion
support. No implicit branch, run ID, names or callbacks carrying build
data. The author builds the body, schedules refresh, interprets the full
JSON and shows domain errors. The host shows transport evidence and the
last response age even on a subsequent failure. The [existing session](../packages/client/src/WidgetRequestPanel.tsx#L142)
marks exchanges stale after two minutes. A fresh response may still
contain errors. Never recolor the build based on this exchange.

The [build frame](../packages/client/src/PipelinePanel.tsx#L40) keeps the
same request session across build polls, run changes and source failures.
[Space measurement](../packages/client/src/BuildRequest.tsx) starts after
the first build observation or transport failure. A busy build can take
back the space. [The example](../boards/build-incidents.yaml) reserves
ten grid rows to give the module room even with a running field.
Close on replacement or lost eligibility. Suppress late results and clear
old age and error state. No refresh just because the build was polled.

Reuse the existing board and panel POST route. In
[allowlist.ts](../packages/server/src/allowlist.ts#L293) resolve the
explicit nested binding independently of native read operations. A
pipeline type alone must never authorize an exchange. Match the board
key and panel ID alongside the exact manifest, endpoint and resource.
Keep the same viewer checks and explicit anonymous or dedicated bearer
choice. Require one unambiguous approval per call.
The browser verifies code. Any authorized viewer can submit another body.
Only the service or gateway enforces what the credential can do.

Use a [request module](board-configuration.md#show-an-independent-request-inside-a-build). Preserve native imports,
direct publisher hosting, code and policy checks and separate image
approvals. A publisher page is a distinct trust decision. Its deployers
control navigation, dependencies, storage and networking. A digest checks
one download. Require the dedicated origin, pinned release, sender window
and origin checks before considering page parity. A display-only page
gets no channel. Never infer one permission from the other.

## What the operator reviews

- Show the area, publisher, policy, exact data, request destination,
  image permissions and denial in Security details where available.
  Keep source and resource inspectable on public boards. A publisher
  can share received data. An approved image URL can carry it too.
  Use bounded diagnostics without names, bodies, tokens or response text.
- A new package needs its own approval. Keep the manual board and grant
  pair available for rollback. Existing delegated release decisions
  do not expand to a new data scope. The administrator chooses which
  panels may host the widget. The board owner controls layout within each
  approved panel. Another board or panel needs its own grant even under
  the same viewer policy. A panel ID cannot establish the [audience](remote-panels-initiative.md#independent-board-audiences).
- Independent grants never imply the [combined transfer](#when-one-module-needs-both).
- Reuse the existing preview switch, schemas and release gates. Give
  publishers a small fixture with compact, roomy, unavailable and paused
  states. Check the actual frame, live reduced motion, keyboard focus and
  source link. A ready signal proves neither visible text nor truth.
  Make the built-in view useful without the extension.

## When one module needs both

[The crew experiment](work/archived/DASH-163-combined-widget-access.md)
drew different art for two authors after one catalogue lookup. A bundled
theme needs no request capability at all. Names can personalize a display
but cannot establish identity. Do not add an identifier for this example.

For changing artwork, use a **transfer** in the same
block. One pinned request module receives the existing names projection
and writes its own request. A page gives its deployers broader control of
navigation and sharing. Keep transfers module-only. Never combine a
reading and a request by matching two independent approvals.

### One approval for the transfer

Use one strict server grant containing the board key, panel ID, exact existing source and
pipeline selectors, a field list or the original names-only projection, request manifest
pin (including code and policy), endpoint, resource and explicit anonymous
or dedicated bearer choice. The administrator reviews this tuple even
when both inputs are public. Keep secrets separate and preserve viewer
approval. The board only selects an approved binding.

Derive a single effective permission in the allowlist. Use its public
binding for reading admission, each poll, each POST and Security details.
Include the reading scope in stale-client comparisons so a source change
cannot silently reuse the old endpoint binding. Refuse ambiguous matches
and missing credentials. A combined grant cannot authorize another mode.
A new package or expanded projection needs a new approval.

Apply the [image rules](board-configuration.md#approve-external-images)
to that same grant. A provider can receive both the selected build fields
and service data in URLs. Use the exact transfer approval to select each
frame's image policy. Keep image permission independent of the service
and subscription so two builds can share data without sharing recipients.

[Shared polling](board-configuration.md#share-scheduled-reads) requires
explicit opt-in on every participating grant. Bind the group to every
member's current approval so a changed source invalidates the old group.
When a frame leaves, other subscribers keep their schedule. The next
read must use a remaining subscriber's own transfer approval.

Tell the operator and viewer which fields the publisher can receive,
that it may send them to the named endpoint and that it gets the full
JSON reply. Display the resource, source, package, policy, other network
recipients and both build and exchange freshness. A public theme request
without names is a publisher choice. The server cannot ensure it stays
that way. An authorized viewer can send any permitted body directly.
Revoking approval cannot recall prior requests or data.

### Keep artwork with its crew

Use a host-only session key for the approved binding, selected run,
commit and ordered names. Validate permission, completeness, freshness
and fit **before** comparing. Skip repeated delivery for unchanged input
on the same run. Let the publisher refresh artwork independently. Close
on lost eligibility or unknown run identity. On a changed key use a new
frame and port, abort old work and clear exchange age and errors. A fresh
mount costs another lookup and can lose interaction state. It also keeps
an old callback from repainting new credits even with identical names.
No run identifiers need to reach the module. Ordinary request-only
widgets should continue across runs.

The [packaged example](work/archived/DASH-164-crew-artwork-service.md)
checks server enforcement and late replies with controlled services.
See [operator setup](board-configuration.md#approve-contributor-names-for-a-service)
and [module behavior](widget-author.md#look-up-artwork-for-the-current-crew).
