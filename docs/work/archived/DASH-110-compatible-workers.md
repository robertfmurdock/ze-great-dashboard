---

area: test-architecture
review: standard
---

# DASH-110 — Review worker configuration boundaries

## Outcome

Recover avoidable worker startup only where execution requirements agree.

## Trust boundary

Preserve sensitive capture exclusions, upgrade certificate isolation, real cache tests and visible scrollbars.

## Feature flow

[GitHub checks](../../../e2e/github-checks.spec.ts) sets the scrollbar
launch option only for native browsers. The [Docker server](../../../compose.playwright.yml)
filters that option and the remote layout check reserves scrollbar space.

## Evidence

Trace each worker option to a protected behavior. Require matching identities and elapsed savings for any pilot.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local main and full gate elapsed time.

## Plan

Keep the native scope. No other settings were interchangeable.

## Execution log

Opened from the [worker efficiency review](../../logs/browser-test-audit.md#worker-efficiency-review).

## Closeout review

### Evidence walkthrough

Matched 222 main cases and 22 installed across alternating full checks.
The original option produced a separate worker under Docker. The scoped
version reused a public worker and the existing immutable cache.

### Whole-change review

No changes to trace policy, certificate exceptions or real cache checks.
The native branch retains the original option. Measurements cover Docker.
The reduction in work is more certain than the elapsed gain.

## Result

See the [worker findings](../../logs/browser-test-audit.md#worker-efficiency-review) for measurements and limits.
