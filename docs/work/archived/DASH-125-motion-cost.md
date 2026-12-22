---

area: test-architecture
review: design
---

# DASH-125 — Count active panel work

## Outcome

Which work scales with active builds, including heavy check reports?

## Trust boundary

Follow [evidence over assertion](../../implementation-status.md#product-principles).
Keep the reading authoritative and respect [motion preferences](../../motion-design.md).

## Feature flow

The [existing browser runner](../../../scripts/test-browser.mjs) served the production client with controlled [pipeline readings](../../../e2e/running-animations.spec.ts). Counted browser work alongside direct component calls.

## Evidence

Compare 1, 4 and 10 panels in the existing browser runner. Count commits, DOM mutations, layouts, style recalculations and frames. Vary progress, motion preference and treatment. Confirm component renders separately.

## Delivery

`[none]` Investigation only. Keep quiet timing on [DASH-120](../active/DASH-120-quiet-machine.md).

## Plan

Prioritize clocks with no moving progress, then isolate the active clock from check reports.

## Execution log

See [the clock investigation](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard).

## Closeout review

### Evidence walkthrough

The [baseline](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard) includes ten panels and a wide three-report fixture. Discarded a compact fixture that hid the reports.

### Whole-change review

Per-panel writes scaled with panel count. React can batch updates across panels. Neither root commits nor frame callbacks measure CPU cost directly.

## Result

See the [browser work audit](../../logs/browser-test-audit.md#who-owns-time-on-the-dashboard) for measurements and limits.
