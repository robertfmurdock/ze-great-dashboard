---

area: remote-panels
review: design
---

# DASH-6 — Let a board render a whole panel from a pinned remote module

## Outcome

A board owner can point a panel at an independently hosted ES module, and the dashboard
renders it without a fork or rebuild. The host still says plainly when the module is
loading, broken, slow or unverified. A module author gets a documented contract they can
build against. The contract covers lifecycle, the pushed envelope, network reach, pinning
and failure behavior. Coupling is the motivating consumer, but what consumers build is
theirs. This card defines the API and proves it with fixture modules.

## Trust boundary

**Host frame.** The module runs in a sandboxed, opaque-origin frame. The frame loads a
bootstrap document the host serves, so the host owns its CSP. The frame gets no token, no
fetch helper and no access to host storage. The widget URL never enters the allowlist,
and the client stays free of environment values.

**Data.** The module gets data in two ways:

- **Host-pushed signal.** The host polls an existing signal and pushes its envelope over
  `postMessage`.
- **Widget-owned reads.** The module reads its own origin, plus any origins in an explicit
  `connect` list, which is empty by default.

The dashboard enforces that reach, but it does not vouch for a widget-owned reading. It
says so in the panel rather than presenting that reading with host authority. How a
module authenticates to its own origin is the module author's concern. The author guide
states what the frame does and doesn't provide.

**Host-owned honesty.** The host keeps the panel label, the status glyph and label, and its
stale, error and loading disclosure. A module that fails to load, throws, times out or
fails integrity leaves a host-owned failure with a glyph and label. It never leaves a blank
frame, and it never runs unverified code. Remote failure reaches diagnostics through the
panel's `DiagnosticSink` projection.

## Evidence

Run real browsers against the packaged server, with fixture modules served from a second
origin.

- **Contract.** A fixture module renders a pushed envelope and updates when the next poll
  arrives. A module listing its own origin in `connect` can read from it.
- **Load failures.** Each failing fixture must produce the matching host disclosure:
  - a module the second origin refuses through CORS;
  - a module that throws;
  - a module that stalls;
  - a module with one byte changed under its pinned hash.
- **Hostile fixture.** It paints "healthy" over an `error` envelope; host status must stay
  accurate. It reads host `localStorage`; the read must fail. It fetches an origin outside
  `connect`; the request must be refused.

Each of those checks needs a negative control. Loosen the sandbox, merge the CSP with the
host's, or drop integrity, and the check must fail on its own assertion. Validate the new
fields through the shared schema and the `validate` CLI. Test an accepted board, plus
near-miss boards with bad URLs, bad hashes and bad `connect` origins.

## Delivery

`[minor]`. Covers:

- the shared-schema fields;
- the panel registry entry;
- the host frame and pinning;
- a board guide section;
- a short widget-author guide that states the limits above.

Don't publish the fields until host and module behavior work together. Use native ESM,
iframes and `postMessage`, and justify any new dependency.

Needs the isolation, bootstrap-placement and pinning decisions recorded by
[DASH-2](DASH-2-remote-panel-design.md). It is unblocked once those are in the design doc.
[DASH-7](DASH-7-pipeline-contributors.md) needs the same host frame for slots, so
whichever card lands first delivers it.
