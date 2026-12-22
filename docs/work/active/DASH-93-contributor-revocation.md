---

area: test-architecture
review: standard
---

# DASH-93 — Observe contributor approval and revocation on the same frame

## Outcome

Show each scope delivers precisely the approved reading and then stops on
revocation, with only one successful start per scope.

## Trust boundary

A hidden or missing frame at the end proves little if it never delivered.
Whole panels receive a branch and slots receive a name. Startup denial
must still rule out even transient publisher contact.

## Feature flow

In [replacement reading access](../../../e2e/contributors.spec.ts#L506)
the approved and revoked cases use the same fixture and replacement module.
One checks exact content in the main landmark. The other waits for matching
text before withdrawing the binding on a controlled poll.

## Evidence

Keep both scopes. Capture the approved landmark text before the poll and assert
it exactly in verification alongside removal, warning and retained host timing.
Add stray text inside the landmark and separately leave an old frame attached.
Both faults must fail for the intended reason. Keep first-poll mismatch and
denied startup separate.

## Delivery

`[none]` Existing main Playwright run. No permission or product changes.

## Plan

Compare the two accepted starts per scope including the controlled clock.
If the clock masks a distinct first-delivery fault, keep the separate case
and explain it. Otherwise remove the two standalone approvals. Check focused
and full counts, workload and phase timings.

## Execution log

The [review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
found the two standalone approvals used 1.06s summed on CI.
