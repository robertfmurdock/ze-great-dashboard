---

area: test-architecture
review: design
---

# DASH-90 — Measure the cost of a fresh application before sharing a board

## Outcome

Find where repeated initialization costs enough to justify design work.
Prefer fresh state when cheap. Identify any cost that also affects users.

## Trust boundary

Evidence over assertion. A prior scenario must never prepare another's passing
state. Preserve separate identities, permissions, origin and cache conditions
where they matter. A cold start or reload can itself be the behavior under test.

## Feature flow

Follow the [shared server](../../../scripts/browser-fixture.mjs#L27) through
[client startup](../../../packages/client/src/main.tsx) to [board selection
and polling](../../../packages/client/src/App.tsx#L78). Locate the routing
contract and its lower-level evidence. Check whether the interaction can stay
on the current board before considering any new navigation capability.

## Evidence

Measure from navigation to the first usable state for representative boards.
Separate worker startup, fixture work and waits for scenario-specific data.
Compare repeated costs at the frequency they occur in the suite. If small
relative to the complexity of reuse, keep fresh instances and stop there.

For a costly path, choose two public panel interactions with compatible settings. Compare
separate loads with one configured board. Run each alone, together in both
orders and after a failed interaction. Show that a fault in either panel
still fails its own assertion. Check background polling, focus, time, storage
and request observations for interference.

## Delivery

`[none]` Investigation in the existing browser runner. Record any product
proposal separately with its real caller and benefit.

## Plan

Complete. Profile fresh loads, compare a shared board with cheaper independent
loads and stop at the design decision.

## Execution log

The [widget review](../../logs/widget-test-review.md#follow-up-on-application-reuse)
counted navigations. The [freshness study](../../logs/application-freshness.md)
measured five boards, two interactions and two dependency loading probes.

## Result

Keep fresh contexts by default. Reuse saved 296 ms per pair with reset costs
included. Most of that saving was reproducible with isolated pages given
previously collected scripts. Leave cold display startup for separate review.

## Closeout review

### Evidence walkthrough

[Navigation timings](../../logs/application-freshness.md#where-time-goes)
separate page creation, dependencies and board data. The [interaction
comparison](../../logs/application-freshness.md#can-two-cases-really-share)
covers both orders, independent selection and wrong choices that failed
the intended status assertions. Longer polling remains open.

### Whole-change review

The server already selects the board and both panels coexist on it.
[Preloading](../../logs/application-freshness.md#can-fresh-get-cheaper)
advanced initial rendering more reliably than usable data. Removed the
temporary scenarios. No product, test runner or delivery changes.
