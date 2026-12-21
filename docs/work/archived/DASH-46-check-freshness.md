---

area: github-checks
review: design
---

# DASH-46 — Distinguish check observation time from build and check activity

## Outcome

A viewer can tell that a build started eight minutes ago and the dashboard
observed its checks just now, while the publisher's last task report could
be older. Opening the check makes its own start and finish times easy to place.
The [DASH-43 review](../archived/DASH-43-check-typography.md#result) separated
the text visually but left “Last reported” beside “Checks observed just now”.

## Trust boundary

**Evidence over assertion.** GitHub supplies workflow and check event times.
The check read supplies an observation time. A fresh read of unchanged text
does not establish when the publisher wrote it. Never infer a report age,
freshness threshold or progress from that read. Keep delayed updates visible.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) supplies build
timing to [PipelineAge](../../../packages/client/src/TimeAge.tsx), which selects
start, source update or observation according to available evidence.
[GithubChecks](../../../packages/client/src/GithubChecks.tsx) groups the commit
and check observation above the rows and labels individual event times below.
It labels the read independently of the commit and discloses unknown report
time when a summary is present. CheckEvent pairs each supplied timestamp with
its age when the time parses and is in the past. Build landmarks and fallbacks
stay unchanged.

## Evidence

- With a fixed clock, show a build started eight minutes ago, a check started
  six minutes ago and a read two minutes ago. Refresh only the read. Verify
  that only the observation advances and no task timestamp appears.
- Compare a completed check with both event times against one missing them.
  Retain a report through a failed refresh and distinguish the previous
  observation from the update warning. Reuse the [retained report scenarios](../../../e2e/github-checks.spec.ts).
- Review compact and wall views with progress on and off. Ask which event each
  time describes and whether anyone can date the task report. Accessible text
  can prove label association. The visual review must judge likely confusion.

## Delivery

One `[patch]` for GitHub checks presentation and the board guide.

## Plan

Complete. [DASH-47](../active/DASH-47-plain-check-details.md) owns plain row placement.

## Execution log

The baseline placed “Last reported” against the SHA. The first pass separated
the clocks but wrapped the ISO value mid-date and pushed the second plain
provider below the fold. Keeping the exact value together in smaller type
restored that provider’s name at 405 × 407.

## Closeout review

[Refreshes the check read](../../../packages/client/test/PipelinePanel.test.tsx#L151)
rerenders with only the observation changed. The old display lacked the read
label. Both starts stay fixed and the preview carries only the publisher text.
[Supplied events](../../../packages/client/test/GithubChecks.test.tsx#L176)
compares a completed pair against an undated sibling. The former generic labels
failed to identify check events. [Delayed refresh](../../../e2e/github-checks.spec.ts#L709)
aborts the next poll and keeps a three-minute-old check read beside the delay
warning even though the build was confirmed one minute ago.

Compared packaged Chromium at 405 × 407 and 620 × 406 with progress on and
off. “Checks read just now” alongside “Report time unknown” makes the limit
visible even when the publisher writes “Running now”. The [missing warning
and both previews](../../../e2e/github-checks.spec.ts#L225) still fit. A long
expanded report or the second plain summary can require scrolling.

## Result

The build, check events and dashboard read have distinct labels. Polling,
cache and failure handling are unchanged. This visual judgment cannot establish
how every viewer interprets publisher text or when it was written.
