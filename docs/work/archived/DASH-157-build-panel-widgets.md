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

The [proposal](../../build-panel-widgets.md) separates placement from
access. The existing [crew](DASH-7-pipeline-contributors.md) illustrates
the upper path. The lower path currently requires a whole request panel.
A board author would choose one path for the area.

```mermaid
flowchart LR
  Build[Pipeline reading] --> Host[Native build evidence]
  Build -->|Approved projection| Push[Push module]
  Request[Request module] -->|Widget body| Proxy[Granted exchange]
  Proxy <--> API[Incident service]
  Proxy -->|Full JSON| Request
  Push -->|Either| Area[External detail area]
  Request -->|Or| Area
  Host --> View[Build panel]
  Area --> View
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

## Execution log

The [browser experiments](../../logs/remote-panels.md#2026-12-28--can-the-same-build-row-carry-both-kinds-of-widget)
found that a ready frame can still show old check counts and that a request
warning can squeeze the incident reading down to a single digit. A separate
status line restored width but competed with build evidence for height.

## Closeout review

### Evidence walkthrough

- **Build reading.** [The existing slot tests](../../../e2e/contributors.spec.ts#L195)
  inspect the frame payload. [Crash cases](../../../e2e/contributors.spec.ts#L225)
  preserve the failed run. [Keyboard detail after resize](../../../e2e/contributors.spec.ts#L430)
  checks that long credits remain accessible. The [synthetic check change](../../logs/remote-panels.md#what-a-ready-frame-proved)
  isolated the missing listener. Ready alone accepted obsolete content.
  Require explicit update behavior for all embedded projections.
- **Service reading.** [The paired browser examples](../../logs/remote-panels.md#where-the-answer-disappeared)
  separated exchange failure from CI failure. The full warning hid most
  of a healthy reading on the laptop. A separate line worked with enough
  height. [Existing request tests](../../../e2e/widget-requests.spec.ts#L631)
  distinguish exchange age from the widget's interpretation. [Closing a
session](../../../e2e/widget-requests.spec.ts#L290) protects its replacement.
  A disappearing decoration and a disappearing service have different costs.
- **Authority.** [Reading revocation](../../../e2e/contributors.spec.ts#L531)
  changes the poll binding while the frame is live. [Request refusal](../../../packages/server/test/widget-request.test.ts#L410)
  removes the matching grant and checks 403 with no upstream call.
  These are separate existing paths. The [schema](../../../packages/shared/src/board-config.ts#L319)
  and [authorizer](../../../packages/server/src/allowlist.ts#L297) exclude
  pipeline requests. No combined grant experiment or production edits.
  The fixture used a controlled exchange and synthetic counts. Real run
  changes, embedded revocation, focus and resize remain implementation checks.

### Whole-change review

The initial diagram suggested a single widget could read and forward
build fields. None of the examples needed that transfer. Separate the
choices and keep independent approvals. A shared area can reuse layout
and frame mechanics while each source keeps its own update rules.
The existing [permissions view](../../../packages/client/src/widget-presentation.tsx#L37)
also assumes one widget per panel. Multiple simultaneous widgets would
need distinct evidence and controls. No example required that cost.

## Result

Recommend [one optional area](../../build-panel-widgets.md) with a choice
of input. Keep the existing crew working. Review the projection, amount
of reserved space and request fallback with RoB before implementation.
[Selected readings](../active/DASH-158-build-widget-readings.md) and
[independent requests](../active/DASH-159-build-widget-requests.md)
can proceed separately after review. Reopen if a use case needs both
inputs in one frame or replacement of native evidence.
