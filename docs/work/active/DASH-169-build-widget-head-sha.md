---

area: remote-panels
review: allowlist
---

# DASH-169 — Let a build widget request the displayed run’s full head SHA

## Outcome

An author can select the full GitHub Actions commit SHA alone or with author
and co-author names. An approved request module can look up that exact build
even after the branch advances. [#134](https://github.com/robertfmurdock/ze-great-dashboard/issues/134)
describes why names alone can match the wrong people. A single build and
one ordinary `request` are enough to deliver this outcome. Sharing a
second read across builds belongs to [DASH-170](DASH-170-transfer-subscriptions.md).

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
Keep the existing build detail block. Show three selections to RoB using
the same displayed run. Names alone retain the current contract. SHA alone
needs neither names nor contributor collection. Both together require
approval for both. Compare explicit named readings with a bounded selection
of fields using those examples. Avoid arbitrary signal paths or a new block
for each combination.

Trace each selection from the [schema](../../../packages/shared/src/board-config.ts)
through [authorization](../../../packages/server/src/allowlist.ts), board
delivery, poll and frame payload. Show the exact board input, matching grant,
Security disclosure and payload side by side before choosing a wire format.
Distinguish a reading-only module from a module allowed to send the selected
data to a service. Keep service calls under a single transfer grant.

## Evidence

- Rerun an old commit after the branch moves. Verify the module receives the
  full run SHA without enabling names. With both selected, change only the SHA
  and deliver the previous lookup last. Only the new result may remain.
- With the same approved package, compare the actual keys received for each
  selection. Preserve the existing names-only module unchanged. An incomplete
  name list must not suppress an independently approved, valid SHA.
- Omit or corrupt the SHA after a valid reading. Never reuse a previous SHA
  or query the branch tip. Retain independently verified names if available.
  [GitHub contributor evidence](../../../packages/server/src/adapters/github-contributors.ts)
  currently requires matching commit IDs. Show that unmatched names stay
  unavailable and distinguish a missing SHA from a failed service lookup.
  Hold the API offline with verified names present. The widget can still
  render them while the host reports the failure and preserves native status.
- Start with an accepted transfer. Substitute a names-only grant, another
  panel or a separate service grant in turn. Verify no unauthorized delivery
  and zero upstream calls. Change only the source branch after board load
  and try the old poll and POST. Check older client/server combinations
  cannot turn an unknown selection into an independent request.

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
   Apply the [shared checks](../../remote-panels-initiative.md#shared-grant-and-release-checks).
   If subscriptions have landed, run the [combined example](DASH-170-transfer-subscriptions.md#combined-example).

## Execution log

[Design review](../../logs/remote-panels.md#2026-12-29--build-evidence-and-shared-reads)
separated field selection from permission to share replies.
