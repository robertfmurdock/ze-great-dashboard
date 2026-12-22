---

area: release-evidence
review: standard
---

# DASH-11 — Diagnose a rare public browser failure on its first occurrence

## Outcome

A contributor investigating a failed browser check can see what the page requested,
what it rendered and where the first attempt stopped, even if the next run passes.

## Trust boundary

Evidence over assertion means preserving the failure without retries. Browser captures
can expose credentials. Only explicitly selected public fixture files should record.
Keep authentication and hosted bearer cases outside scope. No new dashboard data or
operator permissions.

## Feature flow

Playwright runs against the packaged server. The existing runner puts attachments in
the check directory. CI uploads it as `check-evidence`. A contributor opens a failed
attempt locally. The dashboard continues reading only the separate test summary.

## Evidence

[Run 49628678314](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/49628678314)
recorded a navigation timeout without a trace or image. Reproduce missing evidence
with an interrupted navigation, then distinguish a stalled request, a failed script
and a browser exception. Check a passing run and a failing synthetic credential case
for unwanted captures. Compare Docker browser time with two workers.

## Delivery

`[none]` for test diagnostics only.

## Plan

Complete with built-in captures. Revisit instrumentation only if a future trace
leaves an important question unanswered.

## Execution log

The original animation test passed in repeated local runs. The fault injections below
exercise evidence collection without assuming a cause for that timeout.
The [diagnostic comparison](../../logs/test-architecture-log.md#2026-12-15--first-attempt-browser-diagnostics)
showed that Playwright already captured enough to distinguish the three faults.

## Result

Seven public spec files now retain a trace and a failure screenshot. The
[investigation guide](../../test-architecture.md#investigate-a-public-browser-failure)
covers local inspection. Verified the local CI output layout. A hosted failure and
a browser crash that interrupts artifact writing remain untested.

## Closeout review

### Component map

Public files select [Playwright options](../../../e2e/client-support.ts#L5) at file
scope. The [runner](../../../scripts/check-evidence.mjs#L24) already routes Playwright
attachments to the [workflow upload](../../../.github/workflows/main.yml#L77).
No new collector, retry or change to test counts.

### Test walkthrough

[adapts a running board to resizing and reduced motion](../../../e2e/running-animations.spec.ts#L333)
waits for navigation during setup. In that file, temporary scenarios intercepted the
entry module at `**/assets/index-*.js` before navigating to the public board.
With the old settings none produced a trace or failure PNG. With capture enabled,
each produced both files and JUnit linked them.

- Leaving the route unresolved timed out in `page.goto`. HTML and CSS returned 200
  while the module had no response.
- Aborting the route recorded an aborted request and `net::ERR_FAILED`.
- Fulfilling it with a script throwing a named error recorded HTTP 200 and that page error.

A deliberately failed synthetic page in the [OIDC file](../../../e2e/oidc-session.spec.ts)
produced neither capture. All probes were removed. The passing public suite including
[the production client loads and renders with CDN modules](../../../e2e/client-startup.spec.ts#L7)
left no trace ZIP or automatic failure PNG. The existing
manual touch screenshots remained in both runs. [DASH-73](DASH-73-browser-arrangement.md)
later removed those unconditional captures.

### Whole-change review

The same settings cover startup, reload, layout, interactions, checks, remote panels
and animations. Reviewed these files for credential inputs. Auth0, hosted deployments
and OIDC stay outside capture. New tests in an opted-in file inherit capture, so move
credential cases to a separate file. Identical images for all three script failures
made the trace essential. The comparison did not justify a second recording mechanism.
