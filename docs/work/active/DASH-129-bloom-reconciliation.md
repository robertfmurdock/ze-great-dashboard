---

area: pipeline-motion
review: design
---

# DASH-129 — Keep Bloom progress in sync with elapsed time

## Outcome

Can the browser move the frontier between readings while viewers still see
the same progress as the elapsed clock after a clock change or resume?

## Trust boundary

[Evidence over assertion](../../implementation-status.md#product-principles).
The upstream reading owns run identity, start, estimate and status. Local
time projects elapsed progress. Reaching 100% never proves completion.
Keep elapsed text and status readable with motion paused or reduced.

## Feature flow

[RunningTreatment](../../../packages/client/src/RunningTreatment.tsx) gives
the field and readout separate views of [run time](../../../packages/client/src/running-timing.ts).
Try native interpolation only for estimated, advancing [Bloom](../../../packages/client/src/TelemetryBloomField.tsx).
Keep one source of elapsed time. Use existing readout wakes, new readings
and visibility restoration to compare animation time with wall time.
Avoid waking the panel or measuring layout to make that comparison.

## Evidence

- First reproduce the discarded prototype with a ten-minute estimate.
  At 2:06 advance wall time alone by one minute. The readout should show
  3:06 and the frontier should reach 31% by the next elapsed second,
  even without a poll. Disabling correction should leave it near 21%.
  Check the opposite direction and a return to visibility separately.
- Use Testmints clock examples for the correction decision. Include ordinary
  jitter, identical readings, revised estimates, replacement runs, unknown
  duration and strict overdue timing. Choose and justify a drift tolerance
  from observed jitter. A stable reading must preserve animation phase.
- Extend the [existing browser evidence](../../../e2e/running-animations.spec.ts#L403)
  only where actual geometry or lifecycle matters. Observe advancing width
  and continuous marker motion across a poll. Check pause, live reduced
  motion, resume, cancellation and demo rollover. Distinguish simulated
  clock changes from actual suspension and record any unverified lifecycle.
- Repeat the [paired measurements](../../logs/browser-test-audit.md#next-phase-for-bloom).
  Count corrections as well as commits. Reject a loop that restarts on every
  second, misses drift, or reintroduces a fast application clock.

## Delivery

One reversible trial. Keep the current path if equivalence or savings are
unclear. Use `[none]` for findings alone or `[patch]` for verified Bloom-only
savings with a working fallback. No polling or configuration changes.

## Plan

1. Capture the current rendering, reproduce the discrepancy, then trial
   correction on the existing clock with an immediate check on resume.
2. Compare against the unchanged rendering under the same workload.
   Keep only the smallest justified change and its regression evidence.
   Remove temporary probes and record the decision before any wider use.

## Execution log

Starting evidence comes from [the original Bloom trial](../../logs/browser-test-audit.md#can-the-browser-own-progress).
