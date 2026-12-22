---

area: test-architecture
review: standard
---

# DASH-113 — Observe cold delivery in the real package upgrade

## Outcome

Remove the duplicate cold second release launch while checking privacy across the upgrade.

## Trust boundary

Keep the real publisher, browser HTTP cache, cookie challenge, conditional responses and zero-byte 304s. Do not intercept module requests.

## Feature flow

The [two upgrades](../../../e2e/widget-upgrades.spec.ts#L28) now seed a
publisher cookie before loading the previous release. They read the
[publisher log](../../../scripts/widget-upgrades.mjs) before and after the upgrade.

## Evidence

Show four cold successes and the expected upgrade transfers, plus no private headers. Verify a synthetic leak fails, then restore the focused suite.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local main and full gate elapsed time.

## Plan

Removed one duplicate cold launch and extended privacy checks through revalidation.

## Execution log

Opened from the [upgrade fixture review](../../logs/browser-test-audit.md#upgrade-fixture-review).

## Closeout review

### Evidence walkthrough

Both rows wait for the initial status and version. The second starts
with the previously separate cold release. A cookie injected into its
entry and a referrer on the first row's 304 runtime failed distinct
assertions. The restored file passed all 17 cases.

### Whole-change review

Checking the two sets of transfers separately keeps failure attribution.
The browser still performs real conditional HTTP requests. Other refusal
and warm-cache examples retain independent contexts.

## Result

See the [fixture findings](../../logs/browser-test-audit.md#upgrade-fixture-review) for measurements and limits.
