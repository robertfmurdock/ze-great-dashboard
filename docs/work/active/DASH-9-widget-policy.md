---

area: remote-panels
review: design
---

# DASH-9 — Verify the widget author's policy before running their code

## Outcome

An operator approves a module and a specific security and privacy statement together.
A viewer can read the approved statement from Security details and distinguish the
author's claims from permissions enforced by the dashboard. The host keeps showing
its own evidence if either artifact fails. [Current widgets](../archived/DASH-6-remote-panel.md#result)
pin only code. This card owns the shared [policy contract](../../remote-panel-design.md#pinned-author-policy)
and disclosure previously planned under DASH-7.

## Trust boundary

Evidence over assertion. Matching bytes prove which statement the operator approved.
They cannot prove compliance. No credentials, proxy fetch, new widget connection
permission or active policy content. The author can withdraw either file. Explain
the next-load limit and the cost of one bounded policy read per mount. Removing
the widget restores the built-in renderer.

## Feature flow

```mermaid
flowchart LR
  Author[Author publishes code and policy] --> Review[Operator reviews and pins both]
  Review --> Board[Shared board validation]
  Board --> Host[Dashboard verifies policy]
  Host -->|Verified text| Dialog[Security details where enabled]
  Host -->|Match| Frame[Sandbox verifies module]
  Frame -->|Match| Render[Run widget]
  Host -->|Failure| Warning[Host evidence and warning]
  Frame -->|Failure| Warning
```

## Evidence

- Serve the real packaged showcase and policy from a second origin. Observe module
  evaluation, the host reading and the verified statement. Change the live page after
  mount. Opening the dialog must still show the reviewed text. Use inert markup with
  a resource URL to detect execution or unintended requests.
- From that working pair, change one byte in each artifact separately. Also withdraw
  each in turn and reload after a successful mount. Exercise denied CORS, redirects,
  excessive size and timeout. Assert no module execution and a specific host warning
  beside the source status and link. Repeat policy rejection without the dialog.
  Skip each digest check separately to make the corresponding execution probe fail.
- On an authenticated board with two widgets compare each disclosure with delivered
  data categories and allowed origins. Cover failed mount, no widgets, missing policy
  evidence and another board. Preserve access policy and existing dialog visibility.
  Omit the implicit module origin with empty connect to break the origin assertion.
  Echo a config marker to break the value exclusion. Review laptop and wall layouts,
  keyboard access and long policy text.

## Delivery

Documentation and planning use `[none]`. Requiring a policy breaks existing widget
boards and falls under [breaking release rules](../../contributing.md). Resolve release
timing before shipping. This card gives no authorization for a major release.

## Plan

1. **Disclose existing whole-panel permissions** `[minor]`. Extend Security details
   and the board guide together using the [disclosure design](../../remote-panel-design.md#widget-disclosure-in-security-details).
   Prove the two-widget case above. Keep existing boards working and make no claim
   that a policy has been verified.
2. **Require the reviewed pair** `[major]`. First prove the browser path with the
   existing opaque frame and a credential-free policy read. Ship strict shared schema,
   validator, execution gate, verified text and author link together. Include the
   policy template, showcase policy, packaged pair, generated board, operator migration
   and rollback instructions. Reject missing pins through the built validator on a
   real current consumer widget board with an actionable error. Pass its migrated copy
   and show both in the guide. Verify a board without widgets remains valid.
   Check mixed client/server versions cannot silently skip enforcement. Prove each
   failure above, packaging refusal on stale pins and public readback after release.
   [DASH-7](DASH-7-pipeline-contributors.md#plan) reuses this for the first slot.
