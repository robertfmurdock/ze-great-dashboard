---

area: remote-panels
review: allowlist
---

# DASH-11 — Give a Coupling panel readable Coupling data

## Outcome

A board can show current Coupling pairing evidence for a party. The viewer can tell where
the reading came from, when it was observed, and whether it could be read at all. The
panel's presentation is owned by Coupling in [DASH-12](DASH-12-coupling-panel-example.md).

## Trust boundary

Coupling data is not a built-in signal today. [DASH-2](DASH-2-remote-panel-design.md)
decides which authority reads it.

- **Server-side Coupling source.** The proxy fetches Coupling. Credentials stay in the
  operator's environment through `token_env`. Every upstream rule lives in `allowlist.ts`.
  The host polls and pushes as with any signal.
- **Widget-owned access through `connect`.** The widget reaches Coupling from its own
  frame. That needs a working sign-in story inside an opaque-origin frame under default
  browser privacy settings. The host can't vouch for freshness, so the panel must say who
  observed the reading.

Whichever path is chosen, record why, and record what the operator must create, pay for
and rotate. A dashboard viewer must never receive a Coupling credential.

## Evidence

For a server source, replay captured Coupling responses through the panel route for four
cases:

- a current pairing;
- no current pairing;
- an unauthorized response;
- Coupling unavailable, which must be an `error` state, still HTTP 200.

Pair an accepted party with near-miss refusals, and show that each refusal makes no
upstream request. As a negative control, widen the party predicate; a near-miss test must
fail.

For widget-owned access, gather real-browser evidence of sign-in and refresh under
default privacy settings, and show disclosure when the session has expired. Where a real
Coupling session can't be reproduced, record that boundary.

## Delivery

`[minor]` for a new source type with shared-schema validation and consumer setup
documentation. Call out the allowlist change for human review. If the design picks
widget-owned access, this card shrinks to host-side `connect` validation and disclosure,
plus any Coupling-side changes tracked in Coupling.
