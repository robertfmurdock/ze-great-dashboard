# Remote panels initiative

**Status: design not started.** This is a working engineering plan, not a supported configuration
contract. The first slice is design work. It ends by rewriting the delivery plan below into
concrete, independently shippable implementation slices. Record consequential discoveries and
changes of direction in `docs/logs/` as slices are completed. Update this plan and
[implementation status](implementation-status.md) to reflect current reality.

Track the first decision in [DASH-2](work/active/DASH-2-remote-panel-design.md).

## Outcome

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

### Coupling data

Coupling needs data that is not a built-in signal. The sketch treats a widget as a renderer for an
existing signal and leaves source extensibility open. Decide whether the Coupling panel gets:

- a new server-side Coupling source and adapter, which is allowlist work needing human review;
- widget-owned network access through `connect`;
- something else.

Then decide how authentication works. A sandboxed, opaque-origin iframe on a `security: required`
board has no host token. Browser privacy policy may block third-party cookies or sessions for the
widget's own origin. Verify that against real browsers rather than assuming it.

### Slots

The sketch does not cover slots. Define:

- which built-in panels expose slots, with their names and sizing contract;
- what data a slot receives (a projection of the host panel's envelope, not the whole envelope);
- how a slot fails without degrading its host panel;
- whether slots also need iframe isolation. One iframe per slot per panel affects layout, motion and
  cost.

### Contributor data

The pipeline envelope does not carry contributors today, so the slot example needs adapter
enrichment, such as commit authors or actors for each provider. Decide which of that data is public
evidence and which is personal data. Avatars bring in external image origins under CSP.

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
   - the data-source answer for Coupling;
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

2. **Provisional implementation cards**, to be confirmed or reshaped by DASH-2. Dependency
   order:
   - [DASH-6](work/active/DASH-6-remote-panel-frame.md): the host frame and bootstrap runtime,
     and the whole-panel contract with host-owned failure disclosure.
   - [DASH-7](work/active/DASH-7-remote-module-integrity.md): pinning widget code by content.
   - [DASH-8](work/active/DASH-8-pipeline-panel-slot.md): the slot contract on the pipeline
     panel.
   - [DASH-9](work/active/DASH-9-pipeline-contributors.md): contributor evidence in pipeline
     envelopes; may need allowlist review.
   - [DASH-10](work/active/DASH-10-contributors-slot-example.md): an independently hosted
     contributors slot example.
   - [DASH-11](work/active/DASH-11-coupling-data-authority.md): the authority for Coupling data;
     allowlist review if it becomes a server source.
   - [DASH-12](work/active/DASH-12-coupling-panel-example.md): a Coupling panel from a module
     Coupling hosts.
   - [DASH-13](work/active/DASH-13-widget-author-guide.md): the widget author guide.

   DASH-10 and DASH-12 are the two independently hosted examples the 1.0 commitment requires.

Each slice must leave the product and its published configuration coherent and pass
`npm run check`. Do not expose a configuration option before its host and widget behavior work
together.
