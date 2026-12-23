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

Run one check at a time.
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

## Execution log

Opened after the loaded trials swung from 45.6s to 139.5s with the same
archive strategy. No quiet baseline yet.

2026-12-22 — [Warm-up under load](../../logs/browser-test-audit.md#2026-12-22--dash-120-warm-up-under-load)
passed in 44.2s. Competing work persisted before and after the check.
Resume at step 1 with all five quiet runs outstanding. Capture the temporary
published log during each run to compare the nested cases.

2026-12-22 — After applications closed, completed five warm checks, a
mixed worker screen and three alternating pairs. Restored the runner.

## Result

[Timings and workload comparison](../../logs/browser-test-audit.md#2026-12-22--five-warm-checks-and-a-worker-comparison)
show a 41.137s baseline median. None of five beat 40s. Eight workers
saved a median 2.803s across pairs and beat 40s in all three. No run
beat 35s. Keep defaults unchanged. Reopen for a fixed-budget comparison
of [script reuse](../../logs/application-freshness.md#follow-up-on-sharing-assets)
if a quieter window makes the optional trial useful.

## Closeout review

The browser runner retained one installed worker and ran the full main
suite even at the smallest budget. JUnit and nested titles matched across
runs. The log capture race prompted a repeat with stable inputs. No
behavior changed or new tests were needed.

The main suite determined the wait. Slower publishing and installed
checks still finished earlier at eight workers. No repeated packing delay
justified another [archive trial](../../logs/browser-test-audit.md#when-sharing-added-a-wait).
Indexing picked up after the pairs and two CPU samples showed 59–64%
idle, so we stopped before varying script reuse. Load was sampled between
runs and its exact onset is unknown.
