---

area: test-architecture
review: standard
---

# DASH-108 — Reassess fresh setup after scheduling changes

## Outcome

Identify which remaining preparation is worth shortening on the local critical path.

## Trust boundary

Preserve real offline installation, fresh credentials, certificate separation and isolated services.

## Feature flow

Follow [browser timing](../../../scripts/browser-cost.mjs) through the [runner](../../../scripts/test-browser.mjs) and its [dashboard fixture](../../../scripts/browser-fixture.mjs).

## Evidence

Distinguish work hidden by concurrency from work delaying completion. Document what a cheaper alternative would lose.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Measure residual waits. Pilot a simplification if justified, otherwise record the stopping point.

## Execution log

Opened from the [local critical path review](../../logs/browser-test-audit.md#local-critical-path-review).
