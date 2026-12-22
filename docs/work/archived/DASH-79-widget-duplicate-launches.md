---

area: test-architecture
review: standard
---

# DASH-79 — Remove duplicate launches for mounts, imports, warnings and connections

## Outcome

Preserve working controls and their paired failures with fewer independent board starts.

## Trust boundary

An unlisted target must be reachable with permission. Keep
browser checks for default, added and denied connections. Keep the authorized board visibly
usable before checking the absence of warnings.

## Feature flow

[Incident selection](../../../e2e/widget-requests.spec.ts) observes the
mount result before the next request. [Publisher pages](../../../e2e/widget-upgrades-pages.spec.ts)
render the names module alongside v1 history, and establish an approved
page before withdrawal. A fresh preview API response supplies the overlap
fixture. [Session frame construction](../../../packages/client/src/widget-session.ts#L36)
deduplicates the module origin and the explicit connection list.

## Evidence

Record the initial count and first call in the selection case. Verify both alongside the
changed selection. Retain an explicit successful alias assertion on the mixed board and the sibling's
zero-contact check. Capture prior approval after Show history appears in [the withdrawal
case](../../../e2e/widget-upgrades-pages.spec.ts#L223), verify it alongside later denial.
Prove listing the module's own origin still allows exactly that origin through the real
origin calculation and its caller. Keep actual allowed and blocked fetches in Chromium.

## Delivery

`[none]` Use existing tests and runners. Keep production behavior unchanged.

## Plan

Complete. Consolidated four overlapping checks and removed the first
navigation from the approval restoration setup.

## Execution log

Opened from the [widget evidence review](../../logs/widget-test-review.md).
Case numbers use the [baseline ledger](../evidence/DASH-76-widget-cases.csv).

After the five controls below, the request, remote and publisher page
specs passed 70 cases in 27.8 s on one worker. During review we set the
denied connection list to the module's own origin. The paired allowed
input adds just the metrics origin.

## Result

Removed four registrations (37, 77, 87 and 26) and four board starts
(77, 87, 26 and the setup load in 90). Case 37 already avoided a board.

## Closeout review

### Test walkthrough

Each fault failed in verification before the duplicate was removed.

- 37. Suppressing the initial request lost the count of four. Wait for
      readiness, capture the status, then verify it and both calls after Critical.
- 77. A wrong client alias broke the named button on the v1 history board.
      The unmapped sibling still checks zero contact.
- 87. Injecting a warning raised the recorded count from zero to one
      after Show history appeared. The denied page still checks no contact.
- 26. A wrong self origin allowed the target fetch but added an unexpected
      grant to the frame URL. Check exact origins alongside the browser fetch.
- 90. Leaving approval withdrawn on reload hid Show history. The API setup
      keeps both the denied load and restored reload.

### Whole-change review

The real frame URL covers the origin calculation through its caller.
A separate unit test would repeat this evidence. Preserve the three
connection observations in the [session pilot](DASH-80-widget-session-boundary.md).
No new build, fixture service or production change.
