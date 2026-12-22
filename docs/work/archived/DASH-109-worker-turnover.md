---

area: test-architecture
review: standard
---

# DASH-109 — Explain Playwright worker turnover

## Outcome

Distinguish the cost of worker replacement from the number of processes started.

## Trust boundary

Measure only local test metadata. Keep failure captures out of sensitive contexts.

## Feature flow

The [runner](../../../scripts/test-browser.mjs) gives main five slots here.
Testmints producer IDs include Playwright's worker index. A temporary
reporter linked each to its slot and fixture group.

## Evidence

Map all main cases to slots, fixture groups and observed worker lifetimes. Count cold loads where the [module helper](../../../e2e/dashboard-modules.ts) actually runs.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local main and full gate elapsed time.

## Plan

Investigate the remote scrollbar option. Keep separate trust and capture boundaries.

## Execution log

Opened from the [worker efficiency review](../../logs/browser-test-audit.md#worker-efficiency-review).

## Closeout review

### Evidence walkthrough

The [worker table](../../logs/browser-test-audit.md#five-slots-thirteen-processes)
accounts for 16 files. All 222 titles matched. Eight transitions changed
groups. The [module helper](../../../e2e/dashboard-modules.ts) had eight cold starts.

### Whole-change review

The first-to-last case span omits time outside a case. Gaps between
successive workers include dispatch and setup. No permanent probe or
runner was added.

## Result

See the [worker findings](../../logs/browser-test-audit.md#worker-efficiency-review) for measurements and limits.
