---

area: test-architecture
review: standard
---

# DASH-87 — Separate host pause delivery from example animation behavior

## Outcome

Keep a real witness for each motion transport and prove the shared example respects both
pause controls once.

## Trust boundary

Page and module subscribe differently. A still marker could be broken. A changed button label
alone cannot establish paused motion.

## Feature flow

[Cases 31 and 33](../../../e2e/widget-motion.spec.ts#L103) repeat the reduced-motion sequence
in verification. Both use [the same animation](../../../examples/widgets/motion.mjs#L17) with
distinct adapters. [Case 34](../../../e2e/widget-motion.spec.ts#L154) supplies a legacy
parent.

## Evidence

Keep startup races 30, 32 and 36. Each live transport must stop a moving marker, deliver the
pending result exactly once and resume without resetting. Exercise the full host and OS
interaction once where actual media and animation frames are observable. Check the fallback
button halts an already moving marker.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Make the transition under test visible in exercise. Use the existing frame where possible.
Stop delivery on each adapter separately, ignore reduced motion and disable the local button
action in turn. Confirm the relevant checks fail. Compare phase cost against the 3.11s
combined JUnit time for 31 and 33 without adding another board per permutation.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).
