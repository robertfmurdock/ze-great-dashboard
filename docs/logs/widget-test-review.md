# Which widget tests need the whole dashboard?

December 22, 2026 · [Review decision](../work/archived/DASH-77-widget-review.md)

**Start by proving that a display gets no data channel. Then remove duplicate
launches and pilot the existing frame fixture.** The biggest architectural
distinction here is between needing Chromium and needing an entire board.
A real browser can enforce the module policy without mounting the dashboard.

## How the two reviews met

One reviewer derived [17 groups of promises](../work/evidence/DASH-75-widget-contracts.md)
from the product, contracts and callers without seeing tests. A second reviewer
independently followed [the assertions](../work/evidence/DASH-76-widget-evidence.md)
through their fixtures. Numbers below are [case IDs](../work/evidence/DASH-76-widget-cases.csv)
in this review, **not** positions in the earlier 239-case inventory.

The two reviewers used different units. A promise like “no data reaches this
display” needs evidence for both server refusal and browser behavior. Meanwhile
the same initial reading can support two different checks. Counting test names
alone would miss both facts.

At `79be634` there were **121 cases and 135 top-level board navigations**. Twelve
cases already avoided a board. The eleven packaged-session cases (37–47)
took 2.91s of summed JUnit time. Nine full-board cases touching similar loader
or connection behavior (2, 3, 18, 20, 21, 25–28) took 6.06s. Their work differs.
That comparison suggests an experiment and cannot predict a saving.
[Measurement details](../work/archived/DASH-76-widget-evidence.md#baseline-and-method)
include timing, worker and load limitations.

## What would escape today's checks?

- **A display could be offered a channel.** Cases 65–66 install a listener
  that changes the title in the receiving document. They check the weather
  child's title. Neither a quiet child nor the separate 415 in 68 exercises
  the parent's response to a valid greeting. In contrast, 96–97 actually
  present ineligible greetings to a request page. Test the display's negative
  claim with an active peer and an eligible control.
- **A denial can have two causes.** In 49 the checkout path is observed, but
  changing only the browser manifest invalidates the binding. A denial cannot
  prove how the server treats a panel name in an otherwise authorized body.
  In 83 [history logging](../../scripts/incident-fixture.mjs#L178) starts after
  authentication and body checks. The [HTTP test](../../packages/server/test/widget-request.test.ts#L833)
  is the stronger witness for zero upstream work. Keep the page test for the
  distinct combination of approved navigation and denied data.
- **The final state can hide extra work.** In 114 one chart evaluation does
  not rule out two data requests. In 115 a transfer observed after expansion
  could have started before it. In 107 the alternate body carries an execution
  marker but only the warning and transfers are checked.
- **A response can outlive a dialog.** The current [Security caller](../../packages/client/src/SecurityDetails.tsx#L46)
  sets shared state after awaiting a request. A slow response from an earlier
  opening might replace the latest permissions. This is a hypothesis to
  reproduce locally, not a confirmed production defect.

## Decisions by contract

Read each row with the corresponding case walkthrough for the exact action,
source lines and fault. Keep the existing witness unless a replacement below
demonstrates the same failure. No removal quota.

| Production groups                 | Evidence and decision                                                                                                                                                                                                                                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1–3 · enablement, package, viewer | Keep schema, startup and hosted HTTP checks for shape, byte identity and host grants. Keep 6 and 10 for legacy startup and server rollback, 57 for the supported client with preview off. Revisit 8–9 and 35 at the App boundary. One live URL case must still catch premature contact.                                                |
| 4, 7–8 · readings                 | Keep 17, 23 and 56 for cross-frame retention, contradictory publisher text and live withdrawal. Server binding tests and the poll hook cover variations. Contributor layout and names have a separate caller outside the 121. A legitimate network loss differs from a response that lacks permission.                                 |
| 5–6 · calls                       | Keep 48–55 for real redirect handling, routing, lost transport, keyboard fit, downloads, simultaneous panels and domain error. Narrow the claim in 49. Keep 68 for real cross-site headers. Keep 83–86 for approved-but-denied, recovery and two page versions. Server tests own arbitrary body, refusal, concurrency and body limits. |
| 9–10 · verification and push      | Keep 1, 4–5, 7, 19–20, 22, 24 and 29 for ordered refusal, remount after withdrawal, separate deadlines, changed entry, crash, actual host sandbox and development bootstrap. Try 2–3, 18, 21 and 25, 27–28 with a real packaged frame. Prove 26 at origin selection if equivalent.                                                     |
| 11 · request execution            | Combine 37 with 38. Keep 39–47 on the existing frame for cancellation, private replies, out-of-order resolution, isolation and browser policy. Combine 77 with existing exact import success. Keep 78–82 for missing siblings, URL identity and substituted bytes.                                                                     |
| 12 · images                       | Keep 58–62 for granted delivery, withdrawal, redirect, distinct resource restrictions and redirected frame identity. A header assertion cannot observe actual target requests or fallback.                                                                                                                                             |
| 13 · external pages               | Keep 65–71 with a stronger channel check, including real layout, referrer, reload and optional verification. Fold 87 into an approved starting state. Keep 88–89 for keyboard and touch. Reduce 90 to two loads. Keep 91–98 for no contact, separate checks, CORS, framing, sender identity and navigation.                            |
| 14 · session                      | Keep 30–34 and 36 for both startup paths, actual frame animation and legacy fallback. Exercise the shared preference sequence once if both adapters still prove live updates. Add a focused busy-session witness. Reverse replies in 41 establish a different guarantee from delivering the latest push.                               |
| 15 · visible evidence             | Keep 11–15, 63–64 and 100–101 for measured fit. Keep 16 and 99 in Chromium. Both use native popovers and require visible disclosure after input. Keep 102 as a single freshness and frame-retention check. Reuse the signed-in Security tests for permissions, including a close/reopen probe.                                         |
| 16–17 · releases                  | Keep 72–76 for real cutover, rollback and withdrawal, 103–111 for conditional transfers, credential omission, compressed size, redirects and stale bytes. Keep 112–121 on actual origins. Check timing, combine the redundant cold summary if possible and challenge each warm prerequisite separately.                                |

Other evidence is linked in [the inventory](../work/evidence/DASH-76-widget-evidence.md#what-other-suites-already-catch).
The [production job tests](../../scripts/production-release.test.mjs#L48)
own activation and rollback decisions. The browser observes selected releases.
It cannot validate who approved them or guarantee a fleet rollout.

## Where I differ from the first passes

- The test inventory puts 16 and 99 at component level. Text alone would miss
  a broken native target on the [authority notice](../../packages/client/src/RemotePanel.tsx)
  or [request details](../../packages/client/src/WidgetRequestPanel.tsx#L117).
  Keep one actual opening of each. In 24 a harness supplying its own sandbox
  could mask a host attribute regression. Keep the real host.
- The map suggests separating polling, session and freshness decisions. The
  [poller already has a direct test](../../packages/client/test/usePanelSignals.test.tsx#L701),
  and 102 already covers both the host and the retained reply in one pass.
  Neither warrants a new production interface today. The strongest candidate
  is queued delivery during a busy session. Try the existing caller first.
- In 108 the manifest has no matching grant, but the asserted module refusal
  and 304 precede any exchange. A missing grant alone cannot produce that
  evidence. Preserve the browser check and isolate its positive control.
- For the five warm failures 116–120, setup accounts for 2.83s of 3.45s
  summed time. Cached old code could survive a withdrawal or substitution.
  Keep warm coverage until the same fault can be shown without it. In 121
  the cache is necessary for the changed-pin 304 itself.

## Implementation order

Each card is independently playable. Run one at a time. The first two form
a small initial batch. Reassess the remaining order after the frame pilot.

1. [DASH-78](../work/active/DASH-78-display-channel.md) — Give a display a real opportunity to receive a channel.
2. [DASH-79](../work/active/DASH-79-widget-duplicate-launches.md) — Consolidate existing positives. Four candidate registrations and up to four board starts, including one unnecessary setup navigation in 90. Case 37 already starts no board.
3. [DASH-80](../work/active/DASH-80-widget-session-boundary.md) — Pilot a push session without the dashboard. Preserve the real browser and the separate request protocol.
4. [DASH-82](../work/active/DASH-82-security-response-order.md) — Reproduce overlapping Security replies before considering a product change.
5. [DASH-84](../work/active/DASH-84-widget-exchange-evidence.md) — Separate routing evidence from authorization and contact.
6. [DASH-88](../work/active/DASH-88-widget-browser-refusals.md) — Strengthen refusal controls where silence can pass for the wrong reason.
7. [DASH-85](../work/active/DASH-85-widget-lazy-evidence.md) — Check selection time and data reuse before combining history checks.
8. [DASH-81](../work/active/DASH-81-widget-chart-setup.md) — Measure which late failures actually require cache warming.
9. [DASH-89](../work/active/DASH-89-widget-disabled-client.md) — Move disabled client variations where browser coverage survives.
10. [DASH-87](../work/active/DASH-87-widget-motion-tests.md) — Separate shared animation rules from adapter wiring.
11. [DASH-86](../work/active/DASH-86-widget-session-lifetime.md) — Characterize queued delivery before considering a production seam.
12. [DASH-83](../work/active/DASH-83-widget-disclosure-contract.md) — Reconcile the operator guidance and unresolved disclosure choices.

Use existing [verification guidance](../agents/testing.md#verification-cost).
For each move show a specific failing assertion under a reversible fault, then
restore it. Compare the same affected behaviors, launches, fixture work,
worker counts, phase sums and elapsed runs. Keep the suite and invocation
count flat. Record CPU only where available. A cheaper case with a second
bundle build or a weaker failure check may be a loss. No changes above have
been benchmarked or shipped as part of this review.

## Follow-up on application reuse

The [main runner](../../scripts/test-browser.mjs#L156) starts [one packaged
dashboard process](../../scripts/browser-fixture.mjs#L27). The ledger's
`board_starts` counts navigations including reloads, inferred from test paths.
It does not measure server restarts or time spent initializing the application.
[DASH-90](../work/archived/DASH-90-running-board.md) measured [fresh startup and reuse](application-freshness.md). Keep cheap isolation. Investigate expensive initialization for
opportunities to improve startup or reuse the running application.
