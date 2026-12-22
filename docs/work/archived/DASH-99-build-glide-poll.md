---

area: test-architecture
review: standard
---

# DASH-99 — Separate waiting for the next build poll from observing motion

## Outcome

Exercise the same real status and branch transitions without spending
browser time stepping through unrelated frames before the reading changes.

## Trust boundary

A final position cannot prove that motion started from the previous position
or retargeted from the live midpoint. Keep focus and both reduced-motion
paths observable.

## Feature flow

[Build motion cases](../../../e2e/running-animations.spec.ts#L736)
observe the change on the rendered panel. Jump to the next scheduled
poll. At the resulting DOM mutation, hold the browser animation and
measure its start and midpoint. Let it finish or interrupt it from
that position. See the [original risks](../../logs/build-panel-motion-log.md).

## Evidence

Compare all four cases with one worker and the same build. Measure Testmints
phases across repetitions. Break a moving element or interruption and
reduced-motion handling independently. Keep real frame evidence.

## Delivery

`[none]` Test changes only. Use the existing main Playwright run.

## Plan

Complete. Advance directly to each poll in all four cases.

## Execution log

The retargeting case was among the slowest on CI and in two local gates.

Alternated the original and changed clock calls twice with one worker,
three repetitions per case in each run. Rebuilt restored production code
after the fault controls. [Timing evidence](../../logs/browser-test-audit.md#skip-the-wait-before-the-glide).

## Result

Playwright elapsed went from 15.4s to 7.1s and from 15.5s to 6.9s.
All 48 normal executions passed. No new helpers or tests.

## Closeout review

### Test walkthrough

Removing the branch marker broke the start check. Cancelling before
taking the snapshot changed the interrupted start from 157.37 to 119.92.
Ignoring the preference change left one active animation. Ignoring the
initial preference broke the direct-update check. Each control failed
the intended assertion.

### Whole-change review

The subject is motion across a reading change. These examples need the
next timeout and actual browser geometry. No assertion depends on intervening
callbacks before that poll. Kept the separate frame-by-frame marker tests,
focus observations and native completion promises.
