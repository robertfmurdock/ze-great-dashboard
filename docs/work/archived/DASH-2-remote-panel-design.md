---

area: remote-panels
review: design
---

# DASH-2 — Decide what a remote renderer can see and control

## Outcome

Give a board owner enough information to decide whether to trust an independently hosted
Coupling panel or a contributors slot. Give implementers a delivery plan for both shapes.
This is [design and discovery](../../remote-panels-initiative.md#incremental-delivery).

## Trust boundary

A broken slot must leave the pipeline readable. A broken whole panel must leave an explicit
host-owned failure with a glyph and label. Decide which public data each renderer needs,
who may fetch it, and how the operator pins and replaces code without rebuilding the client.
Resolve contributor privacy, and what the frame provides to a module that signs in to its own
origin, before proposing any new authority. A consumer-specific server source is out of scope.

## Evidence

In real browsers, start with a working pinned module in an opaque-origin frame. Deny CORS
for the same module and distinguish a failed load from a successful empty render. Measure
both layouts at laptop and wall sizes. Compare widget-origin sign-in with embedded access
under default privacy settings. Record browser conditions, observations and limits.

For the delivery plan, specify how to catch a frame that can read host storage, reach an
unapproved origin or hide the host's failure disclosure. Identify which assumptions the
spikes actually tested and which remain open.

## Delivery

`[none]` for design and disposable experiments. Resolve or explicitly defer each
[design tension](../../remote-panels-initiative.md#tensions-to-resolve), update the widget
design and replace provisional work areas with shippable slices, each with acceptance
criteria, a release marker and negative controls. No public configuration or proxy change
here. Flag any later allowlist change for human review.

## Whole-panel decisions

The [renderer design](../../remote-panel-design.md) and [browser observations](../../logs/remote-panels.md)
settled isolation, pinning and bootstrap placement for [DASH-6](DASH-6-remote-panel.md).

## Result

**2026-12-15 clarification after closeout.** Rob meant the commit author and
`Co-authored-by` trailers. This supersedes the account-role choice below.
[Workflow list evidence](../../logs/remote-panels.md#2026-12-15--commit-attribution)
supports the [revised projection](../../remote-panel-design.md#what-crosses-the-boundary)
without changing frame authority. The original investigation follows.

Design complete. [DASH-7](../archived/DASH-7-pipeline-contributors.md#plan) can proceed
with opt-in GitHub account roles and then the separately approved slot. No public
schema, proxy or renderer changed here. The second hosted example remains unshipped.

## Closeout review

### Component map

A board owner chooses who can read the data. The [whole-panel path](DASH-6-remote-panel.md#component-map)
delivered in `2557c30` pushes a reading to a pinned module. For the
[planned slot](../../remote-panel-design.md#pipeline-contributors-slot), the adapter
will select account roles, PipelinePanel will retain plain evidence and only a fresh
projection will enter the session. The same frame policy applies without extra origins.

### Evidence walkthrough

- Can a module load and sign in? The [two-engine probe](../../logs/remote-panels.md#2026-12-14--whole-panel-isolation-spike)
  observed cookie headers in both contexts under interception. Provider acceptance and
  ordinary tracking protection remain unproven. Offer no host login relay or guarantee.
- Can failure look healthy? In [host discloses ${scenario.name}](../../../e2e/remote-panel.spec.ts#L435)
  the denied CORS and empty render rows require distinct alerts alongside the source
  reading. [a healthy claim cannot cover a failed signal](../../../e2e/remote-panel.spec.ts#L493)
  checks the opposite direction. [a module cannot read dashboard storage](../../../e2e/remote-panel.spec.ts#L513)
  and [widget read from ${scenario.name}](../../../e2e/remote-panel.spec.ts#L548)
  distinguish SecurityError and zero unlisted requests from successful allowed reads.
  [Earlier fault injections](../../logs/remote-panels.md#packaged-frame-evidence)
  broke these assertions. These are whole-panel tests.
- Which data and dimensions transfer? [List observations](../../logs/remote-panels.md#2026-12-15--contributor-evidence-on-the-selected-run)
  support GitHub roles only. [Pipeline measurements](../../logs/remote-panels.md#2026-12-15--slot-fit-inside-pipelinepanel)
  support bounded reuse with a compact fallback. Simulated replacement establishes
  space for a notice only. DASH-7 must exercise actual failure and accessibility.

### Whole-change review

The registry chooses one renderer. Enriching a replacement panel could therefore send
handles through the existing full-envelope path. Require mutually exclusive options
and server-side omission. Reviewing the browser assertions separately showed that ready
only establishes nonempty content at acknowledgement. Keep plain detail outside the
frame and test clipping and overlap independently. No remaining design prerequisite.
