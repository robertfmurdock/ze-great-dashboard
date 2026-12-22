---

area: test-architecture
review: standard
---

# DASH-112 — Challenge expensive browser scenarios again

## Outcome

Simplify a remaining costly example at the closest interface that can still detect its failure.

## Trust boundary

Keep real admission, keyboard focus, layout and publisher behavior where they matter.

## Feature flow

[OIDC setup](../../../e2e/oidc-session.spec.ts#L56) now calls the
[existing worker helper](../../../e2e/dashboard-modules.ts) before navigation.
The public Update activity cases already used it through stubDashboard.

## Evidence

Identify each assertion's owner. Show a realistic fault still fails and compare restored runs.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local main and full gate elapsed time.

## Plan

Keep immutable asset reuse in the existing OIDC worker. No extra runner or worker.

## Execution log

Opened from the [worker efficiency review](../../logs/browser-test-audit.md#worker-efficiency-review).

## Closeout review

### Evidence walkthrough

The [sign-out example](../../../e2e/oidc-session.spec.ts#L283) failed its
cookie verification when the provider cleared the session at logout.
Twelve other cases passed. A separate probe checked context identities
and absence of provider cookies before setup.

### Whole-change review

Keep five real browser session flows, four modal interaction examples
and four signed-in widget checks for their navigation, focus and frame
evidence. They share eligible public scripts only. Provider responses,
API requests, cookies and dashboard documents stay separate.

## Result

See the [worker findings](../../logs/browser-test-audit.md#worker-efficiency-review) for measurements and limits.
