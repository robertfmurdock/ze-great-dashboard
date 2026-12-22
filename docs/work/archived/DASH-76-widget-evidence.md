---

area: test-architecture
review: standard
---

# DASH-76 — Inventory the faults widget tests can actually detect

## Outcome

Give maintainers a reproducible account of the evidence and cost of the
current widget scenarios, including checks that look similar but fail for
different reasons.

## Trust boundary

Evidence over assertion. A visible warning alone cannot establish absence
of network contact. A refusal needs an otherwise eligible input. Identify
checks that could pass even if the subject action never happened.

## Feature flow

Use the [original count](../../logs/browser-test-audit.md#december-22-2026-follow-up)
at `79be634` as a cross-check. The five `widget-*.spec.ts` files and
[remote-panel](../../../e2e/remote-panel.spec.ts) account for 121 main cases.
Enumerate actual registrations including generated rows. Reconcile drift.
Trace related component, server, hosted and installed evidence separately.

## Evidence

For each case or explicitly enumerated equivalent group, link the assertions
and identify the arranged state, action, failing observation and realistic
fault. Separate what uses Chromium from what needs a board, origin, package
or deployment. Record overlap, unproven claims and where costs recur.

Use the [existing reports](../../agents/testing.md#verification-cost). Match
Testmints phases to case names and count actual board starts, including reloads.
Keep elapsed, summed durations and any available CPU measurements separate.
Record unknowns. Exclude secrets and raw traces from the card.

## Delivery

`[none]` Review and documentation only. Leave production, tests and runners unchanged.

## Plan

Complete. Use the numbered ledger to compare first-pass evidence.

## Execution log

Opened for the independent widget test review.
The second reviewer saw the case list and source, independently of the
contract map. Both the lead and reviewer traced the same board-start count.

## Result

### Baseline and method

[Per-case ledger](../evidence/DASH-76-widget-cases.csv) • [Case walkthrough](../evidence/DASH-76-widget-evidence.md)

The local Docker gate at `79be634` passed in 77.1s. Main Playwright took
36.5s (232 cases), installed took 20.2s (24), the whole browser stage 74.1s.
Default main workers, one installed worker. The saved baseline did not retain
the resolved main worker count, CPU time or a load sample. The machine was
under variable load. The later gate for `96d2bb2` matched all 121 names in
order but ran under heavy contention. No speed comparison uses that run.

| Spec                        | Cases | Board starts | JUnit s | Setup s | Exercise s | Verify s |
| --------------------------- | ----: | -----------: | ------: | ------: | ---------: | -------: |
| remote-panel                |    29 |           31 |   22.88 |    6.69 |       7.68 |     4.82 |
| widget-motion               |     7 |            6 |    6.29 |    3.08 |       0.56 |     2.21 |
| widget-requests             |    19 |            8 |    9.27 |    6.10 |       0.83 |     1.26 |
| widget-upgrades-deployments |    21 |           28 |   11.95 |    5.36 |       3.55 |     1.93 |
| widget-upgrades-pages       |    26 |           29 |   15.81 |    7.01 |       4.95 |     2.38 |
| widget-upgrades             |    19 |           33 |   12.85 |    8.04 |       2.33 |     1.51 |
| total                       |   121 |          135 |   79.04 |   36.30 |      19.90 |    14.12 |

Filter main JUnit to the six files above in report order. Match the file
and full title, including describe groups, to one Testmints event attachment.
The ledger uses one-based IDs and milliseconds rounded per phase. Teardown
adds 69ms across those cases. The 79.04s of JUnit durations overlap across
workers. The difference from summed phases includes work outside mint.
Neither sum measures elapsed savings.

Count top-level board navigations on the passing path, including reloads,
from the calls in each case and its helpers. These are source-derived counts,
not a navigation trace. Frame loads, API documents and setContent do not
count. IDs 34 and 37–47 start no board. IDs 4–5, 59, 67, 72–76, 91, 103–104,
107–111 and 115–121 start two each. ID 90 starts three. All others start one.
The [session fixture](../../../e2e/widget-requests.spec.ts#L31) also builds an
in-memory Vite bundle once per file execution, even for board-only selections.
The upgrade files use [shared file-backed fixtures](../../../e2e/widget-upgrade-support.ts)
with per-group fault state. Preserve isolation when moving cases.

## Closeout review

### Evidence walkthrough

The walkthrough links every registration to its failing observation and
minimum suggested boundary. Case 37 repeats the initial state of 38.
For 83, an empty service log does not establish lack of contact because
the fixture logs only matching authenticated requests. The separate
server test checks zero calls directly.

### Whole-change review

The inventory separates observed outcomes from inferred guarantees. Keep
these first-pass recommendations intact, including proposed component
moves. The [lead review](../../logs/widget-test-review.md) resolves them
against native interaction requirements before scheduling work.
