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

[One board](../../../e2e/widget-motion.spec.ts) sends the same host setting
to the page and module. [The page adapter](../../../examples/widgets/page-motion.mjs)
subscribes through its port. The module gets the host callback directly.
[The shared animation](../../../examples/widgets/motion.mjs) combines that
setting with the OS preference and provides its own button on a legacy host.

## Evidence

Keep startup races 30, 32 and 36. Each live transport must stop a moving marker, deliver the
pending result exactly once and resume without resetting. Exercise the full host and OS
interaction once where actual media and animation frames are observable. Check the fallback
button halts an already moving marker.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Keep the startup races separate and exercise live controls together.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

Kept the real page and module on different panels with independent replies.
Both can now use the worker’s immutable scripts. Moved OS changes and delivery
into exercise. Bounded the wait for initial movement and sampled each child frame.

## Result

Six cases became five and five board starts became four. With one worker the
original live pair took about 3.7s locally. The combined case took 760 and
882ms in the final two repetitions. Load and asset reuse changed too.
The reliable saving is one board and one interaction sequence.

## Closeout review

### Test walkthrough

Start with both markers moving. Pause, settle each pending request and cycle
reduced motion. Resume the host first. Neither marker should move before OS
release. Capture the first changed transform so a later step cannot hide a reset.
Check distinct readings and one request per panel. Suppressing either subscription,
ignoring OS motion and restarting at zero all failed verification. A fallback
button that changed only its pressed state also failed.

### Whole-change review

Coordinating the two frames adds observation code but keeps each failure
attributable to its transport. Each startup race still chooses its own
verification or download boundary. The legacy parent uses a frame alone.
No new runner, production change or shared mutable state between scenarios.
