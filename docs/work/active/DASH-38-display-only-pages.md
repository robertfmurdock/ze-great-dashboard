---

area: remote-panels
review: allowlist
---

# DASH-38 — Approve a publisher page without sharing board data

## Outcome

A team can put a weather display or a decorative application on its board.
The publisher can also show setup instructions before an account is connected
([#120](https://github.com/robertfmurdock/ze-great-dashboard/issues/120)).
No invented engineering signal, dummy endpoint or secret is needed.

## Trust boundary

The administrator approves the exact release and dedicated HTTPS origin.
The board author selects it. The publisher runs its own application and can
contact its own services. It can observe a browser visit and use its own
storage. Approval alone gives it no Dashboard readings, board configuration,
viewer identity or proxy access. Publicly reachable information remains public.

A future opt-in for selected board data needs a concrete use case and separate
owner review of recipient, fields, disclosure and withdrawal. Revisit
[reading grants](../archived/DASH-19-widget-reading-grants.md) then.
Do not add a general board export or infer data consent from page approval.

## Feature flow

Today the [binding](../../../packages/shared/src/widget-manifest.ts) requires
an endpoint and resource. The [allowlist](../../../packages/server/src/allowlist.ts)
derives page approval from a usable credentialed grant, and the
[session](../../../packages/client/src/widget-session.ts) sends the resource.
Define an explicit display-only choice across validation, approval, disclosure
and rendering. Keep existing credentialed installations fail-closed when their
bearer disappears. Never silently convert them to display-only pages.

```mermaid
flowchart LR
  Admin[Administrator approval] --> Match{Exact page and pin?}
  Board[Selected page] --> Match
  Match -->|No| Block[Explain refusal]
  Match -->|Yes| Verify[Browser checks policy, HTML and origin]
  Verify -->|Pass| Page[Publisher display]
  Page --> Weather[Publisher's weather service]
```

Keep publisher framing protections. A download digest cannot attest a later
navigation. Review whether a display needs a message channel at all. Show
load failures honestly without making decorative content look like a health
claim or treating the lack of polling as stale evidence.

## Evidence

- Use a controlled HTTPS weather page beside a real status panel. At compact
  and wall sizes verify both remain legible. The weather page works without a
  Dashboard exchange. Security details explain publisher control and no grants.
- Seed distinctive board, viewer and reading values. Inspect publisher requests,
  referrers and messages for leakage. Attempt a proxy call directly and from the
  frame. Observe refusal and zero proxy upstream traffic. Preserve a working
  credentialed fixture alongside it to expose accidental permission sharing.
- Vary pin, origin, policy bytes and approval individually from the accepted
  case. Verify the appropriate refusal before execution, including after
  withdrawal and reload. Check same-origin rejection and visible load failure.

## Plan

Agree the display declaration and administrator approval with RoB. Require
human allowlist review. Ship a packaged example, shared schema, runtime and
guides together behind `ENABLE_PRERELEASE_FEATURES=true`. With it off, reject
the declaration and prevent execution. With it on, prove the boundaries above.
No public proxy capability is required.
