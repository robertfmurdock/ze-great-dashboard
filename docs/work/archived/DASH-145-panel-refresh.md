---

area: test-architecture
review: design
---

# DASH-145 — Skip unchanged panels during schedule updates

## Outcome

Reduce browser work when one panel refreshes on a busy board.
[DASH-143](DASH-143-poll-cost.md) found a repeatable
reduction in callback time, with no demonstrated wall-clock win.

## Trust boundary

Evidence over assertion. Equal status can accompany a fresher observation.
A changed credential decision, failure, age or motion preference must
still reach the viewer.

## Feature flow

[Dashboard](../../../packages/client/src/App.tsx) keeps the schedule,
shared attention and diagnostics. React memo compares every prop
on [PanelRenderer](../../../packages/client/src/panel-registry.tsx).
Local timers and motion context still update descendants independently.

## Evidence

The [repeat measurement](../../logs/browser-test-audit.md#time-until-the-observation-changed)
checks callback work and time to the DOM change separately. The gate
checks observable behavior without timing thresholds.

## Delivery

`[patch]` reduces work during polling. No change to readings or schedules.

## Plan

Implemented and verified the default comparison at the grid boundary.

## Execution log

Opened from the two nine-panel trace comparisons. RoB asked to carry
the change through implementation. Repeated the original workload with
a timestamp observer to investigate the elapsed spread.

## Closeout review

### Test walkthrough

- [Polling composition](../../../packages/client/test/App.test.tsx#L414)
  settles on a five-minute-old passed build, releases an equal result with
  a fresh observation and checks for “Observed just now” and Passed.
  A temporary comparison that ignored new readings after the first
  envelope failed on the missing fresh age. Default comparison passed.
- The [browser trial](../../logs/browser-test-audit.md#skipping-unchanged-panel-props)
  checked failure, recovery, attention and diagnostic downloads.
  [Widget withdrawal](../../../e2e/widget-upgrades-deployments.spec.ts#L12)
  and [Pause](../../../e2e/widget-motion.spec.ts#L157) exercise permission
  and context changes. Both [age scenarios](../../../packages/client/test/PipelinePanel.test.tsx#L334)
  also passed when temporarily routed through PanelRenderer.

### Whole-change review

The board still projects attention and reports diagnostics. Comparing all
props lets a new envelope or grant reach the renderer even when the build
status stays the same. No polling or child timer changes were needed.

## Result

Skipped unchanged panel work. Callback time fell again on nine finished
pipelines with no observed delay to the DOM update. Mixed workloads and
end-to-end speedups remain unproven.
