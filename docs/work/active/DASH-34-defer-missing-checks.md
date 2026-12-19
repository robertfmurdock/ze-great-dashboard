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

Propose deferring missing names only while the workflow is queued or running.
Restore the [missing check warning](../archived/DASH-1-missing-checks.md) at
completion so a typo or a producer that never started stays discoverable.
Keep existing boards unchanged. Never suppress unavailable or stale evidence
or ambiguity about which workflow owns a reported check.

## Feature flow

The board author opts in under the panel's `github_checks`, independently of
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

## Plan

1. Confirm the completion rule with Rob. Deliver the shared schema, rendering,
   tests and board example together. Compare the current and proposed views
   at the screenshot's roughly 405 × 407 px panel size with tests, duration,
   age and motion visible before and after registration.
2. After owner review of those views and the never-registered case, graduate
   the option with supported documentation and tests.

## Execution log

Opened from Rob's ze-great-team screenshot. The completion rule is a proposal.
