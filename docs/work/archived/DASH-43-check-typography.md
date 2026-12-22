---

area: github-checks
review: design
---

# DASH-43 — Make GitHub check details easier to scan beneath build status

## Outcome

A teammate scanning a mixed board spots the failed build first. Looking closer,
they can match each check to its state and last reported activity without
mistaking a timestamp, provider name or disclosure for the main reading.

[DASH-42](../archived/DASH-42-build-panel-layout.md#result) gave build status
and timing stable places. Within the checks region, compare the plain listing
with the [progress rows](../archived/DASH-17-check-progress-legibility.md#result).
Can a viewer follow the same reading order when progress is enabled, a second
check appears or a report opens?

## Trust boundary

**Legibility over decoration.** GitHub supplies the workflow result and check
states. A publisher's last report may be stale. Keep observation time legible
and distinct from start and completion times. Keep provider names clear when
checks share a name. Warnings about missing, ambiguous or unavailable evidence
must remain conspicuous without color or motion.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) places checks
below the build reading. [GithubChecks](../../../packages/client/src/GithubChecks.tsx)
groups the commit and observation time, then renders each check and its details.
Use [local typography and spacing](../../../packages/client/src/GithubChecks.module.css)
to connect a name and state to their report, separate neighboring checks and
give timestamps and supporting metadata less visual weight.

## Evidence

- Capture the same controlled board before and after at about 405 × 407 px
  per tile and at a wider wall size. Put a failed build beside a running build
  with Gradle and Browser tests. Move the failure to the busier tile. Review
  the whole board first, then identify which check reported which task or shard.
- Compare one plain check, two checks with progress and an expanded report.
  Include a completed check with both timestamps, a missing check warning and
  same-name checks from different providers. Verify that wrapping leaves each
  detail visibly grouped with its owner.
- Preserve [long task visibility](../archived/DASH-35-running-task-legibility.md#result),
  [keyboard access and wrapping](../archived/DASH-36-check-details-overflow.md#result)
  and the build landmarks with animation and reduced motion. Reuse the
  [browser scenarios](../../../e2e/github-checks.spec.ts). For a new measurable
  regression, show the focused assertion fail on the baseline and pass after
  the change. Judge visual hierarchy from the comparisons.

## Delivery

Expect `[patch]` for check presentation only. Keep board configuration, polling,
provider data, disclosure behavior and typography outside GitHub checks unchanged.

## Result

Plain and progress rows now emphasize the check identity and state. Smaller
context and timing text leaves space for reports. Neighboring disclosures have
a gap between them, with no gap between a narrow row's identity and preview.
Expanded text preserves line breaks. The existing evidence and controls remain
in place.

## Closeout review

After the initial dev capture, repeated the matched comparisons in packaged
Chromium with immediate missing-check disclosure enabled in the fixture.
At 405 × 407 (reduced motion) and 620 × 405 (animation enabled), moving the
failure from Gateway to Tools left status, branch and age aligned. The plain
summary previously stood out more than its owner. Now the check leads and
both timestamps sit below the report. On Tools the Gradle task and Browser
tests shard follow their respective labels. On Release the missing Browser
tests warning stays above two Gradle providers. Long open reports still scroll.

[Compact provider regression](../../../e2e/github-checks.spec.ts#L160)
uses the crowded build with a wrapped label. The second provider's preview
had zero viewport intersection before. The first spacing pass still clipped
its last line. Moving padding between rows and tightening line height brought
both previews fully into view. Kept that tighter spacing local to stacked
rows after the wide three-row case gained two pixels of vertical overflow. The [long task cases](../../../e2e/github-checks.spec.ts#L142)
check horizontal fit separately. [Opening and keyboard navigation](../../../e2e/github-checks.spec.ts#L274)
cover the first task, long path wrapping, End and focus return. These checks
protect geometry and access. The hierarchy assessment is visual and specific
to the compared layouts.
