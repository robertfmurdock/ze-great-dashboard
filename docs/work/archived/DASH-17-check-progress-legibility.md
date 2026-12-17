---

area: github-checks
review: owner
---

# DASH-17 — Make running check reports easy to read across a busy board

## Outcome

At a glance, a teammate can answer three questions with the check rows closed.
Which Gradle task was last reported? How many tasks finished? Which browser shard
was running? They can still spot a failed workflow or a missing Security scan.

[DASH-16](../active/DASH-16-github-check-progress.md#result) made the reports visible. In the
full-width example, the check name repeats as the title, Markdown punctuation competes
with the task name, and the disclosure is larger than the report. The next test is
whether the useful words stand out when other panels compete for space.

## Trust boundary

Follow [legibility over decoration](../../implementation-status.md#product-principles).
The workflow owns its result. Each producer owns its words, counts and elapsed times.
Keep **Last reported**, native status, commit attribution
and any ambiguity, stale or unavailable warning legible without color or motion.
A fresh poll must never make an abandoned task look live.

Keep output inert. Give simple heading, bullet and inline code delimiters a quieter
visual treatment. Preserve literal punctuation when ambiguous, including task paths,
flags and unmatched backticks. Keep the complete original in details. No HTML,
remote resources, producer-specific parsing, inferred progress or ticking counters.

## Feature flow

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) groups activity and test
totals above the checks, then branch, timing and age below. Only panels with prerelease
progress configured use this layout. [GithubChecks](../../../packages/client/src/GithubChecks.tsx)
uses a native disclosure per run. Tap the row or press Enter to read the full text and
metadata. Keep warnings outside the disclosures. Same-name runs show their providers when
available. A shared running label applies only when every listed check is in progress.

## Evidence

Compare the same populated board before and after at 1366×768 and 2560×1440.
Put the build beside test totals and a failing neighboring panel. Include a half-width
build and retain the [full-width replay](../../../e2e/github-checks.spec.ts) as a control.

- Replay a sanitized Gradle report from the plugin alongside Browser tests and
  Security scan. If no capture is available, label the [representative example](../active/DASH-16-github-check-progress.md#evidence)
  and record the gap. With details closed, ask a reviewer to identify `:app:test`,
  12 finished tasks and Firefox shard 3 of 8 without scrolling the example panel.
  Check that all three native statuses remain visible. A viewport assertion alone
  passed for the old hierarchy and cannot establish reading order or emphasis.
- Try a long task path, a one-line report and a paragraph whose key detail falls
  beyond the cutoff. Verify visible omissions, no horizontal overflow and exact
  recovery in details. Compare literal `--scan`, unmatched delimiters and image
  markup with their inputs. Check that no image request fires.
- Refresh one of two same-name runs, then complete it while its sibling continues.
  Verify the correct report changes, focus survives and the association warning
  stays visible. Repeat with stale evidence and a failed check read. A prominent
  old report must never obscure either warning or the independent workflow result.

Use component tests for text fidelity and browser tests for clipping, focus and
requests. Restore the old styling for a comparison to show which visual improvement
the new evidence distinguishes. Record the reviewer's reading of both captures.

## Delivery

The first `[patch]` kept separate disclosures. Following RoB's review, a second
`[patch]` makes every check in a progress panel tappable. Only selected checks get
previews. Keep supported boards unchanged. No new settings, dependencies, permissions
or upstream reads.
Update the board guide if preview limits change. Share the comparisons with RoB
for [DASH-16 owner review](../active/DASH-16-github-check-progress.md#plan). Graduation remains
a separate decision and requires no consumer adoption.

## Owner review

RoB found the first pass too busy and suggested tapping for details. These comparisons
use the same representative Gradle output and synthetic browser and scan reports with
the panel reduced to six rows. No sanitized live Gradle capture was available.
The build now includes telemetry bloom, test results, branch, estimated and elapsed
duration and start age. Compare at native size with the rows closed.

| Board  | Previous layout                                           | Tap for details                                          |
| ------ | --------------------------------------------------------- | -------------------------------------------------------- |
| Laptop | [1366×768](../../assets/dash-17/compact-before-1366.png)  | [1366×768](../../assets/dash-17/compact-after-1366.png)  |
| Wall   | [2560×1440](../../assets/dash-17/compact-before-2560.png) | [2560×1440](../../assets/dash-17/compact-after-2560.png) |

RoB accepted the compact layout for now on 2026-12-17. No separate reading of
the task, count, shard and workflow status was recorded. The first comparison used a
tall panel with animation off ([laptop before](../../assets/dash-17/d17-before-1366.png)
and [after](../../assets/dash-17/d17-after-1366.png), [wall before](../../assets/dash-17/d17-before-2560.png)
and [after](../../assets/dash-17/d17-after-2560.png)).

## Result

The [animated comparisons](#owner-review) show the change from separate controls
(`a980648`) to tappable check rows (`3615a8e`). All three checks fit alongside
workflow evidence at both tested sizes. Revisit the layout if shorter panels
hide essential evidence. [DASH-16](../active/DASH-16-github-check-progress.md#plan)
retains the separate prerelease graduation decision.

## Closeout review

### Component map

The feature flow above replaces the column layout. [Row styles](../../../packages/client/src/GithubChecks.module.css)
limit each preview to one visual line. The three-line, 80-code-point input budget remains.
Narrow panels can stack name and activity. Mixed statuses, warnings, long names and open
reports can still require scrolling. All checks in an opted-in panel use rows, including
those without previews. Supported panels retain the separate Check summary control.

### Test walkthrough

- “fits three check rows beside animation, tests and timing” exposed the hidden Security
  scan on the laptop. It checks the task, space for the count and shard, all three names,
  shared status and competing evidence. Full-width replays cover selection, the disabled
  switch and image requests.
- “opens the full report and attribution” failed when tapping the task left the old
  disclosure closed. “opens the focused report with Enter” exercises keyboard operation.
  Component scenarios cover exact recovery and ambiguous punctuation.
- “same-name reports on a failed workflow” covers a long path, completion, focus, delayed
  polling and failed reads with the workflow result visible.

### Whole-change review

Keep the row keyed by run ID through completion. The shared header separates the producer's
last report from the time GitHub was read. The existing disclosure and text rendering
support this interaction without new state, upstream permissions or Markdown rendering.

## Process retrospective

The tall panel let us optimize prominence while missing competition for space. The animated
example caught the cutoff. Check actual words inside an ellipsized line because the whole
line box can be visible while the count is clipped.
