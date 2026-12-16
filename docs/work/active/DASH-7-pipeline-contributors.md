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
Built-in GitHub detail is available. The remote slot remains planned.

## Feature flow

Board owner opts in → client requests names → selected run → SHA-matched head commit →
uncached panel response → built-in detail. A future pinned frame needs separate consent. The host keeps pipeline evidence and
plain detail available throughout. [DASH-2](../archived/DASH-2-remote-panel-design.md#result)
settled the [privacy, layout and failure rules](../../remote-panel-design.md#pipeline-contributors-slot).

## Trust boundary

Commit attribution is self-reported. Never infer authorship from the person who
started a run or claim coverage of earlier commits. Board viewers and remote code
need separate opt-ins. Omit contributor data by default. Keep messages and raw trailers server-side.
Start with names only. Decide optional identifier modes before freezing the slot API. No avatars or extra provider calls.
[GitHub list observations](../../logs/remote-panels.md#2026-12-15--commit-attribution)
support this first slice. GitLab and Azure need separate evidence beyond their SHAs.
Any future allowlist change requires human review and measured cost, with accepted and
near-miss route cases proving zero upstream calls on refusal.

## Execution log

Built-in GitHub evidence `[minor]` uses the existing workflow list. See the
[board guide](../../board-configuration.md#head-commit-names-on-github-actions) and
[diagnostics finding](../../logs/remote-panels.md#2026-12-15--head-commit-disclosure).
DASH-9 now discloses whole-panel permissions. [DASH-12](../archived/DASH-12-feature-incubation.md)
moved widgets into incubation. Require DASH-9 policy verification before adding the slot
and its showcase under the same switch.
Keep built-in attribution available in both modes.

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

## Plan

1. **Remote contributors slot inside incubation** `[minor]`. Prove default mode rejects
   the slot and makes no frame request. Ship the separate schema opt-in, registry
   integration, typed projection, bounded slot and author and board guides together.
   Reuse the [DASH-9](DASH-9-widget-policy.md#paired-verification-in-incubation)
   policy reader and v2 frame gate. Built-in attribution can ship independently.
   Publish the showcase policy alongside its code. Verify both pins and the policy
   link. Withdraw the policy and check that only the slot fails, with plain detail
   and pipeline evidence intact. Bypass the gate to expose unintended execution.
   Exercise the playful showcase solely through the public API from a second origin.
   Pack it and its validated example with the client as in DASH-6. Verify extracted
   bytes against the pin, then check the published CDN response and rendered board
   when released. A one-byte edit must fail packaging.
   - Extend Security details in the same release. Compare its description against
     what a fixture actually receives on mount and update for each supported policy.
     Mislabel the slot as a whole reading and catch the incorrect disclosure. If
     identifiers ship, test server omission independently and catch a raw email
     substituted for a hash. Keep personal values out of the dialog in every mode.
   - Compare mount and update keys exactly, including an author-only update. Inject the full
     reading on each path separately and catch a sentinel branch in the frame. Remove
     stale names on source failure or delay. Check no frame request without consent or for partial attribution.
   - Repeat storage and network probes with the slot. Relax both sandbox layers and
     the origin check to expose a storage marker. Widen CSP to make a forbidden
     CORS-enabled request reach its fixture. Check the approved origin first.
   - At laptop and wall sizes compare against the built-in baseline. Include 4×4,
     shallow fallback, resizing, long names, checks and running timing. Check all
     names visually and by accessible name, keyboard detail and live reduced motion.
     Force a row into the shallow case to expose clipping. Use separate throwing,
     stalled, empty, overflowing and false-success modules. Verify the warning where
     applicable, bounded diagnostics and readable status, branch, timing and usable
     source link. Replace the whole panel on slot failure to make those checks fail.
