---

area: test-architecture
review: standard
---

# DASH-92 — Account for CI time before the first browser test

## Outcome

Identify which preparation step deserves attention on a clean runner. Give reviewers
enough evidence to decide whether to change that step or leave it alone.

## Trust boundary

A local warm Docker image can hide cold preparation. Keep the real Auth0 admission,
trusted certificate boundary, offline package install and independent consumer tree.
Do not include credentials, command output, paths or URLs in timings.

## Feature flow

[Check](../../../scripts/check.mjs) starts [browser preparation](../../../scripts/test-browser.mjs)
after the packages build. Auth0 setup and Compose now overlap on prebuilt Docker checks before
[consumer preparation](../../../scripts/test-widget-install.mjs). On CI the installed
child exits before dashboard fixture creation and the main child. The
[browser report](../../../scripts/browser-cost.mjs) counts overlapping
intervals only once. Startup outside them and cleanup remain unattributed.

## Evidence

The [CI comparison](../../logs/browser-test-audit.md#what-changed-on-ci) leaves 51.3s
outside the two children. Compare the existing full check locally and on the next
authorized CI runs. Use monotonic durations for sequential boundaries. Show what
remains outside them and retain case names, counts, skip and failure behavior.
Force one preparation failure to check missing data cannot look like a fast success.

## Delivery

`[none]` Reuse the existing report and invocations. Keep focused runs independent
of installed preparation. No deployment or workflow dispatch.

## Plan

Closed after a second matching clean-runner check.

## Execution log

Opened after comparing two successful push checks. The earlier run lacks installed
timings, so subtraction cannot identify the source of its improvement.

Added four monotonic intervals to the existing report without changing the
invocations. Auth0 measures the decision and any required token work together.
A passed step alone does not establish that the token case ran. Check its JUnit
entry. Focused runs mark consumer setup and the installed suite omitted.
Native runs omit Compose. Missing evidence is incomplete.

[Report tests](../../../scripts/check.test.mjs) pass a simulated nonzero Compose
result through the real timer and stage process. Marking exit 7 successful failed
the status check. Ignoring 11ms of consumer preparation failed the remaining-time
check. Only status and duration survive from the timed callback.

The first timed CI check spent 51.2s in Compose and 12.1s in Auth0 setup.
Dashboard creation took 1.5s. The report accounted for all but 1.3s of the
173.2s browser stage. Compose timing alone cannot identify an image pull
as the cause. No cache or runner change proposed from one observation.

The [second comparison](../../logs/browser-test-audit.md#which-preparation-cost-repeated-on-ci)
excluded a skipped token case and separated the later concurrent setup
from the two matching sequential runs.

## Closeout review

### Evidence walkthrough

The [failed Compose scenario](../../../scripts/check.test.mjs#L459)
checks the gate fails, later steps remain incomplete and private output
stays out of reports. The [overlap scenario](../../../scripts/check.test.mjs#L411)
guards against subtracting the same time twice. JUnit establishes whether
the packaged token case actually ran.

### Whole-change review

The reports distinguish the recurring wait from authentication even after
[DASH-106](DASH-106-browser-preparation.md) overlapped them. Further timers
would only help a narrower investigation inside Compose.

## Result

Compose took 51.2s and 67.9s on matching workloads. It deserves attention
first if preparation becomes a priority. The evidence cannot isolate image
transfer or justify a cache change.
