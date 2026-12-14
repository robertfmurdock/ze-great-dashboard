---

area: remote-panels
review: allowlist
---

# DASH-6 — Show a team's current pairing from a panel Coupling hosts

## Outcome

A team that uses Coupling can see its current pairing on the wall. The panel's
presentation is built, versioned and hosted by Coupling, and adding or updating it needs
no fork or rebuild of the dashboard. Along the way, any board owner gains a whole remote
panel: a pinned module that renders an existing signal. That counts as one of the two
independently hosted examples required by the [1.0 commitment](../../1.0-commitment.md).

## Trust boundary

**Host frame.** The module runs in a sandboxed, opaque-origin frame. The frame loads a
bootstrap document the host serves, so the host owns its CSP. Data is pushed in over
`postMessage`. The frame gets no token, no fetch helper and no host storage. Its network
reach is its own origin plus an explicit `connect` list, which is empty by default. The
widget URL never enters the allowlist. The client stays free of environment values.

**Host-owned honesty.** The host keeps the panel label, the status glyph and label, and its
stale, error and loading disclosure. A module that fails to load, throws, times out or
fails integrity leaves a host-owned failure with a glyph and label. It never leaves a blank
frame, and it never runs unverified code. Remote failure reaches diagnostics through the
panel's `DiagnosticSink` projection.

**Coupling authority.** Either the proxy reads Coupling through a new server-side source,
using an operator-held `token_env` credential and rules in `allowlist.ts`. Or the module
reads Coupling itself through `connect`, which needs a sign-in that works inside an
opaque-origin frame under default browser privacy settings. A dashboard viewer must never
receive a Coupling credential. Pairing names on a wall are personal data. The operator can
leave by removing the panel.

## Evidence

Use real browsers against the packaged server, with modules served from a second origin.

- **Frame runtime.** A fixture module renders a pushed envelope and updates when the next
  poll arrives.
- **Load failures.** A CORS-denied module, a throwing module, a slow module and a module
  with one byte changed under its pinned hash each produce the matching host disclosure.
- **Hostile fixture.** It paints "healthy" over an `error` envelope, which must leave host
  status accurate. It tries to read host `localStorage`, which must fail. It fetches outside
  `connect`, which must be refused.

Give each of those a negative control: loosen the sandbox, merge the CSP with the host's,
or drop integrity, and the check must fail on its own assertion.

- **Coupling source.** Replay captured Coupling readings through the panel route: a current
  pairing, no pairing, unauthorized, and unavailable. Unavailable must be an `error` state,
  still HTTP 200. Pair an accepted party with near-miss refusals, and show that each refusal
  makes no upstream request. Widen the party predicate as the negative control.
- **Widget-owned access instead.** Record real-browser sign-in and expiry behavior under
  default privacy settings, and name what couldn't be reproduced.

## Delivery

Each slice ships on its own and stays useful if work stops after it.

1. **Whole remote panel for an existing signal.** `[minor]`. Covers the shared-schema fields,
   the panel registry entry, the host frame and pinning, a board guide section and a short
   widget-authoring guide that includes the limits above.
2. **Coupling data authority.** `[minor]`. Call out the allowlist change for human review.
   If widget-owned access wins, this shrinks to `connect` validation and disclosure.
3. **Coupling-hosted module.** `[none]` here. Release it from Coupling's repository, then add
   a board example that passes `validate` and link it from the guide.

Slice 1 needs the isolation and bootstrap-placement decisions recorded by
[DASH-2](DASH-2-remote-panel-design.md). Slice 2 needs DASH-2's Coupling-authority
decision. Each slice is unblocked once its decision is in the design doc.
[DASH-7](DASH-7-pipeline-contributors.md) may deliver the host frame first; if so, reuse
it.
