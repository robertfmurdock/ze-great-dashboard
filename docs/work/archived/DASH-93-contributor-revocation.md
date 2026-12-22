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

[Replacement reading access](../../../e2e/contributors.spec.ts#L506)
delivers the branch to a whole panel and the author to a names-only slot.
The same frame that receives each reading must disappear on the next
poll without a binding. Denied startup and first-poll mismatch have their
own checks for publisher silence.

## Evidence

Keep both scopes. Capture the approved landmark text before the poll and assert
it exactly in verification alongside removal, warning and retained host timing.
Add stray text inside the landmark and separately leave an old frame attached.
Both faults must fail for the intended reason. Keep first-poll mismatch and
denied startup separate.

## Delivery

`[none]` Existing main Playwright run. No permission or product changes.

## Plan

Complete. Keep one success followed by revocation per scope.

## Execution log

The [review](../../logs/browser-test-audit.md#which-behavior-needs-which-environment)
found the two standalone approvals used 1.06s summed on CI.

The enabled cases already waited for delivered text to set up revocation.
Captured the entire main landmark there. The controlled clock advances
only after delivery. Removed both separate approval cases.

## Result

Seven replacement cases became five. The four approval and revocation
examples took 1.66s summed on one worker. The two retained examples took
1.02s. The dependable saving is two board starts.

## Closeout review

### Test walkthrough

Wait for the approved value, record the landmark text and remove the
binding for the next poll. Check exact initial text, denial, absence of
the frame and retained timing. Appending stray text failed the first
check. Reattaching the old iframe failed the removal check.

### Whole-change review

The original approval examples observed the same two payloads with
the same module. No distinct delivery behavior depended on wall time.
The earlier correct reading is now a required observation for each
revocation. Independent denied cases still observe the network.
