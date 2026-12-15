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
The pipeline envelope carries no contributor data today.

## Feature flow

Board owner opts in → selected run → SHA-matched head commit → panel route → built-in
detail → optional pinned contributors frame. The host keeps pipeline evidence and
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

## Plan

1. **Built-in GitHub evidence** `[minor]`. Start with a redacted workflow **list**
   replay through the route. Ship shared validation, optional selected-run evidence,
   PipelinePanel detail and board guidance together. Verify an author alone and
   multiple co-authors in a final trailer block alongside unrelated trailers. Include
   mixed case, equal names, a misleading body line and different actor and committer.
   Check a merge commit, a newer queued run, missing or mismatched commit ID, absent
   message, malformed trailers and unsafe names. Distinguish unavailable, partial and
   complete attribution without changing status. Compare enabled and disabled panels
   sharing a run, including a whole-panel widget. Check API, diagnostics and history
   for leaks. Reject incompatible configurations through the built validator. Review
   ordinary, compact and wall layouts with running, failed and unavailable evidence.
   - Drop the second trailer and expect its name to disappear. Parse the whole body
     and catch a spurious name. Substitute the actor or select the first row and
     expect the wrong author. Remove the SHA check and catch an unrelated commit.
     Bypass opt-in or send a raw trailer and catch the marker name or private address
     in the wrong response.
2. **Widget disclosure in Security details** `[minor]`. Independently useful for
   existing whole-panel widgets. Follow the [disclosure design](../../remote-panel-design.md#widget-disclosure-in-security-details).
   On an authenticated board with two widgets, check each panel’s data categories,
   module origin and additional connection origins alongside the existing access policy.
   Include a failed mount, a board without widgets and unavailable policy. Keep the
   existing visibility rule. Verify no sample values or other board’s entries appear.
   Update the board guide with the trust decision.
   - Omit the implicit module origin on an empty connect list and expect the origin
     assertion to fail. Echo a config marker and expect the value exclusion to fail.
3. **Remote contributors slot** `[minor]`. Ship the separate schema opt-in, registry
   integration, typed projection, bounded slot and author and board guides together.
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
