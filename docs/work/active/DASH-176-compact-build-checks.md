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
approved transfer. Today it tries a column and a full row, then skips
compact placement whenever a report exists. The [installed portrait
example](../../../scripts/widget-install/contracts.spec.mjs#L336) has
no checks. The [report example](../../../e2e/build-readings.spec.ts#L199)
uses a reading without a compact transfer. Neither exercises both.

Extend the [compact grid](../../../packages/client/src/PipelinePanel.module.css#L231)
to give [GitHub checks](../../../packages/client/src/GithubChecks.tsx#L24)
a full-width scroll region. Keep DOM order and one live frame. Test
the actual space for context and the first result before starting a
widget. [DASH-174](../archived/DASH-174-build-detail-reflow.md#result) showed that
the panel can fit while the first failure is entirely clipped.

## Evidence

Reproduce the [reporter's measurements](https://github.com/robertfmurdock/ze-great-dashboard/issues/136#issuecomment-8205711991)
on the packaged Dashboard at 1280×720. Use a successful build, the
existing two portraits, `contributors: true`, `contributor_display: status`,
`detail_placement: beside-status` and two successful checks.

```yaml
github_checks:
  names: [Gradle, Deploy Dashboard]
  progress: [Gradle]
```

| Panel                | Reported on 0.53.1                               | Required comparison                                                                                                     |
| -------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| 2×4 auto, 195×173    | Checks alone                                     | Try both 30 px portraits beside status. Show the report below and keep every result reachable by keyboard.              |
| 5×5 compact, 511×220 | Both checks fit but artwork gets a space warning | Show both portraits and both checks without scrolling or a space warning.                                               |
| 6×5 compact, 616×220 | Large frame beside wrapping checks               | Compare name wrapping and visible results with the existing working layout. Preserve usable space for other publishers. |

Verify painted content and focus, including Enter on status for names
and on Details for exchange evidence. Put a failed check first in a
longer report. Show that clipping it fails the check even when the
outer grid fits. Scroll to a later result and poll without losing the
reader's place. Resize between fitting layouts without another lookup.
At 125% text or reduced height, verify that a genuinely undersized
panel withholds the frame and reports the space warning.

## Delivery

Expect `[patch]` for the existing preview options. An opted-in panel
that previously showed a warning may now start an approved request.
Keep defaults, configuration and permissions unchanged. Controlled
origins establish host behavior. No consumer deployment is needed.

## Plan

1. Extend the installed fixture with checks. Capture the baseline and
   demonstrate the missing portraits before changing layout. Measure
   the panel, report and visible first result at each allocation.
2. Try native grid tracks and the existing fit check. Keep the full
   layouts available. Review the same captures with failures, enlarged
   text and keyboard navigation. If 2×4 cannot fit, show RoB the measured
   shortfall and smallest working allocation before relaxing acceptance.
3. Document the verified limits in the configuration guide and record
   the comparisons for #136. Distinguish the released fix for plain
   builds from the outcome with checks.
