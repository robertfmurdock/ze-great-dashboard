---

area: remote-panels
review: design
---

# DASH-144 — Do unchanged credits blink when the pipeline refreshes?

## Outcome

Determine whether someone reading the last name in a long list loses
sight of it during a routine refresh. Establish whether repeated delivery
costs enough to matter even if the credit stays visible.

## Trust boundary

The host may show only the latest approved, complete credits. The
[slot contract](../../widget-author.md#display-head-commit-contributors)
keeps the frame hidden until the latest update completes. Equal names
cannot establish permission or freshness. Preserve callback guarantees
and keep ordinary remote panel delivery outside this investigation.

## Feature flow

Trace a new pipeline reading through [name projection](../../../packages/client/src/ContributorSlot.tsx),
[session delivery](../../../packages/client/src/widget-session.ts) and
[frame visibility](../../../packages/client/src/RemotePanel.tsx).
The [crew example](../../../examples/widgets/contributors.mjs) already
skips rebuilding equal lists. The session checks object identity before
sending, and an author update can put the host back into loading.

## Evidence

- On the [scrolling board](../../../e2e/contributors.spec.ts), reach the
  last credit. Advance a real poll with a new observation time and the
  same ordered names, including duplicates. Prove the new reading arrived.
  Compare with a quiet interval and a changed list.
- Count deliveries and acknowledgments. Check the frame and scroll offset
  across the update. Use a filmstrip or equivalent paint evidence to
  distinguish a hidden style from a visible gap. Delay an acknowledgment
  as a positive control. Report that separately from normal playback.
- Change only co-author order or multiplicity. Confirm the latest list
  wins and scroll returns to the author. Withdraw the source during an
  outstanding update. A late acknowledgment must never revive old names.
  Recover with identical names and verify a fresh authorized mount.

## Delivery

`[none]` for findings and disposable probes. No change to widget pins,
grants or update semantics. Flag any proposed contract change for RoB.

## Plan

1. Reproduce the normal refresh with the actual example before adding
   delay. Locate any interruption or repeated expensive work on the
   host or in the frame.
2. Stop if visibility is stable and delivery is cheap. Otherwise try one
   reversible change at the responsible boundary, repeat the controls
   and check the result with instrumentation removed.
3. Record the evidence in the audit. Open a fix only for a demonstrated
   problem with a concrete regression example.

## Execution log

[DASH-14](../archived/DASH-14-contributors-showcase.md#component-map)
proved the face and scroll offset survived an identical update.
[Host visibility during the round trip](../../logs/browser-test-audit.md#what-does-one-refresh-cost)
remains open.
