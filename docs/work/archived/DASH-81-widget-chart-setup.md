---

area: test-architecture
review: standard
---

# DASH-81 — Isolate which deferred imports require a warm cache

## Outcome

Reduce repeated chart setup while retaining native module resolution and protection against
stale cached code.

## Trust boundary

Changing the cache state can hide fallback to previously accepted bytes. A 304 requires a
real cached response. Keep real origin, transfer and execution observations.

## Feature flow

The [chart failures](../../../e2e/widget-upgrades.spec.ts#L239) open a
summary directly or after a successful chart expansion. The
[publisher](../../../scripts/widget-upgrades.mjs#L264) records the actual
response. The frame reports the undeclared script violation.

## Evidence

Preserve 115 and 121 warm. Keep a warm withdrawal and any redirect, replacement or undeclared
identity where cached success could mask a refusal. Compare cold and warm transfer paths for
116–120. A reduction must still catch forbidden contact, changed execution and loss of the
existing summary. An unchanged error label is insufficient.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Start 116–118 cold. Keep 115 and 119–121 warm.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

Compared five pairs in one worker. Each produced the same post-click
transfers cold and warm. For the three moved cases the first expansion
cost 2.09 s in aggregate. Case totals went from about 3.14 s warm to
2.23 s cold. The second load also benefited from prior work.

## Result

Nine board starts for the six failures, down from twelve. The measured
difference is local and load-sensitive. No shared profiles.

## Closeout review

### Test walkthrough

- 116. Allowing the redirect exposed the unexpected alternate transfer.
- 117–118. Require a changed 200 response or the 302 followed by the
  alternate 200. Injecting the execution marker failed each case.
- 119. Serving cached success via 304 instead of withdrawal via 404
       rendered a chart and lost the unavailable message.
- 120. A 404 produced the same warning but missed the script violation.
       The revoked declaration must block the chart before publisher contact.
- 121. Require a zero-byte revalidation under the changed pin. Removing
       the original summary failed its visibility check.

### Whole-change review

Redirect destinations and changed response bodies can be tested on first
use. The static cases 107 and 111 still cover warm redirects and changed
bytes. We give up coverage of faults unique to a previously cached
dynamic redirect or corrupt response. Keep prior use where stale success
would conceal withdrawal or a removed declaration, and for the real 304.
The [original controls](DASH-23-widget-lazy-loading.md#closeout-review)
explain why contact and execution are separate checks.
