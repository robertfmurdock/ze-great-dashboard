---

area: test-architecture
review: design
---

# DASH-120 — Measure local check time on a quiet machine

## Outcome

Find out how often the current local gate finishes under 40s and under
35s on a quiet developer machine. Decide whether a different worker
budget or script reuse makes a difference a developer can reliably feel.

## Trust boundary

**Parked until RoB has a quiet window.** Run one check at a time.
Keep Docker, integrations, tracing, browser isolation and release evidence
the same. Leave user caches intact. A faster run with missing work,
different skips or broken HTTP revalidation cannot establish a win.

## Feature flow

Run `npm run check` from one revision. The [stage graph](../../../scripts/check.mjs)
starts the [browser runner](../../../scripts/test-browser.mjs) after the
package build. One installed worker overlaps the main workers. Follow the
[reports](../../test-architecture.md#reports) to the last stage to finish.
Save each summary and JUnit results privately before the next run replaces them.

## Evidence

Record revision, machine, CPU count, power mode, competing load and browser
mode. Keep individual elapsed times, median, range and counts below each
target. Compare case identities and skips, including installed and nested
published checks. Note any evidence the ledger cannot supply. Separate
worker starts, Testmints setup time and the gap between the last workers
from elapsed gate time.

## Delivery

`[none]` Record findings in the [browser audit](../../logs/browser-test-audit.md).
Remove temporary probes. Leave defaults unchanged and add no routine run.
Keep CI timing on [DASH-92](../archived/DASH-92-browser-preparation.md).

## Plan

1. Record a first run separately if the machine needs warming. Time five
   unchanged warm checks. If competing work returns or timings keep drifting,
   save the observations and resume another day. The baseline alone is a
   useful stopping point.
2. If browsers determine the wait, try **3, 4, 5, 6 and 8 total workers**,
   reserving one for installed checks. Vary only the local budget in the
   runner. Passing Playwright arguments skips the installed suite. Screen
   in mixed order, then alternate the best candidate with the default for
   at least three pairs. Compare gains with baseline variation and report
   regressions. See [the original overlap trial](../../logs/browser-test-audit.md#sharing-six-workers).
3. If time permits, hold the budget fixed and alternate existing
   [immutable script reuse](../../logs/application-freshness.md#follow-up-on-sharing-assets)
   on and off. Count cold loads and hits separately from full gate time.
   Preserve real cache and header assertions.
4. Revisit [archive sharing](../../logs/browser-test-audit.md#when-sharing-added-a-wait)
   only if packing repeatedly delays the last worker enough to exceed the
   observed noise. Otherwise record why the earlier decision stands.

## Execution log

Opened after the loaded trials swung from 45.6s to 139.5s with the same
archive strategy. No quiet baseline yet.

2026-12-22 — [Warm-up under load](../../logs/browser-test-audit.md#2026-12-22--dash-120-warm-up-under-load)
passed in 44.2s. Competing work persisted before and after the check.
Resume at step 1 with all five quiet runs outstanding. Capture the temporary
published log during each run to compare the nested cases.
