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
oversize, invalid text, stalled read and removal of either file on reload. “Refuses execution
after one byte changed” covers the independent module check. Skipping SRI exposed the module
evaluation marker for each changed artifact. The authenticated disclosure scenarios
exercise long inert statements and a changed live page, including a crashed widget.
The host keeps policy evidence separate from diagnostic reasons and connection permissions.

## Closeout review

### Component map

1. **Review and pin.** [Package staging](../../../scripts/publish-packages.mjs#L124)
   compares both files to the reviewed board and emits versioned URLs. The
   [prerelease schema](../../../packages/shared/src/board-config.ts#L205) requires
   both pins. The operator still approves the author and connection origins.
2. **Verify and run.** [RemotePanel](../../../packages/client/src/RemotePanel.tsx#L26)
   gives the [session](../../../packages/client/src/widget-session.ts#L29) a frame
   and the latest envelope. The [policy reader](../../../packages/client/src/widget-policy.ts#L6)
   checks bounded bytes before the session starts v2. The [sandbox](../../../packages/server/src/widget-bootstrap.ts#L10)
   verifies the module before import. Neither fetch goes through the dashboard proxy.
3. **Disclose.** The session emits one [observation](../../../packages/client/src/widget-session.ts#L20).
   RemotePanel keeps source evidence visible and reports only failure reasons to diagnostics.
   [Security details](../../../packages/client/src/widget-presentation.tsx#L55)
   uses that same observation, [keyed by mounted panel](../../../packages/client/src/useWidgetEvidence.ts#L5),
   alongside the configured permissions. Verified text survives a module crash.

### Test walkthrough

- **Review and pin.** [requires a policy for a module-only board](../../../packages/shared/test/config/widget.test.ts#L40)
  removes the policy from an accepted example. The [built validator](../../../scripts/test-packaged-configuration.mjs#L32)
  must explain the repair. [Tarball checks](../../../scripts/published/client.test.mjs#L56)
  compare generated URLs and digests with the reviewed pair.
- **Verify and run.** [the packaged release board renders its reading and discloses the pinned author statement](../../../e2e/oidc-session.spec.ts#L540)
  serves the extracted board, module and statement through controlled routes in an
  authenticated browser. Substituting a different ready statement broke exact text comparison.
  This verifies the local tarball. See Result for public delivery.
- **Refuse unsafe startup.** [changed byte](../../../e2e/remote-panel.spec.ts#L79)
  and [refuses execution after one byte changed](../../../e2e/remote-panel.spec.ts#L420)
  check the policy and module independently. [withdrawn policy stops the next mount](../../../e2e/remote-panel.spec.ts#L140)
  and its module row start from visible output, reload and require silence from the
  evaluation probe, a warning, source status and link. [host discloses throw after evaluation](../../../e2e/remote-panel.spec.ts#L438)
  and the empty render row require the marker once.
- **Disclose.** [matches whole-panel deliveries and allowed connections even after a crash at 1280px](../../../e2e/oidc-session.spec.ts#L531)
  and the 3840px row compare actual deliveries, allowed origins and inert text after
  the live policy changes. Dropping the statement on failure broke the crashed entry.
  [a replacement board reusing a panel ID cannot inherit the prior statement](../../../packages/client/test/SecurityDetails.test.tsx#L15)
  caught a temporary lookup by ID.

### Whole-change review

**Production design.** The first implementation split state and policy in React
and reconstructed evidence for the dialog. The session now owns that decision.
A ready observation requires a statement. Separate host and sandbox checks preserve
independent enforcement. The [contributors slot](DASH-7-pipeline-contributors.md#result) now shares the
session and supplies only complete names.

**Test clarity.** One table asserted silence even for renderers that had to run.
Splitting the cases made both outcomes observable. The packaged example now connects
the release and browser checks. The existing [showcase layout cases](../../../e2e/remote-panel.spec.ts#L292)
cover compact, laptop and wall sizing. This refactor changes no styling and adds
no new visual baseline.

The change meets the operator-control and evidence objectives in incubation.
Public verification found a development-only serialization failure shared by
both views. [The frame served through tsx mounts the pinned release module](../../../e2e/remote-panel.spec.ts#L594)
now tests the development response in Chromium. Both delivery paths use the
same explicit bootstrap inputs. No new gate or transport was needed.

## Result

On December 16, 2026, Chromium loaded the [0.37.0 release board](https://cdn.jsdelivr.net/npm/@continuous-excellence/ze-great-dashboard-client@0.37.0/widgets/release.yaml)
and its code and policy from verified public bytes. The host reported a successful
read, and the module displayed TypeScript 7.0.2 followed by “Same as last reading”.
[Public verification](../../logs/remote-panels.md#2026-12-16--public-widget-delivery)
also covers the slot. Authenticated disclosure remains controlled browser evidence.

## Plan

Complete in incubation. Keep the switch and both pins pending explicit owner
review of the contract, disclosure and off/on evidence.
