---

area: remote-panels
review: design
---

# DASH-176 — Let status and artwork share a row above full-width GitHub checks

## Outcome

A viewer can see who contributed and which check failed in the same
build panel. When a compact transfer fits beside status, the report
gets the full width below it. If space runs out, keep the build evidence
and the keyboard action for reported names.

## Trust boundary

Legibility over decoration. GitHub supplies the build, reported names
and check results. The widget supplies artwork. Dashboard keeps check
warnings, request health and **Details** accessible even when a lookup
fails. A green build cannot stand in for missing or unreadable checks.
Keep the administrator's exact transfer, shared read and image grants.

## Feature flow

With [both preview options](../../board-configuration.md#place-a-build-detail-beside-status),
[BuildRequest](../../../packages/client/src/BuildRequest.tsx) asks the
[panel](../../../packages/client/src/build-detail.ts#L31) to fit an
approved transfer. [PipelinePanel](../../../packages/client/src/PipelinePanel.tsx#L250)
marks checks as primary evidence in this case. The panel tries a full
column and a full row before a [compact grid](../../../packages/client/src/PipelinePanel.module.css#L249).
The title and source share the first row. Status and artwork share the
next. Facts and [checks](../../../packages/client/src/GithubChecks.tsx#L24)
fill the width above the exchange footer. The existing
[first result check](../../../packages/client/src/build-detail.ts#L10)
protects report context even when the viewer scrolls. A layout trial
restores the report offset. The [footer](../../../packages/client/src/RemotePanel.module.css#L268)
ignores full-size badges until React moves exchange evidence into Details.
If no layout fits, the build keeps status, names and checks and warns
about the omitted frame.

## Evidence

Reproduced the [reporter's measurements](https://github.com/robertfmurdock/ze-great-dashboard/issues/136#issuecomment-8205711991)
on the packaged Dashboard at 1280×720. The fixture used a successful build,
two portraits, `contributors: true`, `contributor_display: status`,
`detail_placement: beside-status` and two successful checks.

```yaml
github_checks:
  names: [Gradle, Deploy Dashboard]
  progress: [Gradle]
```

| Panel                | Before this change                   | After this change                                                                  |
| -------------------- | ------------------------------------ | ---------------------------------------------------------------------------------- |
| 2×4 auto, 195×173    | No frame, 132×76 report              | 139×44 frame, 182×52 report with context and first result. Tab reveals the second. |
| 5×5 compact, 511×220 | No frame, 500×65 report              | 371×44 frame, 500×69 report with both results visible.                             |
| 6×5 compact, 616×220 | 371×160 frame beside wrapping checks | Same large artwork and overlay. Both results remain visible in the 225 px column.  |

## Delivery

`[patch]` for existing preview options. A previously hidden transfer
may now contact approved destinations. Defaults, configuration and
permissions are unchanged.

## Plan

Delivered the installed comparison, compact placement and
[operator guidance](../../board-configuration.md#place-a-build-detail-beside-status).

## Execution log

[2026-12-29 — Compact transfers above checks](../../logs/shape-adaptive-panels-log.md#2026-12-29--compact-transfers-above-checks)
records layout trials, keyboard review and limits.

## Closeout review

### Test walkthrough

The installed fixture serves two builds with distinct commits, an
approved lookup per commit and a shared roster. On the original build
the 2×4 and 5×5 reports loaded but the expected two portraits were absent.

- [A 2×6 portrait keeps both checks visible below the artwork](../../../scripts/widget-install/contracts.spec.mjs#L429).
  Removing primary priority collapsed the report to a pixel. The first
  success disappeared. Keeping the old source position also crossed the
  top of the 5×5 frame by over 7 px.
- [A 5×5 build keeps its live portraits and both checks when the wall shrinks to a laptop](../../../scripts/widget-install/contracts.spec.mjs#L443).
  Leaving the previous badges in the compact trial took three images
  to zero. The test checks the same live frame, Details focus, one
  lookup and both results without scrolling.
- [A 2×4 build keeps the second check in view through a poll](../../../scripts/widget-install/contracts.spec.mjs#L471).
  Focus moves from failed Gradle to successful Deploy Dashboard with
  Tab. Without scroll restoration the polled result kept focus but
  disappeared from view.
- [Reduced height and enlarged text](../../../scripts/widget-install/contracts.spec.mjs#L518)
  keep failed Gradle visible and show a warning without starting the
  lookup. The other build still receives artwork. Dropping the first
  result guard exposed only 69% of Gradle at 660 px. Removing priority
  hid the failure entirely at 125% text.
- [Enlarging text to 150%](../../../scripts/widget-install/contracts.spec.mjs#L564)
  removes the frame from the 2×4 panel. Restoring the old spacing left
  none of the failed Gradle result visible until it received focus.
  Reclaiming the outer padding kept the failure in view.

### Whole-change review

[DASH-173](DASH-173-contributor-position.md#result) covered portraits
without checks. [DASH-174](DASH-174-build-detail-reflow.md#result)
protected the first result with a reading. Combining these paths exposed
the portrait collapse, source overlap and transient measurement failures.
CSS owns the tracks. One existing fit decision still guards startup.
Keeping the full layouts first preserves the working 6×5 frame for
publishers that use its height.

## Result

The installed compact transfer now works with checks at 2×4 and 5×5.
Temporary probes covered the return resize, keyboard access to names
and Details, and a longer report starting with a failure.
The comparison uses controlled origins and the supplied portrait
example. It establishes no minimum
for arbitrary publishers or labels. No consumer deployment was tested.
