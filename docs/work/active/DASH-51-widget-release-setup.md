---

area: remote-panels
review: design
---

# DASH-51 — How much work does automatic widget approval save an administrator?

## Outcome

Decide whether to keep the [DASH-50](../archived/DASH-50-widget-release-policy.md)
example as written, improve its instructions or supply a reusable tool.
What must an administrator build and maintain before routine releases save
work over [manual approval](../../board-configuration.md#approve-a-widget-request)?

Deliver each recommended improvement as a [playable work card](../README.md#keep-cards-independently-deliverable)
linked to the comparison.

## Trust boundary

[Ownership over extraction](../../implementation-status.md#product-principles)
means the administrator can keep manual pins or return to them. Exclude
shortcuts that let a deployer choose code, alter policy or write grants.
Only the administrator can trust a publisher with future responses.

## Feature flow

Start with a working manually approved request module. Follow the
[operator guide](../../widget-production-releases.md) from a clean checkout.
The administrator sets up the protected job once. A publisher releases a
fix and the ordinary deployer triggers it. The administrator then rolls
back, withdraws trust and returns to manual approval.

## Evidence

- Run the same two local releases manually and with the job. Record initial
  setup separately from each routine deploy and recovery. List the actions
  by role, files edited, permissions needed and custom code still required.
- Identify what the [fixture](../../../scripts/production-fixture.mjs)
  supplies for free. Can an operator connect a production record, read
  artifacts and launch the board and grant together using the guide alone?
  Record the first missing step and any Dashboard-specific knowledge needed.
- Verify the fix on reload, rejection of a deployer-selected version and
  rollback without resolving latest. Distinguish stopping future updates
  from removing live access. Label assumptions about CI and live cutover.
  A local walkthrough cannot establish production permissions or adoption.

## Delivery

`[none]` for the assessment. No consumer integration, live deployment,
approval change or graduation decision.

## Plan

1. Rehearse both paths with synthetic data and record the comparison here.
2. Separate operator responsibilities from work Dashboard can remove.
   For each recommended change, create or update a card that names the
   observed obstacle, the first implementation step and how to repeat
   the walkthrough to verify the improvement. Link those cards here.
   If no change is warranted, record the evidence for keeping the example.
