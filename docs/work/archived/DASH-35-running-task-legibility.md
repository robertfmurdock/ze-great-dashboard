---

area: github-checks
review: owner
---

# DASH-35 — Make the running task readable on a crowded build panel

## Outcome

A teammate looking at ze-great-tools-build can identify the last reported task
without clicking, scrolling or waiting for the animation to move. At about
405 × 407 px, “Running now · :tools-tests:tag…” loses the distinguishing end
of the task. The animated blocks compete with the report and timing text.

## Trust boundary

Apply [legibility over decoration](../../implementation-status.md#product-principles).
Keep the workflow step distinct from the check's last report. Preserve native
status, commit, observation age and warnings. A fresh poll cannot prove the
task is still running. Keep the producer's words intact in details.

## Feature flow

PipelinePanel groups the workflow step and tests above GithubChecks and the
timing below it. When compact check facts accompany a running field, the
field fills the panel at reduced intensity behind brighter labels. The closed preview
wraps to two lines and keeps inline code together when it fits. Opening the
row reveals the original report.

## Evidence

- Reproduce the 1700 × 1440 board with a two-line panel title, Build › Build,
  tests pending, branch, elapsed and estimated duration, start age and motion.
  Use representative tasks `:tools-tests:tagger:test` and
  `:tools-tests:tagger:build` in separate readings. The screenshot hides the
  actual suffix. Ask Rob to identify each task and the workflow step at a glance.
- Extend the [browser replay](../../../e2e/github-checks.spec.ts) to expose
  clipping of the distinguishing suffix before fixing it. The short `:app:test`
  example in [DASH-17](DASH-17-check-progress-legibility.md#evidence)
  cannot reveal this failure. Text present in the DOM can still be invisible.
- Review moving and paused views, populated test totals and a failing neighbor.
  Check longer reports still disclose omissions and open to the complete text.

## Delivery

`[patch]` client presentation only. Preserve generic check reports across producers.

## Plan

Accepted on 2026-12-19. Further observations can inform later changes.

## Result

Rob accepted the tuned [full-panel motion](../../motion-design.md) and
two-line preview. The [browser replay](../../../e2e/github-checks.spec.ts)
shows both representative task endings in full with the row closed.
The original screenshot's actual suffix remains unknown. Longer reports
can still require opening the row. [DASH-36](../active/DASH-36-check-details-overflow.md)
covers reading the expanded report.

## Execution log

Opened from Rob's running Gradle screenshot for commit `60d68b8`.
The folded view at 8:37 against an 8:14 estimate still clips the task. Include
that overrun beside the neighboring running dashboard build in the comparison.

The 1700 × 1440 replay uses a representative two-line label including the
branch. The packaged browser showed only 84% of the test task's width.
With wrapping alone, the animation still began at x=17 while the report
extended to x=346. The first fix put the field in the source margin. Rob pointed
out that this broke the intended scale of the animations. The new replay
caught the field at 60 px wide inside a 403 px panel interior. Restoring
full size and adjusting contrast preserves the composition.

## Closeout review

### Component map

[PipelinePanel](../../../packages/client/src/PipelinePanel.tsx) passes its
compact check decision to RunningField. [RunningField styles](../../../packages/client/src/RunningField.module.css)
brighten muted labels and set the field intensity. Telemetry bloom and
release transit can show more of their diffuse backgrounds. Flight path
gets a smaller increase because the runway crosses the timing text.
[GithubChecks styles](../../../packages/client/src/GithubChecks.module.css)
bound the preview and mark overflow. The existing check disclosure owns the
producer text, native state, commit, observation age and warnings.

### Test walkthrough

Both “shows the entire reported” cases in the [replay](../../../e2e/github-checks.spec.ts)
check the full task and workflow step in the viewport, overdue timing, age
and field dimensions against the panel interior. The prior preview failed both suffix checks.
The narrow strip failed both full-size checks. Limiting the task itself to
6em still passed the viewport check. The new overflow assertion caught 85 px
and 94 px of hidden text in the two readings.
“Fits three check rows” covers the competing rows at laptop and wall sizes.

### Whole-change review

Compared moving and reduced-motion views alongside a running build with
1,248 tests and a failed deploy. The wider panel shows more of the report.
Reviewed all six running fields with motion enabled and reduced. The
compact layout uses the existing grouping and disclosure, so no new
producer parsing or state is needed.
