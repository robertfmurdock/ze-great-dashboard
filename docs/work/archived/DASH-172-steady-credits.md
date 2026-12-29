---

area: remote-panels
review: design
---

# DASH-172 — Keep unchanged contributor credits visible across polls

## Outcome

A viewer reading the last contributor can keep their place during refresh.
[DASH-144](DASH-144-credit-refresh.md) captured a blank frame
even though the example preserved the name and scroll position.

## Trust boundary

Each poll still needs an approved, complete reading. Remove the frame
on lost access or unavailable evidence. Equal names convey no authority,
run identity or proof of freshness. Keep pipeline age and failure visible.

## Feature flow

After the host checks the reading, [WidgetFrame](../../../packages/client/src/RemotePanel.tsx#L103)
identifies `contributors_widget` and `reading: contributors`. Only those
sessions [compare the author and ordered co-authors](../../../packages/client/src/widget-session.ts#L66).
An identical list [skips delivery](../../../packages/client/src/widget-session.ts#L134)
without touching visibility or the timeout. Changed credits hide the frame
until the latest value is acknowledged. If another change arrives meanwhile,
the [acknowledgment handler](../../../packages/client/src/widget-session.ts#L213)
sends the pending value before revealing the frame.

## Evidence

- In the [packaged slot](../../../e2e/contributors.spec.ts), observe a
  newer poll with the same names, then change to an author alone. Inspect
  callback history after the change. Prior code delivers one extra list.
- Preserve order and duplicates. Exercise changed names while a callback
  is pending, withdrawal, recovery and the public scrolling example.
  Reuse the [paint controls](../../logs/browser-test-audit.md#unchanged-credits-can-disappear-for-a-frame).

## Delivery

`[patch]` for preview contributor slots. The [author guide](../../widget-author.md#display-head-commit-contributors)
explains the callback change. Grants, pins and the protocol are unchanged.

## Plan

Complete for both contributor slots.

## Execution log

RoB requested the focused fix after the DASH-144 trial. The
[packaged comparison](../../logs/browser-test-audit.md#keeping-unchanged-credits-visible)
repeated the original controls with the final session behavior.

## Closeout review

### Test walkthrough

The [callback recorder](../../../e2e/contributors.spec.ts#L214) waits for the
host to display a newer observation with identical credits. A subsequent
change makes a missing or extra delivery observable without a timing guess.
Both original paths repeated Alex and the same three co-authors. Now the
legacy case goes directly to Pat alone and the named reading delivers a
reordered list with both Jo entries. The exact history also checks the
empty config and names-only payload.

The [scrolling example](../../../e2e/contributors.spec.ts#L503),
[stalled update](../../../e2e/contributors.spec.ts#L355) and
[source failure](../../../e2e/contributors.spec.ts#L327) cover the surrounding
behavior. Temporary controls exercised a pending change followed by a
return to the original list, duplicate removal and recovery after failure.

### Whole-change review

The session already owns the latest value and the outstanding delivery.
Comparing there needs no additional cache and cannot carry names across
mounts. Comparing against the last displayed list could drop a return to
that list during a pending change. Whole panels, selected fields, check
counts and service transfers retain their previous delivery rules.
The full gate caught an omitted default in the
[packaged session caller](../../../e2e/widget-requests.spec.ts#L83).
Restoring the ordinary session default keeps that caller unchanged.
The paint probes were removed after review.

## Result

Unchanged polls kept the last credit visible in packaged Chromium. The
host still updated observation age. No live display or public deployment
was tested.
