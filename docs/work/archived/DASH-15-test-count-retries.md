---

area: test-history
review: standard
---

# DASH-15 — Compare test counts across successful workflow runs

## Outcome

A team watching [issue #104](https://github.com/robertfmurdock/ze-great-dashboard/issues/104)
should see 1,302 tests and 7 skipped on the successful retry and the next green build.
The sparkline stays flat and neither build claims 723 new tests. While the failed attempt
is current, show its 579 reported tests with the failure and a warning that results may
be partial. Suppress the suite comparison for that attempt.

## Trust boundary

**Evidence over assertion.** A valid report with zero failed tests can come from a build
that stopped early. Use GitHub's successful workflow conclusion as a conservative condition
for comparison. Even success cannot prove the whole suite ran. Describe changes in reported
totals only. Keep current status, counts and source link independent of trend eligibility.

Preserve the [artifact contract](../../board-configuration.md#github-actions-test-totals):
the server checks the configured name and the summary's run ID, attempt and head SHA.
Never infer an attempt from list order, artifact age or count size. Keep credentials and
archives server-side and retain existing request bounds and polling cadence.

## Feature flow

1. GitHub supplies the selected workflow attempt and conclusion. The server reads one
   configured artifact and verifies its manifest. Both live endpoints and bounded repair
   include the workflow outcome with verified counts. An unreadable retry with usable
   identity supplies just that identity for history.
2. Browser memory merges observations by run and attempt. At the displayed reading,
   select the highest attempt per run before taking successful totals. Ignore legacy
   observations without a known outcome. If the current observation does not qualify,
   show no direction.
3. The existing classifier takes the last eight comparable points. The sparkline, delta,
   explanation and diagnostics share its result. The actual count remains visible
   independently, with a warning on unsuccessful workflows.

## Evidence

Before the fix, replaying 1,302 → 579 → 1,302 produced +723 whether the final reading
was the retry or a later build after a missed retry. With all four observations the
last delta was quiet but the sparkline still dipped. The old rerun test explicitly
expected both attempts in the plot. The original browser contents and provider
listing remain unknown. Controlled responses establish the failure without a live rerun.

## Delivery

One `[patch]` with no change to board configuration, artifact format, request budget,
dependencies or proxy authority. Multiple matching archives remain unavailable.

## Plan

Implemented and reviewed together. No consumer action required.

## Execution log

See the [history repair log](../../logs/test-history-repair-log.md#2026-12-16--workflow-retries)
for the ordering decision and limits of the reproduction.

## Closeout review

### Component map

[GitHub test evidence](../../../packages/server/src/adapters/github-test-evidence.ts)
owns manifest binding, workflow success and identity-only retries.
[GitHub Actions](../../../packages/server/src/adapters/github-actions.ts) carries these
through current observations and repair under the existing allowlist.
[Panel memory](../../../packages/client/src/panel-memory.ts) retains both sources.
[History projection](../../../packages/client/src/test-history-model.ts) selects runs
before [classification](../../../packages/client/src/test-direction.ts).
[Shared presentation](../../../packages/client/src/TestEvidence.tsx) warns on potentially
partial totals in both panels.

### Test walkthrough

- [A failed workflow still reports its passing tests without qualifying for comparison](../../../packages/server/test/github-test-count.test.ts#L282)
  distinguishes workflow failure from zero failing tests. [A retry with duplicate artifact names exposes its identity without counts](../../../packages/server/test/github-test-count.test.ts#L314)
  and the earlier-attempt row prevent guessing. [A mismatched manifest leaves partial history and continues inspecting later runs](../../../packages/server/test/test-history.test.ts#L164)
  checks the same identity survives repair.
- [A missed retry cannot turn a partial run into a jump after reload](../../../packages/client/test/test-count-memory.test.ts#L309)
  catches the original +723. [A successful retry compares against the preceding successful run](../../../packages/client/test/test-count-memory.test.ts#L325)
  and [the next successful build with 1302 tests compares against the retry](../../../packages/client/test/test-count-memory.test.ts#L343)
  require flat totals. The 1325 and 0 rows retain real changes.
- [Repair inserts the successful retry and a late first attempt cannot displace it](../../../packages/client/test/history/test-history-memory.test.ts#L129)
  checks ordering. [An unavailable retry in repair supersedes a cached successful attempt](../../../packages/client/test/history/test-history-memory.test.ts#L146)
  and [a live artifact error prevents reuse of an earlier successful attempt](../../../packages/client/test/history/test-history-memory.test.ts#L166)
  fail when either identity path is dropped. [Legacy cached totals without workflow outcomes do not establish a baseline](../../../packages/client/test/history/test-history-memory.test.ts#L185)
  failed when unknown outcomes were admitted.
- [A failed current build never inherits the prior direction](../../../packages/client/test/history/test-history-memory.test.ts#L205)
  catches loss of the current anchor. [A failed build discloses a possibly partial passing count](../../../packages/client/test/PipelinePanel.test.tsx#L57)
  and [discloses an unsuccessful workflow alongside the reported outcomes](../../../packages/client/test/TestCountPanel.test.tsx#L11)
  failed when the respective warnings were removed.

### Whole-change review

At 1366×768 and 1920×1080 in Chrome, controlled pipeline panels changed from a green
check and −723 on failure to “579 tests · ⚠ May be partial”. The retry kept 1,302 and
7 skipped with a flat line. Missing evidence remained visibly unavailable. The explanation
names successful workflows. Review consolidated current and historical eligibility in
one filter and checked the last point still represents the displayed run.

## Result

The reported sequence no longer implies removal and restoration of tests. Eligibility
depends on what GitHub and the verified summary establish. No claim of suite completeness
or of observing the original consumer session.
