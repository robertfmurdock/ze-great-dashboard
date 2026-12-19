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

PipelinePanel places the workflow step, tests, GithubChecks and timing over
the running animation. The compact check preview still uses one line with
an ellipsis. Give the report room to wrap and keep motion clear of the text.
Judge the result with the row closed and with other builds in view.

## Evidence

- Reproduce the 1700 × 1440 board with a two-line panel title, Build › Build,
  tests pending, branch, elapsed and estimated duration, start age and motion.
  Use representative tasks `:tools-tests:tagger:test` and
  `:tools-tests:tagger:build` in separate readings. The screenshot hides the
  actual suffix. Ask Rob to identify each task and the workflow step at a glance.
- Extend the [browser replay](../../../e2e/github-checks.spec.ts) to expose
  clipping of the distinguishing suffix before fixing it. The short `:app:test`
  example in [DASH-17](../archived/DASH-17-check-progress-legibility.md#evidence)
  cannot reveal this failure. Text present in the DOM can still be invisible.
- Review moving and paused views, populated test totals and a failing neighbor.
  Check longer reports still disclose omissions and open to the complete text.

## Delivery

`[patch]` client presentation only. Preserve generic check reports across producers.

## Plan

Capture the narrow baseline, prove clipping, then deliver the layout and regression
test together. Compare before and after with Rob at the pictured size and on a
wider panel. Follow [motion design](../../motion-design.md).

## Execution log

Opened from Rob's running Gradle screenshot for commit `60d68b8`.
The folded view at 8:37 against an 8:14 estimate still clips the task. Include
that overrun beside the neighboring running dashboard build in the comparison.
