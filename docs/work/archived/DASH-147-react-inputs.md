---

area: client
review: design
---

# DASH-147 — Keep elapsed time and diagnostics current through React updates

## Outcome

A viewer can trust the age, progress and diagnostics on a board between
polls. Give React explicit inputs for time and browser evidence so the
[compiler trial failures](../../logs/browser-test-audit.md#what-the-react-compiler-missed)
cannot recur when React reuses calculations.

## Trust boundary

Evidence over assertion. The run and reading timestamps come from the
authority. The browser owns elapsed time and retained diagnostics. A
fresh download does not prove the displayed count or open summary is
fresh. A moving animation does not prove the elapsed readout advanced.

## Feature flow

- The [elapsed clock](../../../packages/client/src/useElapsedTime.ts)
  exposes one cached wall-time sample per timestamp, cadence and estimate.
  [Running timing](../../../packages/client/src/running-timing.ts) and
  [age](../../../packages/client/src/TimeAge.tsx) derive their displays
  from it. [Widget response age and staleness](../../../packages/client/src/WidgetRequestPanel.tsx)
  use one sample. This follows [React's clock guidance](https://react.dev/reference/rules/components-and-hooks-must-be-pure#components-and-hooks-must-be-idempotent)
  using the [external store contract](https://react.dev/reference/react/useSyncExternalStore)
  so the first committed frame can use the new run's time.
- The [browser store](../../../packages/client/src/diagnostics.ts) publishes
  events, retention and incidents in one snapshot. [Diagnostics](../../../packages/client/src/Diagnostics.tsx)
  and [Update Activity](../../../packages/client/src/UpdateActivity.tsx)
  project open views from the subscribed evidence. The download still
  captures the current store on demand.

## Evidence

Reproduce the [stale button](../../logs/browser-test-audit.md#what-the-react-compiler-missed)
and [frozen clock](../../logs/browser-test-audit.md#a-moving-clock-and-a-frozen-result)
in the packaged client with the same temporary Babel integration and
no opt-outs. Repeat after the fix. Check the count and open details
against the download, including an update with unchanged event count.
Check clock jumps without a poll, age boundaries, run replacement,
progress and cleanup. Reuse existing examples and prove each new
assertion catches the intended fault. Verify the affected functions
actually compiled.

## Delivery

Ship the client fixes and durable behavior tests. Keep the existing
PanelRenderer wrapper. Remove all compiler dependencies, trial wiring
and probes. Compiler adoption remains separate.

## Plan

Implemented both fixes. The [packaged trial](../../logs/browser-test-audit.md#keeping-time-and-evidence-current-when-react-reuses-work)
records the regressions, verification and limits.

## Execution log

Opened from [DASH-146](DASH-146-react-compiler.md) to address
the two patterns independently of compiler adoption.

Reproduced both failures before changing production code. The first
compiled gate exposed a disagreement between the request widget's
ten-second clock and the response label's minute clock after a wall
time jump. Made them share the response clock and reran the same test.

## Closeout review

### Test walkthrough

- The [widget timeout](../../../e2e/remote-panel.spec.ts#L429) opens
  Diagnostics before failure. The prior compiled count was 1 against
  10 exported events. It now agrees with the file and open details.
  [Replacing expired evidence](../../../packages/client/test/Diagnostics.test.tsx#L114)
  caught a missing notification with the count still at one.
  [Incident persistence](../../../packages/client/test/diagnostics.test.ts#L263)
  caught mutation of earlier snapshots and fresh identities on reread.
- A [request between timeline ticks](../../../packages/client/test/UpdateActivity.test.tsx#L44)
  was missing with the old schedule-only projection. It now appears
  immediately without waiting for another tick or poll.
- Reusing a clock across input changes broke both [replacement age](../../../packages/client/test/TimeAge.test.tsx#L9)
  and [waking an idle field](../../../packages/client/test/animation/running-timing.test.ts#L117).
  Ignoring [visibility](../../../packages/client/test/animation/running-timing.test.ts#L140)
  left the readout at one second after a jump to 13.75 seconds.
  A temporary replacement and unmount test found two orphan timers
  with either cleanup removed and none with both restored.
- The existing [Bloom jump](../../../e2e/running-animations.spec.ts#L425)
  and [marker movement](../../../e2e/running-animations.spec.ts#L473)
  both failed with the old compiled clock and passed after the fix.

### Whole-change review

Clock subscriptions own sampling and cleanup. Store writes replace
snapshots without recalculating every view. Retention, export shape,
polling and widget permissions are unchanged. Existing panel memoization
remains in place.

## Result

The compiled gate passed without opt-outs. Live Auth0 credentials
were unavailable. Removed trial tooling and probes. No compiler
adoption or performance claim is part of this patch.
