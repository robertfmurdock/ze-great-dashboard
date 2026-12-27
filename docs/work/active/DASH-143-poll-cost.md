---

area: test-architecture
review: design
---

# DASH-143 — How much work does one poll cause in unrelated panels?

## Outcome

Decide whether isolating a panel refresh would make a busy board cheaper
to update. Identify the first expensive step that grows with the number
of unchanged panels. Close with the measurements if there isn't one.

## Trust boundary

Evidence over assertion. The board owns shared attention and diagnostics.
Each panel must still respond to its own readings, age changes and Pause.
The deduplicated `panel-rendered` diagnostic describes the reading.
Counting those events would miss repeated work on the same reading.

## Feature flow

Follow one scheduled request through [publication](../../../packages/client/src/usePanelSignals.ts),
the [board grid](../../../packages/client/src/App.tsx) and
[panel selection](../../../packages/client/src/panel-registry.tsx).
Distinguish work at request start, response and completion. Identify which
inputs actually changed for a neighboring panel.

## Evidence

- Start with a settled board with a finished build and idle neighbors. Let one panel refresh
  while its neighbors stay between polls. Repeat with several visible
  neighbors at the same panel size. Match each observation with an equally
  long quiet interval. Confirm request counts and the resulting reading.
- Separately change a neighbor's status and confirm its visible change
  registers in the probe. Distinguish component calls, committed updates,
  layout and paint. Use browser traces to locate costly work. A higher
  call count alone earns no change.
- For any trial, prove a fresh timestamp on equal data still advances,
  failure and recovery reach the panel and attention rail, diagnostics
  stay current and Pause reaches an otherwise unchanged panel. Temporarily
  drop a real update to show the relevant assertion catches stale output.

## Delivery

`[none]` for findings. Remove probes and trial changes. Keep implementation
and durable behavior tests on a follow-up only if the benefit repeats.

## Plan

1. Use one real dashboard document and controlled responses. Adapt the
   [Testmints activity example](https://github.com/robertfmurdock/testmints-js/tree/9708b4b/examples/activity)
   locally to sample work around exercise and verify. Match samples to
   the actual attempt before temporary reports disappear. Treat missing
   samples as unknown. Phase boundaries alone cannot assign causality.
2. If traces implicate unchanged panels, try the smallest local change
   that skips the measured work. Repeat with probes off using the
   [focused comparison](../../test-architecture.md#compare-focused-browser-runs).
   Report browser work and elapsed time separately.
3. Record the decision, workload and limits in the audit. Stop if shared
   updates explain the cost or the trial only improves the counter.

## Execution log

[The earlier clock investigation](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished)
isolated idle work. [This question](../../logs/browser-test-audit.md#what-does-one-refresh-cost)
starts when the next real reading arrives.
