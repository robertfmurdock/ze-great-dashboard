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

[Polling](../../../packages/client/src/usePanelSignals.ts) publishes an
in-flight schedule, the envelope and then the next due time.
[Dashboard](../../../packages/client/src/App.tsx) maps the visible grid
on each pass. Attention depends on the readings. The schedule goes to
Update Activity. [PanelRenderer](../../../packages/client/src/panel-registry.tsx)
receives neither the schedule nor the whole signal map. A finished
neighbor kept every prop by identity across all three commits. Its age
timer and the board's motion context can still change independently.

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

Closed with measurements. [DASH-145](../active/DASH-145-panel-refresh.md)
owns the implementation decision and durable regression coverage.

## Execution log

[The earlier clock investigation](../../logs/browser-test-audit.md#what-kept-rendering-after-a-build-finished)
isolated idle work. [This question](../../logs/browser-test-audit.md#what-does-one-refresh-cost)
starts when the next real reading arrives.

Adapted the [Testmints activity example](https://github.com/robertfmurdock/testmints-js/tree/9708b4b/examples/activity)
to count requests by panel around exercise and verify. Matched attempts
before cleanup. Used Chromium traces to locate the three passes and
[focused runs](../../test-architecture.md#compare-focused-browser-runs)
to measure elapsed time separately.

## Closeout review

### Evidence walkthrough

The [poll audit](../../logs/browser-test-audit.md#how-one-poll-reached-every-finished-build)
covers the quiet intervals, seven timestamp changes, separate neighbor
failure and recovery, stale timestamp fault, diagnostics and Pause.
It distinguishes a committed component update from a browser paint.

### Whole-change review

The board still needs schedule changes. The first opportunity is to
skip unchanged renderers under the grid. Moving ownership of polling
or diagnostics would expand the change beyond the evidence.

## Result

The [local trial](../../logs/browser-test-audit.md#skipping-unchanged-panel-props)
saved about 1.4–1.5ms of callback work per nine-panel refresh in two
comparisons. No claim about mixed workloads or gate speed. Removed the
trial and probes. No shipped behavior changed.
