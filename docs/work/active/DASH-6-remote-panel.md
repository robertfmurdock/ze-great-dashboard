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
theirs. This card defines the API and proves it with fixture modules. Its working-case
module is a showcase a prospective user can see on a real board. It is one of the two
independently hosted examples the [1.0 commitment](../../1.0-commitment.md) requires.

A prospective author can implement a useful display from the guide alone. A wall viewer
can distinguish the source reading from the module's interpretation at a glance. The
showcase should make an actual change between polls easier to see and avoid implying a
history the dashboard doesn't have.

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

- **Contract.** The showcase module renders a pushed envelope from an existing signal and
  updates when the next poll arrives. It's a believable whole-panel presentation, written
  only against the published contract, so it uses the API the way a real author would. A
  minimal module that lists its own origin in `connect` can read from it.
- **Authoring.** Exercise the guide in isolation with a fresh module and no private dashboard
  imports. Record any assumptions and where an independent author still needs to try it.
- **Legibility.** Inspect the working showcase at laptop, wall and compact panel sizes.
  Check that the current value, comparison, host status and authority disclosure fit.
  Preserve the distinction without motion or color. Exercise an ordinary unchanged poll
  so a past change cannot masquerade as a new one.
- **Maintenance.** Type-check the bootstrap as browser code. Keep the host in control of
  the exact script and CSP through development, container and Lambda delivery. A broken
  script hash must prevent the working example from mounting.
- **Load failures.** Each failing fixture must produce the matching host disclosure:
  - a module the second origin refuses through CORS;
  - a module that throws;
  - a module that stalls;
  - a module with one byte changed under its pinned hash.
- **Hostile fixture.** It paints "healthy" over an `error` envelope; host status must stay
  accurate. It reads host `localStorage`; the read must fail. It fetches an origin outside
  `connect`; the request must be refused.

Keep the failure and hostile modules tiny and single-purpose. The showcase must not double
as one of them. Each of those checks needs a negative control. Loosen the sandbox, merge the CSP with the
host's, or drop integrity, and the check must fail on its own assertion. Validate the new
fields through the shared schema and the `validate` CLI. Test an accepted board, plus
near-miss boards with bad URLs, bad hashes and bad `connect` origins.

## Delivery

`[minor]`. Covers:

- the shared-schema fields;
- the panel registry entry;
- the host frame and pinning;
- a board guide section;
- a short widget-author guide that states the limits above and points to the showcase
  source;
- the showcase, published to an origin separate from the dashboard client, with a board
  example that passes `validate`.

Don't publish the fields until host and module behavior work together. Use native ESM,
iframes and `postMessage`, and justify any new dependency.

The [DASH-2](DASH-2-remote-panel-design.md) whole-panel decisions are recorded.
[DASH-7](DASH-7-pipeline-contributors.md) needs the same host frame for slots, so
whichever card lands first delivers it.

## Result

The [design](../../remote-panel-design.md) keeps polling on the existing signal. Scalar HTTP
values and pipelines support the [widget contract](../../widget-author.md). The
[packaged browser scenarios](../../../e2e/remote-panel.spec.ts) use the
[example board](../../../boards/remote.yaml) and a separate HTTPS fixture origin.
The [typed bootstrap](../../../packages/server/src/widget-bootstrap.ts) runs in a host-served
document. The [author preview](../../widget-author.md#preview-a-release-change) exercises
changed, repeated and unavailable readings. See [discovery and controls](../../logs/remote-panels.md)
for the isolated authoring exercise, local Lambda checks and observed panel sizes.
An independent author has yet to try the guide.

The [client publication](../../../packages/client/README.md#optional-remote-widget) now
includes the reviewed module and a board pinned to the exact release on jsDelivr.
The [package smoke test](../../../scripts/test-published-packages.mjs) checks the extracted
files. Keep open until the first public release is verified. Follow the
[CDN verification procedure](../../test-architecture.md#verify-a-published-widget)
and record the version and browser result here.
