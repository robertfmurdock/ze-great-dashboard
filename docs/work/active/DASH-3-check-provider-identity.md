---

area: github-checks
review: design
---

# DASH-3 — Determine what a check name proves across providers

## Outcome

Decide what a viewer can infer when two integrations publish the same check name on one
commit. Feed that decision into [identity and breadth](../../github-checks-initiative.md#incremental-delivery)
before widening the selector contract.

## Trust boundary

GitHub chooses which latest results reach the dashboard. The dashboard then filters one page.
Separate what GitHub omitted from what we discarded. A name alone cannot establish who
produced a result. Keep the existing credential and request budget.

## Evidence

The [route scenario](../../../packages/server/test/adapters/github-actions.test.ts) already
keeps same-name results from two providers in a controlled response. Find a real commit
with two providers using the same name and different conclusions. Compare
redacted provider evidence with the latest page and replay it through the existing panel
route. Record provider IDs, conclusions and what a viewer can distinguish. If the live case
is unavailable, label controlled replay separately and leave GitHub's behavior unresolved.

With both entries present, check that collapsing by name would lose a specific provider's
conclusion. A single-provider fixture cannot expose that loss. If the current route already
loses it, preserve the failing reproduction before planning a fix.

## Delivery

`[none]` for the findings and selection recommendation. Record limitations in the initiative
and link the evidence. Keep changes to selection, request count and public configuration
outside this investigation.
