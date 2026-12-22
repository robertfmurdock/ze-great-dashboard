---

area: test-architecture
review: standard
---

# DASH-111 — Measure the end of the main browser run

## Outcome

Reduce developer wait if late work can safely use idle slots.

## Trust boundary

Do not share mutable publisher logs or change browser trust. Preserve focused discovery and the worker ceiling.

## Feature flow

[Publisher pages](../../../e2e/widget-upgrades-pages.spec.ts) and
[packages](../../../e2e/widget-upgrades.spec.ts) each reset a per-file
mode and log. [Deployments](../../../e2e/widget-upgrades-deployments.spec.ts)
also share mutable status across scenarios.

## Evidence

Distinguish phase spans from worker occupancy. Compare the same identities and skips under equivalent load.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local main and full gate elapsed time.

## Plan

Keep the current groups and revisit if a single file dominates.

## Execution log

Opened from the [worker efficiency review](../../logs/browser-test-audit.md#worker-efficiency-review).

## Closeout review

### Evidence walkthrough

The [last two finishers](../../logs/browser-test-audit.md#where-the-last-workers-finish)
were within a second in four full samples. The one isolated directory
group belonged to a file that finished earlier.

### Whole-change review

A split would require isolating publisher state or risk invalid transfer
counts. The safe split would delay dispatch of the later files with no
evidence it could shorten the wait.

## Result

See the [worker findings](../../logs/browser-test-audit.md#worker-efficiency-review) for measurements and limits.
