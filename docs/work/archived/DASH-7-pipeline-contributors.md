---

area: remote-panels
review: allowlist
---

# DASH-7 — Show who contributed to a pipeline run, in a way a team can make its own

## Outcome

A viewer can see the author and credited co-authors of the selected run’s head commit. A team can then replace
that plain display with its own independently hosted component inside the ordinary
pipeline panel, without losing the panel's status or timing. A playful contributors
component shows this off. It is the slot's working-case module and one of the two
independently hosted examples the [1.0 commitment](../../1.0-commitment.md) requires.
Built-in GitHub detail is available. The optional remote slot is in incubation.

## Feature flow

Board owner opts in → client requests names → selected run → SHA-matched head commit →
uncached panel response → built-in detail. With incubation enabled and separate
`contributors_widget` consent → complete current names and room for a row →
verified statement → sandboxed frame → verified module → names-only updates. The host keeps pipeline evidence and
plain detail available throughout. [DASH-2](../archived/DASH-2-remote-panel-design.md#result)
settled the [privacy, layout and failure rules](../../remote-panel-design.md#pipeline-contributors-slot).

## Trust boundary

Commit attribution is self-reported. Never infer authorship from the person who
started a run or claim coverage of earlier commits. Board viewers and remote code
need separate opt-ins. Omit contributor data by default. Keep messages and raw trailers server-side.
Omit identifiers, including hashes that could enable correlation. No avatars or extra provider calls.
[GitHub list observations](../../logs/remote-panels.md#2026-12-15--commit-attribution)
support this first slice. GitLab and Azure need separate evidence beyond their SHAs.
Any future allowlist change requires human review and measured cost, with accepted and
near-miss route cases proving zero upstream calls on refusal.

## Execution log

Built-in GitHub evidence `[minor]` uses the existing workflow list. See the
[board guide](../../board-configuration.md#head-commit-names-on-github-actions) and
[diagnostics finding](../../logs/remote-panels.md#2026-12-15--head-commit-disclosure).
DASH-9 now verifies the pair and discloses whole-panel permissions. [DASH-12](../archived/DASH-12-feature-incubation.md)
moved widgets into incubation. The slot and its showcase reuse that gate and switch.
Built-in attribution remains available in both modes.

The [incubating slot](../../board-configuration.md#share-head-commit-names-with-a-widget)
and [author contract](../../widget-author.md#display-head-commit-contributors)
ship together as `[minor]`. [Layout observations](../../logs/remote-panels.md#2026-12-16--fitting-the-head-commit-crew)
explain the grid change. No provider call or proxy authority changed.

## Evidence

- “Only the opted-in panel exposes ordered names” replays a redacted list with
  controlled commit fields through the route. Dropping the second credit, scanning
  body lines, using the actor, selecting the queued row, removing SHA matching,
  bypassing consent and returning raw trailers each failed the intended assertion.
  Merge, unsafe name, limit and missing field cases preserve the selected result.
- “Requests names for display” catches full fetch diagnostics retaining names and
  checks saved history. The built validator accepted disabled examples and rejected
  enabling them on Azure, a scalar panel and a whole-panel widget.
- “Head commit detail” checks accessible roles alongside failed status. Chromium
  at 1280×720 and 3840×2160 opened complete, partial and unavailable details by
  keyboard on running and failed panels. On the laptop a compact 3×2 failed panel
  already clipped lower timing text (87px content in 67px with or without names).
- “Compact 3×2 pipeline attribution” now checks the button, duration and last
  update against their clipping boundaries at both sizes. Restoring the old CSS
  put the button 8px below the laptop panel and the timing rows 5px and 19px
  below the content area. The wall case already fit. Shallow compact panels
  now wrap completed run evidence across the available width and place the two
  actions side by side when stacking them would clip. Keep this built-in fallback
  when adding the slot. The check covers a short branch without extra checks.

## Closeout review

### Component map

The built-in path (854cb50, 360f9f2) owns attribution and the compact control.
[Board validation](../../../packages/shared/src/board-config.ts) requires both grants
on a built-in GitHub pipeline. The registry still selects PipelinePanel. Its
[slot](../../../packages/client/src/ContributorSlot.tsx) checks mode, freshness,
completeness and measured space. Only the two names fields enter the shared
[session](../../../packages/client/src/widget-session.ts). The
[bootstrap](../../../packages/server/src/widget-bootstrap.ts) checks document size
inside the opaque frame. [Security details](../../../packages/client/src/widget-presentation.tsx)
uses session evidence for the verified statement and board grants for permissions.

### Test walkthrough

- [Only the opted-in panel exposes ordered names from the started run, without caching](../../../packages/server/test/github-contributors.test.ts#L62)
  and [requests names for display but keeps them out of diagnostics and history](../../../packages/client/test/usePanelSignals.test.tsx#L246)
  establish the input. Before validation changed, all four [head commit slot refusals](../../../packages/shared/test/config/widget.test.ts#L93)
  accepted the extra field. [No external requests](../../../e2e/contributors.spec.ts#L148)
  caught enabling execution in default mode, without consent, with partial evidence
  and when forced into a shallow tile.
- [Sends only names on mount and author-only update](../../../e2e/contributors.spec.ts#L159)
  caught a branch-bearing envelope substituted separately at mount and update.
  [Withdrawn policy](../../../e2e/contributors.spec.ts#L177) caught a bypass.
  [Cannot read parent storage or fetch from an unapproved CORS host](../../../e2e/contributors.spec.ts#L211)
  saw the storage marker with both sandboxes and the origin check relaxed. Separately,
  widening connect-src changed the second result from blocked to allowed.
- [Shows both credits in a 4×4 panel](../../../e2e/contributors.spec.ts#L124)
  exercises 1280 and 3840 widths. The initial intrinsic column lost both displays.
  [Contributor layout](../../../e2e/contributors.spec.ts#L346) covers running timing,
  missing checks, loss of room, keyboard detail, long credits, author-only replacement
  and live reduced motion. The [compact baseline](../../../e2e/board-layout.spec.ts#L958)
  still covers timing boundaries without a frame.
- [Preserves the failed run](../../../e2e/contributors.spec.ts#L198) checks throwing,
  oversized and empty modules. Removing overflow reporting lost the warning.
  [Delayed polling and source failure](../../../e2e/contributors.spec.ts#L236)
  remove the frame. [False success and stalled updates](../../../e2e/contributors.spec.ts#L268)
  distinguish host evidence from widget claims. Leaving the frame visible exposed old
  content. A [missing subscription](../../../e2e/contributors.spec.ts#L299) originally
  left the old frame alongside Pat. The host now warns and removes it.
  [Bounded failure](../../../e2e/contributors.spec.ts#L317) checks downloaded diagnostics.
- [Extracted artifacts](../../../scripts/published/client.test.mjs#L56) check both
  pins and versioned URLs. A one-byte animation edit stopped staging.
  [The packaged head commit slot discloses its names-only grant without identities](../../../e2e/oidc-session.spec.ts#L476)
  serves those files from a controlled second origin. Substituting whole-panel
  permissions failed the disclosure assertion.

### Whole-change review

Keeping the row inside pipeline evidence preserves the existing source action,
plain detail and status. Shallow panels retain their earlier composition. The slot
can report overflow but cannot prove a module is truthful. Long lists scroll
inside the showcase and remain available in full through the host. The review
found the missing subscription case and kept update acknowledgement in the
shared session. Another frame or polling abstraction would duplicate that ownership.

The [development frame regression](../../../e2e/remote-panel.spec.ts#L594)
exposed a loader difference that packaged browser scenarios cannot reproduce.
The original code left the host reading visible but never mounted the module.
The fix passes the overflow check explicitly into the frame. The existing
oversized-document scenario still checks enforcement.

## Result

On December 16, 2026, [client 0.37.0](https://github.com/robertfmurdock/ze-great-dashboard/tree/0.37.0)
delivered the [contributors example](https://cdn.jsdelivr.net/npm/@continuous-excellence/ze-great-dashboard-client@0.37.0/widgets/contributors.yaml).
[Public verification](../../logs/remote-panels.md#2026-12-16--public-widget-delivery)
matched both pins. With no GITHUB_TOKEN the unchanged example disclosed access
denied. Removing just the optional credential reference from a temporary copy
let Chromium display the public workflow's head author alongside a passed run
and its source link across two polls. Co-author changes remain fixture evidence.

## Plan

Complete in incubation. Keep both grants and the shared prerelease switch.
Graduation requires explicit owner review of the contract, disclosure and
off/on evidence. No identifier mode is approved.
