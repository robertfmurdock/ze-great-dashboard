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
independently hosted examples the [1.0 commitment](../../1.0-commitment.md) requires. The pipeline envelope carries no contributor data today.

## Trust boundary

**Contributor evidence.** Providers mean different things by a contributor. GitHub Actions
and GitLab CI have actors and head-commit authors; Azure DevOps has `requestedFor` and
source-version authors. Label which relationship is shown, and don't claim "everyone who
changed this build." If contributors can't be read, say so rather than showing an empty
crowd. Names and avatars are personal data on a wall: decide display names versus logins,
whether avatars are allowed and from which origins, and whether a board can turn this off.
Prefer data already present in the responses the proxy reads. Any new upstream request
goes into `allowlist.ts` and gets measured.

**Slot.** A remote slot receives a declared projection, not the whole envelope, and has no
network authority beyond its frame's CSP. The pipeline status glyph, label, run detail,
timing and source link stay host-rendered and readable whatever the slot does. A slot
that fails, stalls or overflows collapses to a small disclosure. Sizing holds at laptop
and wall sizes and in compact layouts, and follows [motion design](../../motion-design.md).
The showcase component honors `prefers-reduced-motion`, names the same contributors to
assistive technology and never reuses status colors as categories.

## Evidence

- **Contributor evidence.** Replay captured or redacted responses through the panel route
  for each supported provider: one author, several authors, a bot actor, and an unreadable
  author source. The unreadable source must show unavailable evidence. Drop one
  provider's author mapping as the negative control. If a request is added, pair an
  accepted case with near-miss refusals that make no upstream request.
- **Slot.** In a real browser, with modules served from a second origin, the showcase
  contributors component renders its projection while pipeline status stays correct. It
  shows the projected names visually and to assistive technology, and holds still under
  reduced motion. Tiny single-purpose modules cover failure: a throwing slot and a
  stalled slot each leave the status, timing and link readable, alongside slot failure
  disclosure. As the negative control, let a slot failure blank the panel. A field
  outside the projection must not reach the frame.

## Delivery

Each slice ships on its own and stays useful if work stops after it.

## Plan

1. **Built-in contributor evidence** on the pipeline panel. `[minor]`. Call out any
   allowlist change for human review. First compare redacted provider responses to identify
   which relationships can be named accurately. Ship provider by provider if they differ
   materially. Verify the label and unavailable case through the route and panel.
2. **Remote slot** on `pipeline-status` only. `[minor]`. Covers:
   - the shared-schema fields and a board guide section;
   - the showcase contributors component, which serves as the slot's working-case test
     module;
   - publication of the showcase to an origin separate from the dashboard client, with a
     board example that passes `validate`.

   Reuse [DASH-6’s frame and pinning](../archived/DASH-6-remote-panel.md#component-map).
   Recheck isolation with the slot’s restricted projection and failure behavior.

Slice 1 can proceed independently. Start slice 2 once
[DASH-2](DASH-2-remote-panel-design.md) records the slot’s privacy limits, allowed
fields, layout and failure behavior in the [design](../../remote-panel-design.md#reuse).
The whole-panel bootstrap is settled. Its full envelope cannot cross the slot boundary.
