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
  a private message port.
- **Widget-owned reads.** The module reads its own origin, plus any origins in an explicit
  `connect` list, which is empty by default.

The frame policy limits fetch destinations. The panel warns that the dashboard cannot
vouch for widget-owned readings. Module authors own authentication to their origins.
The author guide states what the frame does and doesn't provide.

**Host-owned honesty.** The host keeps the panel label, the status glyph and label, and its
stale, error and loading disclosure. A module that fails to load, throws, times out or
fails integrity leaves a host-owned failure with a glyph and label. It never leaves a blank
frame, and it never runs unverified code. Remote failure reaches diagnostics through the
panel's `DiagnosticSink` projection.

## Feature flow

A viewer sees the dashboard’s own reading beside a presentation chosen by the board owner.

```mermaid
flowchart TD
    Viewer[Release panel] --> Host[Host status and source]
    Viewer --> View[Unverified widget display]
    Host --> Poll[Existing signal poll]
    View --> Frame[Sandboxed frame]
    Frame -->|public reading via private port| Session[Host session]
    Session --> Poll
    Frame -->|policy and bootstrap| Server[Dashboard server]
    Frame -->|pinned module| CDN[Separate HTTPS origin]
    Session -->|URL, digest and origins| Board[Validated board]
```

Arrows trace each visible claim back to its dependencies. The module can also fetch
from permitted origins. The host cannot verify the module’s interpretation.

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

## Plan

Complete. The last step was the [public CDN check](../../test-architecture.md#verify-a-published-widget).
The slot remains a separate outcome under [DASH-7](../archived/DASH-7-pipeline-contributors.md).

## Execution log

- Retrospective from the delivery commits. `2557c30` delivered the host and isolated
  module together after [DASH-2](DASH-2-remote-panel-design.md) settled the whole-panel design.
- `a265b20` clarified the source of the reading and added the [author preview](../../widget-author.md#preview-a-release-change).
  A [compact layout miss](../../logs/remote-panels.md#test-miss-during-layout-review)
  showed that visible controls can still overlap.
- `44289a5` bundled the reviewed module and generated board in the client package.
  Extracted files left public delivery unproven.
- During DASH-8 the matching 0.35.0 tag made a live check possible.

## Result

Client 0.35.0 delivered the [release widget](../../../packages/client/README.md#optional-remote-widget).
On December 15, 2026 the pinned jsDelivr URL returned HTTP 200 without a redirect,
JavaScript, wildcard CORS and one-year immutable caching. Bytes matched the npm
tarball and showcase. With the extracted board on local port 3218, Chromium fetched
that URL, showed “✓ Value read” and displayed the endpoint’s TypeScript 7.0.2.
The next response repeated the value and observation time. The comparison changed
from “Published version” to “Same as last reading”. This establishes repeat delivery,
not a fresh upstream change. An independent author has yet to try the guide.

## Closeout review

### Component map

- The [registry](../../../packages/client/src/panel-registry.tsx#L85) selects the new
  [RemotePanel](../../../packages/client/src/RemotePanel.tsx) for configured scalar
  HTTP or pipeline panels. It keeps source evidence outside the frame and records
  bounded widget failures. [Polling](../../../packages/client/src/usePanelSignals.ts#L169)
  now surfaces a failed first request even without a prior confirmation.
- The new [session](../../../packages/client/src/widget-session.ts) transfers public
  config and the latest reading over a private port. It waits for acknowledgement,
  so a busy widget can skip intermediate readings. The [showcase](../../../examples/widgets/release.mjs)
  compares delivered values.
- The [frame route](../../../packages/server/src/app.ts#L162) serves a
  [restricted document](../../../packages/server/src/widget-frame.ts). Its
  [bootstrap](../../../packages/server/src/widget-bootstrap.ts) checks the digest on
  the same blob it imports. The [board schema](../../../packages/shared/src/board-config.ts#L171)
  constrains the policy inputs. The proxy gains no module fetch.
- [Packaging](../../../scripts/publish-packages.mjs#L133) checks the reviewed pin and
  writes the versioned module URL into the example board.

### Test walkthrough

A viewer can distinguish the current release from a change and tell whose evidence it is.

- [the pinned release showcase fits a compact panel after a version change](../../../e2e/remote-panel.spec.ts#L295)
  checks the new and previous values, host status and separated controls. The laptop
  and wall rows repeat the same task. [an unchanged poll clears the previous release comparison](../../../packages/client/test/release-widget.test.mjs#L10)
  catches a stale comparison on the next delivery.
- [a healthy claim cannot cover a failed signal](../../../e2e/remote-panel.spec.ts#L493)
  requires the misleading module and host warning together.
  [a missed pipeline poll keeps the failed status and discloses delayed updates](../../../e2e/remote-panel.spec.ts#L364)
  preserves prior evidence. [a failed first proxy request cannot leave a widget apparently loading forever](../../../packages/client/test/App.test.tsx#L323)
  has no prior evidence to preserve.
- [a stalled mount times out and leaves bounded failure evidence](../../../e2e/remote-panel.spec.ts#L463)
  checks both the alert and downloaded timeout event.
  [host discloses one byte changed](../../../e2e/remote-panel.spec.ts#L414) requires
  an integrity warning while the host still reports success for its own reading.
- [a module cannot read dashboard storage](../../../e2e/remote-panel.spec.ts#L513)
  observes a security error. [widget read from unlisted CORS-enabled origin](../../../e2e/remote-panel.spec.ts#L548)
  sees a blocked read and zero requests where the explicitly allowed row gets one.
  [Fault injections](../../logs/remote-panels.md#packaged-frame-evidence) exposed
  weakened isolation, skipped integrity and lost updates.
- [testWidgetValidation](../../../scripts/test-packaged-configuration.mjs#L10)
  accepts the example before changing one URL, pin or connection field at a time.
  The [tarball assertions](../../../scripts/published/client.test.mjs#L56) compare
  bytes, digest and versioned board. Only the live check above exercised public delivery.

### Whole-change review

DASH-8 traced all three slices. Keep the session and bootstrap separate. The session
owns host timeouts and delivery while the bootstrap must execute inside the restricted
document. The slot can reuse isolation but needs its own projection. Updated the
initiative and slot plan accordingly. Fetch restrictions cannot prevent every form of
data sharing, including frame navigation.

The Testmints review found distinct evidence for first failure, delayed updates and
a false claim. Combining them would obscure which reading the host can trust. The
[fixture](../../../e2e/remote-panel.spec.ts#L37) intercepts both signal and module,
which prompted the live check. Compared the earlier [layout findings](../../logs/remote-panels.md#2026-12-14--authoring-and-wall-readability)
with the live 1280 × 720 board. The value, host status and authority notice fit.
Changed-value and compact layout evidence still comes from controlled readings.
