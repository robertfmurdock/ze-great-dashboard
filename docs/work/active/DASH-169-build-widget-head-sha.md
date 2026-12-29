---

area: remote-panels
review: allowlist
---

# DASH-169 — Let a build widget request the displayed run’s full head SHA

## Outcome

An author can select the full GitHub Actions commit SHA alone or with author
and co-author names. An approved request module can look up that exact build
even after the branch advances. [#134](https://github.com/robertfmurdock/ze-great-dashboard/issues/134)
describes why names alone can match the wrong people.

## Trust boundary

The administrator must approve the selected fields for the exact board,
panel, source and pinned recipient. For service access require one grant
covering the transfer and destination. Preserve names-only grants and
payloads. Disclose the SHA in Security details when selected. Keep repository
credentials on the server. The widget owns lookup and fallback behavior.

## Feature flow

The [adapter](../../../packages/server/src/adapters/github-actions.ts) already
reports a valid run head as `sourceCommit`. [crewSession](../../../packages/client/src/ContributorSlot.tsx)
uses it to separate sessions, but `contributors-v1` shares only names.
Trace selection through the [schema](../../../packages/shared/src/board-config.ts),
[authorization](../../../packages/server/src/allowlist.ts) and module delivery.
Keep the scheduled roster `watch` independent of each commit-specific `request`.

## Evidence

- Rerun an old commit after the branch moves. Verify the module receives the
  full run SHA without enabling names. With both selected, change only the SHA
  and deliver the previous lookup last. Only the new result may remain.
- Use two approved builds and a controlled service. Observe one shared roster
  read per interval and independent lookups for the two displayed commits.
- Omit or corrupt the SHA after a valid reading. Never reuse a previous SHA
  or query the branch tip. Retain independently verified names if available.
  [GitHub contributor evidence](../../../packages/server/src/adapters/github-contributors.ts)
  currently requires matching commit IDs. Show that unmatched names stay
  unavailable and distinguish a missing SHA from a failed service lookup.
- Start with an accepted transfer. Substitute a names-only grant, another
  panel or a separate service grant in turn. Verify no unauthorized delivery
  and zero upstream calls. Prove the original names-only case still works.

## Delivery

`[minor]` preview feature. Require human allowlist review. Reject the new
selection with preview off and verify authorized delivery with
`ENABLE_PRERELEASE_FEATURES=true`. Graduation needs RoB’s review.

## Plan

1. Review field selection, grant examples and missing-data behavior with RoB.
   Identify when names can be verified without a usable SHA before promising
   a fallback. Keep the existing contributor verification intact.
2. Deliver selection, enforcement, disclosure and author examples together.
   Exercise the packaged widget with fixture runs and a controlled endpoint.
