---

area: test-architecture
review: standard
---

# DASH-73 — Remove incidental work from dashboard interaction checks

## Outcome

Reach the same visible interaction with less authentication, capture and repeated navigation.

## Trust boundary

Keep real keyboard, inertness, scrolling and responsive evidence. Security requires signed-in state. Preserve first-failure diagnostics.

## Feature flow

The [modal arrangement](../../../e2e/oidc-session.spec.ts#L308) restores a session for
Security. Update activity opens on a public board with the same twelve panels and
unavailable readings. The browser handles focus, native keyboard input and scrolling.
The public touch and GitHub scenarios use the existing
[failure capture settings](../../../e2e/client-support.ts#L5). The OIDC file keeps
capture disabled because its other scenarios handle credentials.

## Evidence

Verify background exclusion and Escape focus on both surfaces. Check existing Enter and source-detail evidence before consolidating. Keep measured geometry and failure artifacts.

## Delivery

`[none]` Test and contributor evidence only. Keep the existing runners.

## Plan

Complete. See the [focused comparison](../../logs/browser-test-audit.md#case-study-notes).

## Result

Removed two provider flows, two unconditional screenshots and one redundant GitHub
navigation. The touch scenario advances the configured poll interval with the browser
clock. Its waits still depend on the rendered readings.

## Execution log

Opened from the [Playwright review](../../logs/browser-test-audit.md).

## Closeout review

### Test walkthrough

- [Background interaction](../../../e2e/oidc-session.spec.ts#L336) starts with a
  positive scroll offset and tries to focus Pause motion and scroll behind the dialog.
  [Escape](../../../e2e/oidc-session.spec.ts#L372) checks dismissal and opener focus.
  Replacing Update activity's modal opening with a nonmodal one allowed focus behind
  the dialog, scrolled from 899 to 439 and left the dialog visible after Escape.
- [Wall to phone](../../../e2e/board-interactions.spec.ts#L174) waits for 100 tests,
  advances one second, then waits for the chart and measures the 120-test summary.
  Resizing hides the chart. The text must remain contained and tapping it must reveal
  a tooltip within the viewport. Forcing a failed containment assertion produced a
  screenshot and trace on the first attempt without manual snapshots.
- [Source details](../../../packages/client/test/GithubChecks.test.tsx#L9) covers
  the unfeatured check title, open report and link. [Touch](../../../e2e/github-checks.spec.ts#L176)
  opens a plain disclosure in Chromium. The existing
  [Enter case](../../../e2e/github-checks.spec.ts#L652) now checks the title and
  destination alongside focus and the opened report on a compact row. Substituting
  check 2's URL for check 1's failed the href assertion.

### Whole-change review

The keyboard case uses the same native disclosure interaction but no longer repeats
Enter on the plain variant. The touch case exercises actual resizing and input,
without measuring wall-clock polling cadence. After restoring the temporary faults,
the four modal cases, touch case and all five failed-workflow cases passed together
on one worker.
