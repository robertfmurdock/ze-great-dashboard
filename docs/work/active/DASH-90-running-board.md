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

1. Sample [the recorded navigations](../evidence/DASH-76-widget-cases.csv)
   by cost and frequency. Separate intentional reloads from incidental setup.
2. For material costs compare making startup cheaper with reusing the running
   client. If piloting reuse, keep independently selectable Testmints scenarios and each
   action visible. Compare navigation counts, phase time, elapsed time and
   fixture complexity under equivalent conditions.
3. Trace any expensive reset to its owner. Recommend a simpler fixture,
   a justified fresh start or a user-facing design review as evidence warrants.

## Execution log

Opened after the [widget review](../../logs/widget-test-review.md#follow-up-on-application-reuse)
distinguished sharing a server from sharing a running client.
