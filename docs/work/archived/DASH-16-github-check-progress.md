---

area: github-checks
review: owner
---

# DASH-16 — Let board authors choose which GitHub checks show progress on a build card

## Outcome

Board authors can mix checks from different tools on the same build card and
choose which summaries to feature. Adding another producer takes a board edit.
For example, show live reports from Gradle and Browser tests while keeping
Security scan visible with its usual status and expandable details.

A viewer can glance at a running build and see what each selected GitHub Check
last reported, without opening GitHub or expanding **Check summary**. A Gradle
check might show a running task and a finished count. A browser test check might
say **Running shard 3 of 8 · Firefox**. Both update as the card refreshes.

Any producer that updates a Check Run's title or summary can supply this evidence.
The producer decides what progress means. The dashboard makes its latest report
readable alongside the check's name, provider when available, and native status.

## Trust boundary

Follow [evidence over assertion](../../implementation-status.md#product-principles).
A fresh poll can return an abandoned check. Label activity as last reported, preserve
stale and unavailable warnings, and never advance timers or infer percentages, an
ETA or success from prose. Render output as untrusted text. Keep the full summary
in details and make omissions from the preview apparent.

Attribute checks to the displayed commit. A matching name cannot establish authorship
or membership in a workflow attempt. Preserve [distinct check runs](../archived/DASH-3-check-provider-identity.md#result),
the shared-commit warning and the independent workflow result.

## Feature flow

Supported panel configuration for that example. Only `progress` is new.

```yaml
github_checks:
  names: [Gradle, Browser tests, Security scan]
  progress: [Gradle, Browser tests]
```

Keep exact-name selection and the existing one-page disclosure. The shared board
schema rejects progress names outside the selection. Omitting `progress`
keeps the current display. This slice covers GitHub Check Runs. Legacy commit
statuses would require a separate data source and permission review.

On each poll,
[readGithubChecks](../../../packages/server/src/adapters/github-checks.ts) reads
the selected workflow commit's check runs. The existing `PipelineStatus.githubChecks`
carries `output.title` and `output.summary` to the pipeline card.

[GithubChecks](../../../packages/client/src/GithubChecks.tsx) shows one line of summary
text per selected in-progress run. The whole row opens the original report and metadata. Use the same presentation for every producer. No name matching beyond
selection, producer-specific parser or required Markdown layout. When output is
absent, keep the native status. On completion, retire the active preview and keep
the conclusion and details available.

## Evidence

Replay controlled GitHub responses through the panel route and inspect the rendered
card with details closed. Use both of these independent examples.

- The [Gradle plugin](https://github.com/robertfmurdock/ze-great-tools/tree/0e478c0b0a4bda49ef87316d667ac7f1e1d1d6f3/tools/github-checks-plugin#what-observers-see)
  provides a representative multiline summary. For this short snapshot, show the
  running task and finished count at a glance. Today's collapsed summary hides both.

  ```text
  ### Running now
  - `:app:test` — 8s

  12 tasks finished · 30s since reporting started

  - `:app:compileKotlin — from cache`
  ```

- An unrelated check titled **Browser tests** reports **Running shard 3 of 8 · Firefox**
  in plain text. Refresh the same ID with **Uploading traces**. Only the new activity
  should remain. A Gradle-only implementation would miss both updates.

Exercise the example with all three checks running and a fourth unselected check.
Only the first two summaries should be visible at a glance. Security scan keeps
its disclosure and the fourth check stays absent. Change only the progress list
and verify that the preview follows the configuration.

Return two same-name IDs with different output on a shared commit. Verify separate
reports and the ambiguity warning. Complete one while the workflow continues.
Exercise empty, oversized and hostile output, a missing check and a failed refresh.
Check that the preview stays bounded, text cannot trigger requests, and old activity
never appears current or overrides workflow status.

## Delivery

One `[minor]` feature within the [GitHub Checks initiative](../../github-checks-initiative.md#outcome).
Reuse server-side Checks read access, fields and polling. No new requests, credentials,
producer changes or live adoption required. Explain that previously collapsed output
may expose project details on a wall display.

## Plan

RoB approved graduation on 2026-12-17 after reviewing visibility, truncation
and attribution and accepting the [compact layout](DASH-17-check-progress-legibility.md#owner-review).
The feature is supported. No consumer rollout is required.

## Execution log

- Checked `Activity.kt` and `ChecksClient.kt` in `ze-great-tools` at `0e478c0b`.
  The Gradle example follows that implementation. The browser example is synthetic.
- The original collapsed view hid both examples. Three nonblank lines preserve the
  Gradle count. At 1366×768, stacking pushed Security scan out of view. The viewport
  assertion failed there and passed after using columns. Inspected the 2560×1440
  scan-only preview too. Both use a full-width panel with animation off.

## Result

[Board authors](../../board-configuration.md#preview-selected-check-summaries)
can opt in with `github_checks.progress` in both modes. Existing settings work unchanged.
The preview joins up to three trimmed nonblank lines of 80 Unicode code points each
and marks omissions with ellipses. Narrow cards and longer lists can still scroll.
Evidence uses controlled responses, including representative Gradle output.

## Closeout review

### Component map

[Board validation](../../../packages/shared/src/board-config.ts) owns admission and
subset checks in both modes. The [Actions adapter](../../../packages/server/src/adapters/github-actions.ts)
uses the supported panel schema and still reads by names alone. PipelinePanel takes
progress directly from the panel. GithubChecks renders text from the current evidence
by run ID. Errors replace reports and the existing update warnings remain independent.
No change to allowlist, diagnostics, request budget or workflow result.

### Test walkthrough

- [GitHub check selection](../../../packages/shared/test/config/board-config.test.ts)
  covers retention and case mismatch in both modes. The old supported validator rejected
  the guide example even with an exact selection.
- [Commit check progress](../../../e2e/github-checks.spec.ts) replays the panel route
  in Chromium. The supported laptop board showed zero previews before graduation.
  It now shows both selected reports. The wall replay retains prerelease compatibility.
  Omitting progress keeps summaries collapsed.
- [Last reported check progress](../../../packages/client/test/GithubChecks.test.tsx)
  covers simultaneous IDs, replacement, completion, empty and long reports and refresh
  failure. Prior rendering lacked the reports. Existing Actions tests cover unavailable
  checks alongside the workflow result.

### Whole-change review

A single selection schema serves both modes and the adapter. The client needs no
mode decision for check progress. Widget admission and execution remain gated.
The [compact check rows](DASH-17-check-progress-legibility.md#owner-review) keep
provider names visible for duplicate names and preserve full reports on demand.

## Process retrospective

Checking just the two previews missed the hidden third status. Replaying the same
busy panel with the switch omitted caught the independent client gate at graduation.
