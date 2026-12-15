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
settled isolation, pinning and bootstrap placement for [DASH-6](../archived/DASH-6-remote-panel.md).
Use that implementation to evaluate the smaller region. Record which contributor fields
may cross it, how privacy is preserved and how a failed slot leaves the pipeline readable.
These decisions gate only the [DASH-7 slot](DASH-7-pipeline-contributors.md#plan).
