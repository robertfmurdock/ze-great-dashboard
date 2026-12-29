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

Investigation complete. Deliver the change separately under DASH-172.

## Execution log

[DASH-14](../archived/DASH-14-contributors-showcase.md#component-map)
proved the face and scroll offset survived an identical update.
The [paint comparison](../../logs/browser-test-audit.md#unchanged-credits-can-disappear-for-a-frame)
isolated a gap outside the widget.

## Closeout review

### Evidence walkthrough

- The [scrolling showcase](../../../e2e/contributors.spec.ts#L473)
  reached Pat after two consecutive Jo credits. Each scheduled response
  advanced the displayed observation time. The same final badge stayed
  mounted at the same horizontal offset, even across a blank frame.
- The [session](../../../packages/client/src/widget-session.ts#L119)
  sent each new object to the widget. The
  [example](../../../examples/widgets/contributors.mjs#L46) kept its badges.
  The [host](../../../packages/client/src/RemotePanel.tsx#L135) hid the
  iframe until acknowledgment. Holding the reply for the same list
  reproduced the empty pixels captured on ordinary refreshes.
- Reordering co-authors still hid the frame until the new list was
  acknowledged and reset the scroll to the author. Removing a duplicate,
  failing the next poll and then releasing the late reply left no frame.
  Recovery with those same names mounted a fresh module.

### Whole-change review

The observed cost is an interruption for the reader. The measurements
do not establish a significant CPU cost. A reversible trial suppressed
only equal consecutive contributor projections within an approved session.
It preserved the pending update and withdrawal controls. A callback
history check exposed the duplicate reliably without timing a screenshot.
Removed the probe and restored the original implementation for this finding.

## Result

Confirmed the blink in packaged Chromium. [DASH-172](../active/DASH-172-steady-credits.md)
owns the fix and regression. The application and published example are
unchanged by this investigation.
