---

area: test-architecture
review: standard
---

# DASH-108 — Reassess fresh setup after scheduling changes

## Outcome

Identify which remaining preparation is worth shortening on the local critical path.

## Trust boundary

Preserve real offline installation, fresh credentials, certificate separation and isolated services.

## Feature flow

The [browser runner](../../../scripts/test-browser.mjs) requests just the
allowed token from the [provider](../../../scripts/auth0-functional-provider.mjs).
The [container check](../../../scripts/container-endpoint.mjs) still requests both.

## Evidence

Distinguish work hidden by concurrency from work delaying completion. Document what a cheaper alternative would lose.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Remove one unused Auth0 request. Keep independent setup where it protects the evidence.

## Execution log

Opened from the [local critical path review](../../logs/browser-test-audit.md#local-critical-path-review).

## Closeout review

### Evidence walkthrough

Rejecting the extra mint before network I/O failed the previous command.
With that guard still present, the [browser](../../../e2e/auth0-token.spec.ts)
observed two protected 200s. The restored [endpoint check](../../../scripts/container-endpoint-fixtures.mjs)
verified both unlisted requests returned 403 without another upstream read.

### Whole-change review

The full consumer lifecycle fit within the longer branch in the observed
runs. Retain it and the separate network. No token cache or changes to
credential discovery, strict mode or production admission.

## Result

See the [critical path findings](../../logs/browser-test-audit.md#local-critical-path-review) for measurements and limits.
