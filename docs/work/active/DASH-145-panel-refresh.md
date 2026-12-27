---

area: test-architecture
review: design
---

# DASH-145 — Skip unchanged panels during schedule updates

## Outcome

Reduce browser work when one panel refreshes on a busy board.
[DASH-143](../archived/DASH-143-poll-cost.md) found a repeatable
reduction in callback time, with no demonstrated wall-clock win.

## Trust boundary

Evidence over assertion. Equal status can accompany a fresher observation.
A changed credential decision, failure, age or motion preference must
still reach the viewer.

## Feature flow

[Dashboard](../../../packages/client/src/App.tsx) keeps the schedule,
shared attention and diagnostics. Try React memo with default comparison
on [PanelRenderer](../../../packages/client/src/panel-registry.tsx).
Keep local timers and motion context independent. Avoid a hand-picked
subset of props that could suppress a change.

## Evidence

Start from the [trial](../../logs/browser-test-audit.md#skipping-unchanged-panel-props).
Repeat the browser comparison with unchanged neighbors. Investigate the
elapsed spread before shipping. Keep the change only if the browser
benefit repeats without a reproducible user-facing delay.

Add durable coverage at the closest missing interface for a fresh
observation with equal data. Show that dropping that update fails it.
Reuse existing checks where they cover failure and recovery in the panel,
rail and diagnostics, age ticks, reading permission changes and Pause.
Verify behavior through the memo boundary. Keep timing and render counts
out of the gate.

## Delivery

A local rendering optimization with unchanged readings and polling policy.

## Plan

Review existing behavior coverage, repeat the trial and decide whether
the measured benefit warrants shipping the small change.

## Execution log

Opened from the two nine-panel trace comparisons.
