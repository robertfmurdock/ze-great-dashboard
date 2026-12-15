---

area: remote-panels
review: allowlist
---

# DASH-7 — Show who contributed to a pipeline run, in a way a team can make its own

## Outcome

A viewer can see who is associated with the selected pipeline run. A team can then replace
that plain display with its own independently hosted component inside the ordinary
pipeline panel, without losing the panel's status or timing. A playful contributors
component shows this off. It is the slot's working-case module and one of the two
independently hosted examples the [1.0 commitment](../../1.0-commitment.md) requires.
The pipeline envelope carries no contributor data today.

## Feature flow

Board owner opts in → selected GitHub workflow run → panel route → built-in role
detail → optional pinned contributors frame. The host keeps pipeline evidence and
plain detail available throughout. [DASH-2](../archived/DASH-2-remote-panel-design.md#result)
settled the [privacy, layout and failure rules](../../remote-panel-design.md#pipeline-contributors-slot).

## Trust boundary

The actor may be a bot. Neither role proves who wrote a change. Board access, wall
visibility and disclosure to external code all matter. Keep the default response free
of contributor fields. No avatars, extra provider calls or added origins. Defer Azure,
GitLab and commit attribution for the [recorded reasons](../../logs/remote-panels.md#2026-12-15--contributor-evidence-on-the-selected-run).
Any future allowlist change requires human review and measured cost, with accepted and
near-miss route cases proving zero upstream calls on refusal.

## Plan

1. **Built-in GitHub evidence** `[minor]`. Start with a redacted workflow **list**
   replay through the route. Ship shared validation, optional selected-run evidence,
   PipelinePanel detail and board guidance together. Verify distinct and matching
   roles, a bot and missing or malformed values. A skipped newer run must contribute
   nothing. Compare enabled and disabled panels sharing the same run, including a
   whole-panel widget. Check diagnostics and history for leaks. Reject incompatible
   configurations through the built validator. Review ordinary, compact and wall
   layouts with running, failed and unavailable evidence.
   - Remove one role mapping and expect the corresponding label to lose its value.
     Select the first row instead and expect the displayed login to disagree. Bypass
     opt-in and expect the disabled API response to expose the marker login.
2. **Remote contributors slot** `[minor]`. Ship the separate schema opt-in, registry
   integration, typed projection, bounded slot and author and board guides together.
   Exercise the playful showcase solely through the public API from a second origin.
   Pack it and its validated example with the client as in DASH-6. Verify extracted
   bytes against the pin, then check the published CDN response and rendered board
   when released. A one-byte edit must fail packaging.
   - Compare mount and update keys exactly, including a missing role. Inject the full
     reading on each path separately and catch a sentinel branch in the frame. Remove
     stale names on source failure or delay. Check no frame request without consent.
   - Repeat storage and network probes with the slot. Relax both sandbox layers and
     the origin check to expose a storage marker. Widen CSP to make a forbidden
     CORS-enabled request reach its fixture. Check the approved origin first.
   - At laptop and wall sizes compare against the built-in baseline. Include 4×4,
     shallow fallback, resizing, long handles, checks and running timing. Check both
     roles visually and by accessible name, keyboard detail and live reduced motion.
     Force a row into the shallow case to expose clipping. Use separate throwing,
     stalled, empty, overflowing and false-success modules. Verify the warning where
     applicable, bounded diagnostics and readable status, branch, timing and usable
     source link. Replace the whole panel on slot failure to make those checks fail.
