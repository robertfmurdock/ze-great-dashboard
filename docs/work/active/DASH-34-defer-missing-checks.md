---

area: github-checks
review: owner
---

# DASH-34 — Let board authors hide GitHub checks until they register

## Outcome

While ze-great-tools-build is running Check Fingerprint, viewers currently see
“Check not found: Gradle” before Gradle has registered. Let a board author
opt that panel into showing only checks that have appeared. When none have
appeared, leave the space to the build, tests, timing and animation.

## Trust boundary

Follow [evidence over assertion](../../implementation-status.md#product-principles).
GitHub can show that a matching Check Run exists for this commit. It cannot
promise one will arrive. A queued run counts even without a title or summary.
Absence implies neither success nor failure.

Defer missing names only while the workflow is queued or running.
Restore the [missing check warning](../archived/DASH-1-missing-checks.md) at
completion so a typo or a producer that never started stays discoverable.
Keep existing boards unchanged. Never suppress unavailable or stale evidence
or ambiguity about which workflow owns a reported check.

## Feature flow

The board author sets `github_checks.defer_missing: true`, independently of
[progress previews](../archived/DASH-16-github-check-progress.md). Keep polling
and returning checks and missing names for the displayed commit. The pipeline
panel uses workflow state and the option to decide what GithubChecks renders
on each refresh. Omit the entire section, including “Last reported” and
“Checks observed”, when there is no evidence or warning left to show.

## Evidence

- **Before registration** — Render the pictured running build with a fresh,
  successful lookup and Gradle missing. With the option on, expect no GitHub
  checks region or warning. With it omitted, expect today's warning.
- **First report** — Refresh with a queued Gradle run without output and
  another selected name missing. Show Gradle and its status immediately,
  defer only the absent name and preserve subsequent progress and failures.
- **Never registered** — Finish the workflow successfully with Gradle still
  absent. Expect the named warning alongside the workflow result. A filter
  that always hides missing names would fail here.
- **Lookup failed** — An unreadable checks response during the build must
  still show “Checks unavailable”. An empty-list shortcut could hide it.

## Delivery

Proposed `[minor]` feature. Incubate the new option under
[feature incubation](../../contributing.md#feature-incubation). Reject it
with preview off and prove opt-in behavior with preview on. No new GitHub
requests, permissions or allowlist changes.

## Remaining plan

Rob confirmed that every completion restores missing names, including success,
failure and cancellation. Review the [six panel views](../evidence/DASH-34.png)
before graduating the option. The top row compares the default and opted-in
views before registration, then shows the first queued report. The bottom row
shows that report with defaults, opted-in progress and a successful workflow
where neither check appeared. After owner approval, promote the option with
supported documentation and tests.

## Execution log

2026-12-19 — The adapter revalidated the selected checks with the supported
schema and rejected a preview board during route setup. It now accepts the
full selection shape after board validation. The option affects presentation
only. The 405 × 407 px fixture review also exposed the runway timer drawing
over the age with progress enabled. The packaged browser reproduced 95 px of
overflow. Giving the runway its own row keeps both readable in either mode.

## Closeout review

### Component map

The [board example](../../board-configuration.md#wait-for-checks-to-register-prerelease)
uses the shared mode-specific schema. The GitHub adapter still selects by name
and returns missing names. PipelinePanel derives visible evidence once for
layout and GithubChecks. Diagnostics keep the original evidence.

### Test walkthrough

- “Retains deferred warnings in preview” and the supported-board refusal cover
  the same input. “Keeps conflicting same-name checks” verifies the route still
  returns the missing name and both providers.
- “Omits the empty checks region” and “shows the first queued check” failed
  against the original panel. The completion cases caught unconditional deferral.
  Removing the warning exceptions lost ambiguity and incomplete-list disclosures.
  Skipping errors hid the offline message. Bypassing the display guard broke
  the preview, opt-in and delayed-update cases.
- “Keeps runway timing separate from age” checks the first report with progress
  enabled. The visual comparison uses controlled readings and the running animation.

### Whole-change review

The workflow owns completion and GitHub owns check evidence. No polling,
permission or allowlist change was needed. Reusing GithubChecks preserves
its progress and conclusion behavior. No additional presentation state is needed.

### Process retrospective

Comparing the same animation before and after registration exposed a sizing
problem that visibility assertions alone missed.
