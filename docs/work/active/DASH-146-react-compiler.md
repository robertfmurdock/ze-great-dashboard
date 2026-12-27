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

Recheck [React's installation guidance](https://react.dev/learn/react-compiler/installation#vite)
against the installed Vite plugin. Start with its documented Babel
integration via `reactCompilerPreset` in the [client build](../../../packages/client/vite.config.ts).
The installed plugin also offers an experimental Rust port. Revisit
that choice if React's recommendation changes.

Follow the compiled client through the [CDN import map](../../../packages/client/vite-cdn.ts)
to a cold packaged browser. Verify the generated `react/compiler-runtime`
import resolves with the pinned React version and a real board starts.
Trace a poll from [Dashboard](../../../packages/client/src/App.tsx) to
[PanelRenderer](../../../packages/client/src/panel-registry.tsx). Use
compiler diagnostics and generated output to identify optimized and
skipped components and hooks, especially at the caller and around
[observation age](../../../packages/client/src/TimeAge.tsx).

## Evidence

Repeat the [finished pipeline workload](../../logs/browser-test-audit.md#how-one-poll-reached-every-finished-build)
and [timestamp measurement](../../logs/browser-test-audit.md#time-until-the-observation-changed)
from [DASH-145](../archived/DASH-145-panel-refresh.md). Vary only the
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

1. Confirm the toolchain and reproduce the baseline and control.
2. Verify compilation and packaged startup, then compare both compiled
   variants against the same behavior and workload.
3. Review the tradeoffs, record the recommendation and verify the clean
   project with `npm run check`.

## Execution log

Opened after the [panel refresh optimization](../archived/DASH-145-panel-refresh.md)
to test whether React can provide the same benefit automatically.
