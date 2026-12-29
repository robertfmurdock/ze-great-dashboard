---

area: remote-panels
review: design
---

# DASH-172 — Keep unchanged contributor credits visible across polls

## Outcome

A viewer reading the last contributor can keep their place during refresh.
[DASH-144](../archived/DASH-144-credit-refresh.md) captured a blank frame
even though the example preserved the name and scroll position.

## Trust boundary

Each poll still needs an approved, complete reading. Remove the frame
on lost access or unavailable evidence. Equal names convey no authority,
run identity or proof of freshness. Keep pipeline age and failure visible.

## Feature flow

After the host checks the reading, compare only the author and ordered
co-authors of the current contributor session. Skip equal consecutive
lists for both `contributors_widget` and `reading: contributors`.
Deliver fresh values for changes. Keep the frame hidden until the latest
update completes. Leave whole panels, field selections, check counts and
service transfers alone.

## Evidence

- In the [packaged slot](../../../e2e/contributors.spec.ts), observe a
  newer poll with the same names, then change to an author alone. Inspect
  callback history after the change. Prior code delivers one extra list.
- Preserve order and duplicates. Exercise changed names while a callback
  is pending, withdrawal, recovery and the public scrolling example.
  Reuse the [paint controls](../../logs/browser-test-audit.md#unchanged-credits-can-disappear-for-a-frame).

## Delivery

`[patch]` for preview contributor slots. Review the callback wording with
RoB. Keep grants, pins and the protocol unchanged.

## Plan

Apply the smallest session change and regression together. Clarify when
authors receive callbacks and rerun the affected examples.
