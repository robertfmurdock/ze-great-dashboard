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

1. [DASH-78](../work/archived/DASH-78-display-channel.md) — Give a display a real opportunity to receive a channel.
2. [DASH-79](../work/archived/DASH-79-widget-duplicate-launches.md) — Consolidate existing positives. Four candidate registrations and up to four board starts, including one unnecessary setup navigation in 90. Case 37 already starts no board.
3. [DASH-80](../work/archived/DASH-80-widget-session-boundary.md) — Pilot a push session without the dashboard. Preserve the real browser and the separate request protocol.
4. [DASH-82](../work/archived/DASH-82-security-response-order.md) — Reproduce overlapping Security replies before considering a product change.
5. [DASH-84](../work/archived/DASH-84-widget-exchange-evidence.md) — Separate routing evidence from authorization and contact.
6. [DASH-88](../work/archived/DASH-88-widget-browser-refusals.md) — Strengthen refusal controls where silence can pass for the wrong reason.
7. [DASH-85](../work/archived/DASH-85-widget-lazy-evidence.md) — Check selection time and data reuse before combining history checks.
8. [DASH-81](../work/archived/DASH-81-widget-chart-setup.md) — Measure which late failures actually require cache warming.
9. [DASH-89](../work/archived/DASH-89-widget-disabled-client.md) — Move disabled client variations where browser coverage survives.
10. [DASH-87](../work/archived/DASH-87-widget-motion-tests.md) — Separate shared animation rules from adapter wiring.
11. [DASH-86](../work/archived/DASH-86-widget-session-lifetime.md) — Characterize queued delivery before considering a production seam.
12. [DASH-83](../work/archived/DASH-83-widget-disclosure-contract.md) — Reconcile the operator guidance and confirmed disclosure choices.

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

## First three cards

December 22, 2026 · Follow-up to the original ledger after [asset reuse](application-freshness.md#follow-up-on-sharing-assets)

**Ten fewer board starts, with stronger evidence for two refusals.**
The display now actively asks for a channel. The blocked widget fetch must
produce a browser policy violation naming both the directive and the URL.
A silent frame or generic network error cannot satisfy those checks.

| Change                                                                                                            | Widget cases | Board starts |
| ----------------------------------------------------------------------------------------------------------------- | -----------: | -----------: |
| Original six files at the start of this batch                                                                     |          121 |          135 |
| [78](../work/archived/DASH-78-display-channel.md) reuses the pinned display                                       |          121 |          135 |
| [79](../work/archived/DASH-79-widget-duplicate-launches.md) combines controls and reads a fixture through the API |          117 |          131 |
| [80](../work/archived/DASH-80-widget-session-boundary.md) moves six variations to packaged frames                 |          117 |          125 |

These are source counts on passing paths. Remote panels went from 31 to
24 board starts and publisher pages from 29 to 26. Each moved case still
opens an API document and mounts a fresh session. The policy refusals stop
before module execution. The other four use the real packaged frame.
One in-memory Vite build serves the session cases. Selecting only service
cases no longer triggers that build.

On the same packaged build at 5b2718a, one Docker Playwright worker ran
remote-panel and widget-requests together. Before, 48 passed in 19.9 s.
After, 46 passed in 16.7 s, including two consolidations from 79. The six
moved cases alone give a closer comparison, including the first lazy build
in the new case timings.

| Ledger IDs                            |   Original ms | Packaged session ms |
| ------------------------------------- | ------------: | ------------------: |
| 2, 3, 18 · policy and module refusals | 528, 831, 318 |        153, 86, 111 |
| 25, 27, 28 · connection grants        | 393, 324, 355 |       150, 172, 140 |
| Summed case durations                 |          2749 |                 812 |

Host load varied. These focused runs establish the workload reduction and
give a local estimate of its effect. The full gate runs concurrent workers.
Keep the next review focused on overlapping Security responses (82), then
exchange evidence (84) and browser refusals (88). Use the same session
fixture for queued readings (86) before considering a new interface.

## Test miss · overlapping Security replies

[82](../work/archived/DASH-82-security-response-order.md) confirmed a
viewer-visible defect. The prior metadata test opened Security once.
The modal test covered Escape and focus. Neither completed an old fetch
after reopening. A stale success could replace an unavailable result with
Access approved. A stale failure could display an error beside a current
grant. Both cases failed on the previous component and passed once only
the current opening could publish a result. The server's access decision
and the authentication callback are unchanged.

## What an empty log can prove

[84](../work/archived/DASH-84-widget-exchange-evidence.md) separated the
host's request from the server's decision. Changing a browser manifest
also invalidated its grant, so a denial could tell us little about the
body. The host now gets a successful stubbed reply while the test checks
the entire outbound POST. At the server, two approved destinations make
a wrong turn observable even when both return 200. Only the server spy
can rule out an unauthenticated upstream attempt in the missing-bearer case.

[88](../work/archived/DASH-88-widget-browser-refusals.md) applied the same
principle to blocked scripts. A skipped append left the old screen unchanged
and an early throw produced the expected error. Neither produced Chromium's
violation for the intended script. The publisher log now distinguishes
changed bytes from an ordinary 200. We also made the redirect substitute
export the function its importer required, so a linking error cannot
explain the missing evaluation marker. Both cards reuse existing launches.

## Which chart checks need a previous visit?

December 22, 2026 · Starting from 117 widget cases and 125 board starts

| Change                                                                                                      | Browser cases removed | Board starts removed |
| ----------------------------------------------------------------------------------------------------------- | --------------------: | -------------------: |
| [85](../work/archived/DASH-85-widget-lazy-evidence.md) · check the cold summary before warming the upgrade  |                     1 |                    1 |
| [81](../work/archived/DASH-81-widget-chart-setup.md) · test two redirects and changed bytes on first use    |                     0 |                    3 |
| [89](../work/archived/DASH-89-widget-disabled-client.md) · exercise both launch paths on one disabled board |                     2 |                    2 |

That leaves **114 widget cases and 119 board starts** by the original
counting method. Two App cases now cover missing and false configuration.
The mixed board still catches a transient publisher request even if no
frame survives. The client tests alone could miss it.

The chart experiment illustrates why setup time alone can overstate a
saving. Five failure paths produced the same post-click transfers with a
cold or warm browser cache. For the three changed cases the warm-up cost
2.09 s combined, but the next load benefited from it. The three cases took
about 3.14 s warm and 2.23 s cold with one worker. Load varied. These are
summed case times from the paired experiment, not a gate speed estimate.

Keep the real first expansion for a withdrawn chart, removed declaration,
changed pin and successful revalidation. Substituting a cached success for
the withdrawal lost the warning. A 404 in place of a revoked declaration
kept the warning but lost the browser policy event. The cold cases no
longer exercise failures specific to previously cached dynamic redirects
or changed bytes. Warm static import cases still cover both.

The successful upgrade now checks transfers at each visible summary and
after the click. The separate traced example counts data requests alongside
chart evaluation. A second read can return the same days, so neither the
rendered list nor the evaluation count alone can establish data reuse.

## What can the same board prove?

December 22, 2026 · [DASH-87](../work/archived/DASH-87-widget-motion-tests.md)
put a page and a module on the same board. The user pauses once. Both frames
must stop an already moving marker, finish different pending readings and
take the next step from their own position after both constraints lift.
A reset that looked like a successful resume failed the first-step check.
The three startup races still need independent timing.

[DASH-86](../work/archived/DASH-86-widget-session-lifetime.md) spent the freed
case on a different question. Did a busy widget ever see a superseded reading?
A real port and a module that holds its acknowledgement can answer that without
a board. The same fixture exposed another blind spot. A closed port silently
drops messages. Removing the host guard left the new widget showing 2 but
attempted to send 99 through the old port. Observing the actual send alongside
HTTP abort caught the difference.

By the [original counting method](../work/evidence/DASH-76-widget-evidence.md)
the six specs still have 114 cases, now with 118 board starts. The added
session coverage uses the existing frame path. No additional test run or
production interface was needed.

## What Security can say

December 22, 2026 · During [DASH-83](../work/archived/DASH-83-widget-disclosure-contract.md)
RoB confirmed both disclosure choices. Withhold the live author link if
verification fails. A verified statement remains available after a later
widget failure. A display-only page has a different, unverified policy link.
After a pinned display navigates again, report “HTML match unconfirmed”.
A previous download cannot establish which bytes the viewer now sees.

The [component tests](../../packages/client/test/SecurityDetails.test.tsx)
cover unverified text and a pending HTML check. They could still pass if
a failed statement exposed a live link or a later navigation kept a match.
[DASH-96](../work/archived/DASH-96-disclosure-failures.md) targets those
states without repeating sign-in. Grant withdrawal and secret removal remain
distinct. Only withdrawal stops new approvals for the publisher page.

[DASH-96](../work/archived/DASH-96-disclosure-failures.md) now checks both
transitions on the same panel in the client project. Keeping the stale HTML
match and exposing the old statement link each failed its own assertion.
The display's explicitly unverified policy remains available.
