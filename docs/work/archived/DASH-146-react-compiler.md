---

area: test-architecture
review: design
---

# DASH-146 — Can React Compiler handle the dashboard’s rendering work?

## Outcome

Give maintainers a recommendation to adopt React Compiler, narrow its
scope or defer it. Favor the React team's recommended path when the
evidence is close. Keeping up with React and avoiding hand-maintained
memoization have value even if rendering speed stays flat. Demonstrate
what the compiler can take over and what it costs us.

## Trust boundary

A passed build can get older, a grant can be withdrawn and Pause can
change while the reading stays identical. A faster stale panel fails
the experiment. The dashboard owns correct updates and delivery of the
compiled client. The compiler decides which functions it can optimize.
A successful build alone says little about either.

## Feature flow

The [client build](../../../packages/client/vite.config.ts) temporarily
used [React's recommended Vite integration](https://react.dev/learn/react-compiler/installation#vite).
The [CDN import map](../../../packages/client/vite-cdn.ts) resolved both
runtime requests. [Dashboard](../../../packages/client/src/App.tsx)
remained uncompiled. The generated [PanelRenderer](../../../packages/client/src/panel-registry.tsx)
cached by props object identity. The existing wrapper checks the
individual props as polling changes the board.

## Evidence

Repeat the [finished pipeline workload](../../logs/browser-test-audit.md#how-one-poll-reached-every-finished-build)
and [timestamp measurement](../../logs/browser-test-audit.md#time-until-the-observation-changed)
from [DASH-145](DASH-145-panel-refresh.md). Vary only the
compiler and the explicit PanelRenderer `memo` wrapper.

| Compiler | Wrapper | Question                                                    |
| -------- | ------- | ----------------------------------------------------------- |
| Off      | Kept    | What does today's shipped code cost?                        |
| On       | Kept    | What does enabling the compiler add or save?                |
| On       | Removed | Can it preserve the saving without our manual optimization? |
| Off      | Removed | Does the workload still expose the original extra work?     |

- Alternate repeated builds and [focused runs](../../test-architecture.md#compare-focused-browser-runs)
  under equivalent conditions. Confirm request counts, fresh timestamps
  and quiet neighbors in every variant. Compare callback work, layout,
  paint and time to DOM change separately from runner elapsed time.
  Report spread, compressed client size, runtime requests, build and
  full gate cost, new dependencies and any ongoing exceptions.
- Check which tests actually run transformed code. Exercise the packaged
  candidate through age ticks, failure and recovery, attention and
  diagnostics, Pause and resume, animation progress and widget grant
  withdrawal. Reuse existing scenarios. Temporarily suppress a real
  timestamp update and confirm the stale reading fails verification.
- If the control no longer distinguishes the work, leave the speed
  comparison open. Reject variants that break delivery or observable
  behavior. Weigh repeatable regressions against demonstrated benefits.
  At comparable cost and correctness, prefer the recommended integration.
  Decide separately whether removing the wrapper is justified.

## Delivery

`[none]` for the experiment and findings. Remove trial wiring, dependency
changes and probes. Record the preferred configuration, evidence, limits
and rollback in the [browser audit](../../logs/browser-test-audit.md).
If adoption is warranted, scope the implementation and required checks
there and on a playable implementation card. Leave unrelated manual
memoization alone.

## Plan

Closed with a recommendation to defer. Keep the current React build
and manual wrapper. [Retry conditions](../../logs/browser-test-audit.md#decision-on-react-compiler)
are recorded in the audit.

## Execution log

Opened after the [panel refresh optimization](DASH-145-panel-refresh.md)
to test whether React can provide the same benefit automatically.

Checked default compilation, isolated a stale diagnostics count, then
found frozen running progress in the full gate. Discarded the early
timings and repeated all four variants in both orders after isolating
both faults.

## Closeout review

### Evidence walkthrough

- The [button and export comparison](../../logs/browser-test-audit.md#what-the-react-compiler-missed)
  exposed a stale count that opening details alone would have missed.
- The [clock check](../../logs/browser-test-audit.md#a-moving-clock-and-a-frozen-result)
  distinguished advancing age from frozen elapsed time. The compiler
  candidate passed the gate after both exclusions.
- The [four-way comparison](../../logs/browser-test-audit.md#does-automatic-memoization-replace-panelrenderers-wrapper)
  confirmed each refresh and its idle neighbors. Suppressing a publication
  failed the timestamp assertion. Unwrapping without compilation restored
  the original extra work.

### Whole-change review

The recommended toolchain worked with our production delivery path.
It required ongoing exceptions to preserve evidence and did not
eliminate the manual optimization. A newer compiler or different
workload could change that tradeoff.

## Result

Deferred. All trial changes were removed. The original build passed
the same gate with the same unavailable Auth0 case. No adoption
work is scheduled.
