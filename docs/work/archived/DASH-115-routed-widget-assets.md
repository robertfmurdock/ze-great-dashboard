---

area: test-architecture
review: standard
---

# DASH-115 — Reuse dashboard scripts only in already routed widget examples

## Outcome

Measure the effect of removing repeated public dependency downloads from routed dashboard tests.

## Trust boundary

Keep publisher traffic, browser caching and revalidation live. Never add routing to a previously unrouted upgrade journey.

## Feature flow

The [directory fixture](../../../e2e/widget-upgrades-deployments.spec.ts#L54)
and [history panel](../../../e2e/widget-upgrades-pages.spec.ts#L385)
already intercept requests. Both call the [module helper](../../../e2e/dashboard-modules.ts)
inside their own setup.

## Evidence

Compare matched focused workloads, count hits, check the negative controls and verify real cache cases keep their network evidence.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local main and full gate elapsed time.

## Plan

Kept two narrow opt-ins and left the shared upgrade fixture alone.

## Execution log

Opened from the [upgrade fixture review](../../logs/browser-test-audit.md#upgrade-fixture-review).

## Closeout review

### Evidence walkthrough

Three paired runs kept all seven titles. A synthetic private header
still failed the redirected avatar check. A route for an unused origin
broke the neighboring package revalidation assertions. Removing it
restored the expected 304s.

### Whole-change review

Keep reuse local to the two existing routed setups. The publisher
traffic under test still reaches its fixture. The [testing guide](../../agents/testing.md#what-needs-to-be-fresh)
now explains why broad routing would invalidate the warm cache tests.

## Result

See the [fixture findings](../../logs/browser-test-audit.md#upgrade-fixture-review) for measurements and limits.
