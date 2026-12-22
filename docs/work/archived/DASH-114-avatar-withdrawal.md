---

area: test-architecture
review: standard
---

# DASH-114 — Follow a real avatar from approval to withdrawal

## Outcome

Avoid loading the approved directory twice to prove the same initial state.

## Trust boundary

Keep the actual browser image, request privacy, no second contact after withdrawal and independent rejection cases.

## Feature flow

[Directory access](../../../e2e/widget-upgrades-deployments.spec.ts)
waits for Ada's reading and avatar while access is approved. It snapshots
the [provider log](../../../scripts/incident-fixture.mjs) before navigating
to the board without that permission.

## Evidence

Verify the initial image, reading and exact request. Check the fallback and unchanged traffic after withdrawal. Force an extra request or wrong header and confirm failure.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local main and full gate elapsed time.

## Plan

Removed one redundant approved-board launch.

## Execution log

Opened from the [upgrade fixture review](../../logs/browser-test-audit.md#upgrade-fixture-review).

## Closeout review

### Evidence walkthrough

A private-token header on the initial request failed the exact log check.
After withdrawal the viewer must see the initial and the log must equal
the snapshot. All 20 restored cases passed.

### Whole-change review

The prior state is arranged once. The single action is opening the board
with access withdrawn. Redirect, blocked resource and redirected frame
cases keep their own contexts and independent traffic checks.

## Result

See the [fixture findings](../../logs/browser-test-audit.md#upgrade-fixture-review) for measurements and limits.
