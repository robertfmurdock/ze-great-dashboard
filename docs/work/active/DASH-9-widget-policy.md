---

area: remote-panels
review: design
---

# DASH-9 — Verify the widget author's policy before running their code

## Outcome

An operator approves a module and a specific security and privacy statement together.
A viewer can read the approved statement from Security details and distinguish the
author's claims from permissions enforced by the dashboard. The host keeps showing
its own evidence if either artifact fails. [Earlier widgets](../archived/DASH-6-remote-panel.md#result)
pinned only code. This card owns the shared [policy contract](../../remote-panel-design.md#pinned-author-policy)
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

[DASH-12](../archived/DASH-12-feature-incubation.md#delivery) moved widgets into
incubation. Use the shared switch and prerelease schema for policy verification.
Follow the [compatibility guidance](../../contributing.md#feature-incubation). Preserve all supported boards. No major release is authorized.

## Execution log

Whole-panel disclosure `[minor]` is available from Security on authenticated boards.
The [operator guide](../../board-configuration.md#operate-a-remote-panel) covers boards
without the dialog too. The flow above now applies with or without the dialog.

“Matches whole-panel deliveries and allowed connections even after a crash” compares
two sandboxed modules' requests with their entries in an authenticated session.
“Lists the module origin even without extra connections” covers access metadata
failure. Removing the implicit origin and echoing config each broke its assertion.
At 1280×720 the initial dialog hid Close below the fold. Its keyboard target now
sits beside the title and was visible there and at 3840×2160.

## Paired verification in incubation

The shared prerelease schema requires both pins. The packaged Lambda refuses v1
even with incubation enabled. “Refuses a module-only board from an older server”
checks the opposite direction. The [migration](../../board-configuration.md#enable-or-roll-back-widgets)
uses the published 0.35.0 example as representative evidence because no consumer
widget board was available. The built CLI rejected it at security_policy and accepted
the migrated copy. Each one-byte append in an isolated staging copy stopped packaging.

“Widget policy before module evaluation” covers a changed byte, denied CORS, redirect,
oversize, invalid text, stalled read and removal of either file on reload. “Host discloses
one byte changed” covers the independent module check. Skipping SRI exposed the module
evaluation marker for each changed artifact. The authenticated disclosure scenarios
exercise long inert statements and a changed live page, including a crashed widget.
The host keeps policy evidence separate from diagnostic reasons and connection permissions.

## Plan

After an authorized release, fetch the published release.yaml and both pinned files
from the exact package version. Compare digests and exercise the public pair in a
browser. Review the whole change before archiving. Keep incubation until explicit
owner review of the contract, off/on evidence and disclosure. [DASH-7](DASH-7-pipeline-contributors.md#plan)
can reuse the gate for the first slot.
