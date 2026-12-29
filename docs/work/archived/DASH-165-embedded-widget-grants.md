---

area: remote-panels
review: allowlist
---

# DASH-165 — Approve each build that can host a widget

## Outcome

The administrator names each board and panel allowed to embed the widget.
The board owner can rearrange the content inside an approved build without
another grant. Copying it into another build must require separate approval.

## Trust boundary

An incident feed attached to the wrong build could mislead viewers.
Preserve existing package, source, endpoint, resource and viewer checks.
Keep whole-panel grants separate. A panel ID cannot vouch for a label,
the physical audience of a screen or the meaning of a service reply.

## Feature flow

Server grants → [allowlist](../../../packages/server/src/allowlist.ts) →
board response → checked poll or independent exchange → embedded frame.
Cover the original contributor slot as well as both detail variants.

## Evidence

Exercise copies on a sibling panel and a different board with the same ID.
Vary layout with an unchanged grant. Check direct calls, image permissions,
old peers, native fallback and an independently approved standalone widget.

## Delivery

Preview correction. Human review required for allowlist changes. Keep
the feature flag, separate grants and existing standalone behavior.

## Closeout review

### Test walkthrough

- [Reading routes](../../../packages/server/test/widget-reading.test.ts#L358)
  previously accepted a grant without IDs. Removing the IDs from the
  poll binding collapsed three separately approved hosts to one binding.
  [Giving a copy its own grant](../../../e2e/build-readings.spec.ts#L164)
  exposed a second frame. With only the original approved, the copy
  keeps its native checks. The resize cases reuse one unchanged grant.
- [Request routes](../../../packages/server/test/widget-request.test.ts#L992)
  initially accepted standalone authority. Skipping host matching admitted
  copies and case changes. Dropping the mode check admitted stale tabs
  after panel replacement. Each denied call must make zero upstream calls.
  Two approved builds can have different image permissions.
- [Request presentation](../../../e2e/build-requests.spec.ts#L365)
  caught an extra frame when given an embedded grant in place of a
  standalone grant. The [original contributor slot](../../../e2e/contributors.spec.ts#L193)
  previously launched against a version 1 response.

### Whole-change review

[The server](../../../packages/server/src/app.ts#L200) and
[client](../../../packages/client/src/useBoardConfig.ts#L29) negotiate
embedded support. An opaque binding distinguishes image permissions
without putting board and panel names in the frame URL. The server checks
each POST independently. A caller can construct its own body and mode.
The service still owns authorization of its operations.

## Result

[Update the server grants](../../board-configuration.md#approve-an-embedded-widget)
and reload displays. Board YAML and standalone grants are unchanged.
The board validator cannot verify server settings. Migration evidence
uses the published examples and local routes. No live deployment was changed.
