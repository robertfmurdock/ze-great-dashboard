---

area: test-architecture
review: standard
---

# DASH-60 — Make the cost of new test variations visible in review

## Outcome

Reviewers can spot repeated setup, misplaced scenarios and unnecessary test runs before
a small feature expands the whole gate.

## Trust boundary

Evidence over assertion. A fast test that cannot catch the original fault is a regression. A
slow run alone cannot identify the offending change.

## Feature flow

An author sketches the exercise, names the owner and compares existing evidence. The reviewer
checks the marginal cost of the proposed variations against the [testing guide](../../agents/testing.md).

## Evidence

Walk through two audit examples using the revised guidance. A second redirect viewport needs a
distinct layout failure to justify it. A warm cache withdrawal still needs a browser even if a
fetch stub is cheaper. A reviewer should also catch a helper that adds a package build to
every caller.

Try moving a browser assertion about a denied reading to a hook. The existing client
Vitest project can exercise that hook. A proposal to add another command solely for
hook tests should fail review even if the gate takes the same time. Contrast this with
the installed starter, where exposing OpenSSL could conceal an accidental dependency.
Ask whether that isolation needs a separate invocation or fits an existing fixture.

## Delivery

`[none]` Guidance only. Keep routine changes light and avoid fixed timing thresholds.

## Plan

Review guidance delivered. [DASH-69](../archived/DASH-69-consolidate-test-runs.md) owns runner consolidation.

## Execution log

See the [audit and measurement procedure](../../logs/test-architecture-log.md#2026-12-22--test-cost-audit).

2026-12-22 — Added the standing rule for suite reuse and execution complexity. The
variation guidance and review walkthrough remain open.

2026-12-22 — Applied [Verification cost](../../agents/testing.md#verification-cost) to the current
runner and examples below. Kept measurement proportional to the proposed change.

## Closeout review

### Evidence walkthrough

Later update — [DASH-65](DASH-65-widget-browser-isolation.md) removed the repeated
avatar widths. The examples below describe the two runs at the time of this review.

- The [avatar redirect](../../../e2e/widget-upgrades-deployments.spec.ts#L104) checks the fallback initial
  and request log at both 1366 and 3840 pixels. A request to the undeclared provider
  breaks either case. Ask for a size-specific fault such as a clipped initial and an
  assertion that detects it before repeating this redirect at a second width.
- Keep [warm cache rejects policy](../../../e2e/widget-upgrades.spec.ts#L115) in Chromium.
  Warm the first board, withdraw the policy and open the second in the same context.
  Reusing a cached approval would suppress the expected alert. A stub returning a
  failure assumes the browser actually contacted the publisher.
  `npm run test:browser -- widget-upgrades -g "warm cache rejects policy"` selects
  that row through the [main runner](../../../scripts/test-browser.mjs#L145).
  Filters skip the installed runs, so this cannot measure the full browser stage.
- A proposed helper that builds once per [avatar redirect](../../../e2e/widget-upgrades-deployments.spec.ts#L104)
  adds two builds per full pass. Count other callers too. Check whether the packaged
  fixture already supplies the artifact before paying for either build.
- Move only the access decision from the [deployment example](../../../e2e/widget-upgrades-deployments.spec.ts#L11)
  in a proposed split. A successful unbound poll should make `readingAllowed` false
  and update the host signal. The [failed poll](../../../packages/client/test/usePanelSignals.test.tsx#L701)
  retains the old signal on 503, so it cannot catch stale permission after success.
  Use the same [client project](../../../vitest.config.ts#L42) and focus with
  `npm run test:unit:no-build -- --project client usePanelSignals` after building packages.
  Reject a separate hook command even at equal elapsed time. It duplicates discovery
  and setup. Keep browser evidence for actual frame removal and visible host output.
- The [installed runner](../../../scripts/test-widget-install.mjs#L76) restricts the starter's
  PATH so an accidental OpenSSL dependency fails. TLS contracts need OpenSSL.
  Preserve that distinction. First check whether a fixture can restrict the entire
  starter execution, including imports and child processes, without affecting TLS
  or leaking state. Separate invocations earn their cost only if sharing loses isolation.

### Whole-change review

The guide covers both repeated work inside one run and additional runs hidden by
parallelism. The examples distinguish scenario selection from full gate coverage.
This was a review exercise. It establishes neither fixture isolation under a combined
runner nor a measured speedup.

## Result

Authors and reviewers have a common way to challenge variations and setup costs.
No scenarios, commands or product behavior changed.
