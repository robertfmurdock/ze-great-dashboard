---

area: remote-panels
review: design
---

# DASH-6 — Render a whole panel from a pinned remote module

## Outcome

A board owner can point a panel at an independently hosted ES module and see that
module render an existing signal. The board owner does not fork or rebuild anything. The
host still says plainly when the module is loading, broken or slow. This is the first work area
after [DASH-2](DASH-2-remote-panel-design.md). Reshape it if that design changes the
contract.

## Trust boundary

The module runs in a sandboxed, opaque-origin frame. The frame loads a bootstrap
document that the host serves, so the host owns its CSP. The host polls the signal and
pushes the envelope over `postMessage`. The frame gets no token, no fetch helper and no
access to host storage. Its network reach is its own origin plus an explicit `connect`
list, which is empty by default. The widget URL never enters the allowlist.

The host keeps the panel label, the status glyph and label, and its stale, error and
loading disclosure. A widget that fails to load, throws or times out leaves an explicit
host-owned failure with a glyph and label. It never leaves a blank frame. Remote failure
reaches diagnostics through the panel's `DiagnosticSink` projection. The bootstrap
document must keep the client free of environment values. Decide where it lives relative
to `ASSET_PATH` before building it.

## Evidence

Use a fixture widget served from a second origin through the packaged server in a real
browser. Exercise four scenarios:

- **Renders:** the widget renders the pushed envelope, and updates when the next poll
  arrives.
- **Fails:** with CORS denied, the module never loads; with the module throwing, it
  breaks. Each shows host failure disclosure.
- **Host chrome survives:** a hostile fixture that paints a full-panel "healthy" field
  still leaves host status chrome readable and accurate for an error envelope.
- **Isolated:** the same hostile fixture can't read host `localStorage`, and a fetch to an
  origin outside `connect` is refused.

Each check needs a negative control. Loosen the sandbox, or merge the CSP with the host
page's, and each check must fail on its own assertion. Validate the new config fields
through the shared schema, with accepted and near-miss cases.

## Delivery

`[minor]` once host and widget behavior work together through validated config. Do not
publish the config fields before then. Add the panel type through the panel registry
contract. Document the board fields alongside the change, and leave the authoring guide
to [DASH-13](DASH-13-widget-author-guide.md). Native ESM, iframes and `postMessage` only.
Justify any new dependency.
