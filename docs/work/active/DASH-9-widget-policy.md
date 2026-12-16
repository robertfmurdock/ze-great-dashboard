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

[DASH-12](DASH-12-feature-incubation.md#delivery) owns the initial move of published
widgets into incubation. Wait until default validation and execution exclude widgets
and the compatibility guidance is in place. Then change the incubating contract
under those rules. Preserve all supported boards. No major release is authorized.

## Execution log

Whole-panel disclosure `[minor]` is available from Security on authenticated boards.
The [operator guide](../../board-configuration.md#operate-a-remote-panel) covers boards
without the dialog too. The flow above still describes the planned verification gate.

“Matches whole-panel deliveries and allowed connections even after a crash” compares
two sandboxed modules' requests with their entries in an authenticated session.
“Lists the module origin even without extra connections” covers access metadata
failure. Removing the implicit origin and echoing config each broke its assertion.
At 1280×720 the initial dialog hid Close below the fold. Its keyboard target now
sits beside the title and was visible there and at 3840×2160. Long verified text
and withdrawal still need the paired artifacts.

## Plan

1. **Require the reviewed pair inside incubation**. First prove the browser path with the
   existing opaque frame and a credential-free policy read. Ship strict shared schema,
   validator, execution gate, verified text and author link together. Include the
   policy template, showcase policy, packaged pair, generated board, operator migration
   and rollback instructions. Reject missing pins through the built validator on a
   current widget board with an actionable error. Follow DASH-12’s migration guidance
   if there is no consumer board. Pass the migrated copy
   and show both in the guide. Verify a board without widgets remains valid.
   Check mixed client/server versions cannot silently skip enforcement. Prove each
   failure above, packaging refusal on stale pins and public readback after release.
   [DASH-7](DASH-7-pipeline-contributors.md#plan) reuses this for the first slot.
