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
Clarify the scope of those labels where the clocks meet. Preserve the build
landmarks and existing fallback meanings.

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

Expect one `[patch]` for labels and grouping in GitHub checks. Leave polling,
caching, timestamps, failure policy and unrelated panels unchanged.

## Plan

Capture the controlled clocks at 405 × 407 and wall size before editing.
Compare the proposed labels through refresh and failure, verify accessible
meaning and recheck space for the second report and missing-check warning.
