---

area: test-architecture
review: standard
---

# DASH-141 — Measure test resource acquisition and cleanup

## Outcome

Maintainers can count repeated dashboard launches in the installed widget
suite and see how much time acquisition and cleanup took before deciding
whether sharing would help.

## Trust boundary

Evidence over assertion. A missing release is unknown. A deferred cleanup
has no matching acquisition. Preparation shared by several attempts costs
once per preparation. Preserve disposable consumer isolation and keep raw
events, error messages and credentials out of retained reports.

## Feature flow

The [installed run](../../../scripts/test-widget-install.mjs) uses the
Testmints 0.0.20 reporter locally. Its reader pairs operations and flags
incomplete attempts. The [projection](../../../scripts/browser-timings.ts)
saves timings before disposal. See [resource costs](../../test-architecture.md#installed-resource-costs).

## Evidence

Match real installed titles and counts. Trace dashboard start and close,
a cleanup-only service and a preview without a launch. Show that a missing
operation cannot look free and a reporting issue cannot change the test
verdict. Verify that CI outputs and the installed starter stay unchanged.

## Delivery

`[none]` for local diagnostics. No changes to application dependencies,
release artifacts or the number of runner invocations.

## Plan

Complete. Keep the upstream reporter inside the disposable consumer.

## Execution log

[The setup review](../../logs/browser-test-audit.md#which-setup-earned-its-cost)
could count launches but lacked acquisition times. The first instrumented
run also showed the service recorded only deferred disposal. Pairing
[HTTPS startup and release](../../../scripts/widget-install/contracts.spec.mjs#L96)
in the scope makes that cost observable.

## Closeout review

### Test walkthrough

[Timing examples](../../../scripts/browser-timings.test.mjs) distinguish
launch, cleanup-only and no acquisition. A shared preparation has one
cost and separate wait and reuse observations. Removing the release time,
dropping shared uses or accepting incomplete, repeated, skipped or
untimed attempts broke the corresponding checks. The shared example
exercises the reader's result shape. No installed case uses shared setup.

### Whole-change review

The HTTPS fixture owns partial setup until listening succeeds. Moving its
disposal stack hands cleanup to the scope. The dashboard still closes first.
An installed failure exits before projection. An unreadable report after
success can only warn. The local-only reporter replaces a title-based
event merge. CI retains its existing reporter selection.

## Result

[Installed measurements](../../logs/browser-test-audit.md#installed-resource-measurements)
cover the scoped dashboard and its HTTPS service. Independent startup
refusals and explicit disposal remain outside these counts.
