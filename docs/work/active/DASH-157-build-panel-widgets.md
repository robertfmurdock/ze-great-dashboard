---

area: remote-panels
review: design
---

# DASH-157 — How can a widget render part of a build panel?

## Outcome

Decide how a board author could give a widget an area inside a built-in
pipeline panel. A richly decorated contributor display is the motivating
example. Could the same area show another part of the build reading, such
as check progress, or information the widget gets from its own API?

## Trust boundary

**Evidence over assertion.** The host keeps build status, timing and source
readable. A healthy incident service says nothing about a failing build.
Show whose data is stale when the two sources update independently.

The board author chooses placement. Placement grants no data access.
Keep [panel reading grants](../archived/DASH-19-widget-reading-grants.md)
and [widget requests](../archived/DASH-18-widget-requests.md) independent.
The administrator approves the pinned package and each source and scope.
Credentials stay on the server. Decide whether one widget needs both
permissions and what panel data it could then send to the API.

## Feature flow

Today the [contributor slot](../archived/DASH-7-pipeline-contributors.md)
receives head commit names. Request widgets can occupy a whole panel.
Explore how these paths could share a place in the layout.

```mermaid
flowchart LR
  Build[Pipeline reading] --> Host[Built-in build panel]
  Build -->|Approved fields| Widget[Embedded widget]
  Widget -->|Authorized request| Proxy[Dashboard proxy]
  Proxy <--> API[Widget API]
  Proxy -->|Reply| Widget
  Host --> View[Build panel with a widget area]
  Widget --> View
```

## Evidence

Try three fixture modules in the same area at laptop and wall sizes.

- Render the [decorated crew](../archived/DASH-14-contributors-showcase.md)
  with names alone. Compare with the existing plain fallback.
- Show check progress without contributor data. Change runs and check
  that the previous run's progress disappears.
- Show open incidents from a controlled API without sharing the build
  reading. Fail the API while the build succeeds, then reverse the failures.
  A viewer should be able to identify which source failed each time.

Shrink the panel and break the widget. Check what stays readable and
keyboard accessible. Remove each grant separately and inspect frame
messages and upstream requests for unintended access.

## Delivery

Design only, `[none]`. Take the layout, data contract and compatibility
options for `contributors_widget` to RoB for review. Any new contract
starts behind `ENABLE_PRERELEASE_FEATURES=true`. Before promotion, show
disabled input rejected, enabled examples working, and existing boards
and grant checks preserved in both modes.

## Plan

1. Compare the [original slot questions](../../remote-panels-initiative.md#tensions-to-resolve)
   with the existing contributor layout and request API. Sketch how a
   board author selects the area and the data independently.
2. Trace a [push widget](../../widget-author.md#build-a-push-widget) and
   a [request widget](../../widget-author.md#request-data-on-demand) from
   publication and operator approval through refresh, failure and removal.
   Compare module and publisher page trust. Identify which guarantees
   survive embedding and which depend on a whole panel. Check the design
   from the viewer, board author, publisher and administrator perspectives.
3. Use the examples to recommend what the host reserves, what the widget
   may replace and what happens when space runs out. Record any cases
   that need a different contract and why.

## Execution log

The [browser experiments](../../logs/remote-panels.md#2026-12-28--can-the-same-build-row-carry-both-kinds-of-widget)
found that a ready frame can still show old check counts and that a request
warning can squeeze the incident reading down to a single digit. Compare
separate host status space with an optional decoration before choosing a contract.
