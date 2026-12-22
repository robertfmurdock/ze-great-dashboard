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

[RunningTreatment](../../../packages/client/src/RunningTreatment.tsx) uses the [readout cadence](../../../packages/client/src/running-timing.ts) on estimated Bloom fields. The browser interpolates a [registered percentage](../../../packages/client/src/TelemetryBloomField.module.css) on [RunningField](../../../packages/client/src/RunningField.tsx). Start and estimate changes replace the animation. Polls, elapsed seconds and visibility restoration can seek it in either direction.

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

Complete. See the review below.

## Execution log

See [the paired measurements](../../logs/browser-test-audit.md#next-phase-for-bloom).

## Closeout review

### Test walkthrough

[Bloom catches up](../../../e2e/running-animations.spec.ts#L403) jumps one minute between five-minute polls. With correction disabled, the text advanced but measured progress reached only 21.89% against 31%. [Clock examples](../../../packages/client/test/animation/running-timing.test.ts#L9) cover both directions and ordinary jitter. Existing marker and demo tests cover reversal and rollover.

### Whole-change review

The only extra browser scenario checks actual animation time against a controlled wall clock. The field has its own seconds timer so it can reconcile independently of the readout. No new runner, shared board state or polling. See the audit for simulated lifecycle limits.

## Result

Keep reconciliation for Bloom. Other treatments and browsers without native support retain the existing progress path.
