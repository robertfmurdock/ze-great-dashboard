---

area: test-architecture
review: standard
---

# DASH-88 — Make browser refusal checks distinguish the intended fault

## Outcome

Show that browser refusals happen after the intended attempt and before forbidden contact or
execution.

## Trust boundary

An unrelated early failure can leave both an empty log and the expected generic warning. Keep
independent real browser enforcement for each origin and resource type.

## Feature flow

[Frame scenarios](../../../e2e/widget-requests.spec.ts#L334) observe the
exchange body or [script policy violation](../../../e2e/widget-probe.ts#L17)
alongside the host or child result. The [publisher](../../../scripts/widget-upgrades.mjs#L240)
logs the actual target, status and substituted content flag. [Query checks](../../../e2e/widget-upgrades-pages.spec.ts#L57)
and [warm upgrades](../../../e2e/widget-upgrades.spec.ts#L80) pair these
transfers with browser observations.

## Evidence

For 42 and 44–46 establish actual exchange or load attempts and a successful control. For
80–82 and 107–111 assert the relevant transfer, redirect or refusal and absence of evaluation
where changed bytes contain a marker. For 108 use a working matched-pin
control and verify that the failed import precedes any proxy request. Observe the correct
frame and finish the operation before sampling.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Strengthened the existing twelve cases. Reused the evaluation
observer across pinned packages and charts.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

The redirected runtime fixture lacked the render export imported by the
summary. Added it so the alternate can link and its marker can execute
if accepted. Replaced the document title sentinel with an evaluation
marker observed across the page's frames. Thirty focused cases passed
after restoring twelve controls.

## Result

The checks now distinguish a refusal at the intended boundary from a
skipped attempt or unrelated failure. No new launches or production edits.

## Closeout review

### Test walkthrough

- 42. Returning Request failed locally skipped the exchange and failed
      the captured-body check. The mount case still demonstrates success.
- 44–46. A syntax error, an early throw and omitting the script append
  preserved the previous symptoms but lost the expected script violation.
  The observer runs in the packaged frame. The bootstrap and approved
  static and deferred imports exercise working script paths.
- 80–82. Substituted script responses require the target, 200 and changed
  content. Replacing the unlisted query attempt with another refusal
  lost the query-specific violation. No request for that query reached
  the publisher.
- 107–111. Check runtime redirect and alternate 200, revalidated runtime
  304 with zero body bytes, runtime or policy 404 and substituted runtime
  200. A stray POST failed 108. A summary 404 and omitting the policy
  transfer failed 109 and 110. The Second v1 upgrade admits the cached
  runtime under its matching pin.
- Injecting the marker in the frame failed 80, 82, 107 and 111.

### Whole-change review

Wait for the host failure or completed frame result and, for script-policy
refusals, the separate browser event. A missing marker describes that
observation window only. Publisher logs preserve real browser cache
behavior. Grant enforcement remains a server responsibility.
