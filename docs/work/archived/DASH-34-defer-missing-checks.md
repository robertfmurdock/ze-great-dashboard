---

area: github-checks
review: owner
---

# DASH-34 — Let board authors hide GitHub checks until they register

## Outcome

A build running Check Fingerprint no longer warns about Gradle before it
registers. With no check evidence or warning left, the panel gives that space
to the build, tests, timing and animation.

## Trust boundary

Follow [evidence over assertion](../../implementation-status.md#product-principles).
GitHub can show that a matching Check Run exists for this commit. It cannot
promise one will arrive. A queued run counts even without a title or summary.
Absence implies neither success nor failure.

Defer missing names only while the workflow is queued or running.
Restore the [missing check warning](../archived/DASH-1-missing-checks.md) at
completion so a typo or a producer that never started stays discoverable.
Never suppress unavailable or stale evidence
or ambiguity about which workflow owns a reported check.

## Feature flow

Board authors can override the default with `github_checks.defer_missing: false`, independently of
[progress previews](../archived/DASH-16-github-check-progress.md). Keep polling
and returning checks and missing names for the displayed commit. The pipeline
panel uses workflow state and the option to decide what GithubChecks renders
on each refresh. Omit the entire section, including “Last reported” and
“Checks observed”, when there is no evidence or warning left to show.

## Evidence

- **Before registration** — Render the pictured running build with a fresh,
  successful lookup and Gradle missing. With the option omitted or true, expect no GitHub
  checks region or warning. With false, expect an immediate warning.
- **First report** — Refresh with a queued Gradle run without output and
  another selected name missing. Show Gradle and its status immediately,
  defer only the absent name and preserve subsequent progress and failures.
- **Never registered** — Finish the workflow successfully with Gradle still
  absent. Expect the named warning alongside the workflow result. A filter
  that always hides missing names would fail here.
- **Lookup failed** — An unreadable checks response during the build must
  still show “Checks unavailable”. An empty-list shortcut could hide it.

## Result

RoB approved promotion and requested deferral by default after reviewing the
[six preview views](../evidence/DASH-34.png). In that historical comparison
“Deferred” is now the default and “Default” is now `defer_missing: false`.
The last view shows missing checks alongside a successful workflow.

Both board schemas accept the option. Existing selections change presentation
on upgrade without requiring a board edit. The built validator accepted the
current Coupling board and a temporary copy with immediate warnings restored.
The earlier supported validator rejected the added field, so upgrade first.
No GitHub requests, permissions or allowlist rules changed.

## Execution log

2026-12-19 — The adapter revalidated the selected checks with the supported
schema and rejected a preview board during route setup. It now accepts the
full selection shape after board validation. The option affects presentation
only. The 405 × 407 px fixture review also exposed the runway timer drawing
over the age with progress enabled. The packaged browser reproduced 95 px of
overflow. Giving the runway its own row keeps both readable in either mode.

## Closeout review

### Component map

The [board example](../../board-configuration.md#choose-when-to-warn-about-missing-checks)
uses the shared supported schema. The GitHub adapter still selects by name
and returns missing names. PipelinePanel derives visible evidence once for
layout and GithubChecks. Diagnostics keep the original evidence.

### Test walkthrough

- “Retains immediate warnings alongside progress” checks false in both schemas.
  “Keeps conflicting same-name checks” verifies the supported route still
  returns missing names and both providers with explicit true.
- “Omits the empty checks region” and “shows the first queued check” failed
  on the preview implementation with the field omitted. Ignoring false broke
  “shows missing names when deferral is disabled”. Completion cases catch
  unconditional deferral. Other cases preserve ambiguity, incomplete listings,
  offline errors and delayed updates.
- “Keeps runway timing separate from age” checks the first report with progress
  enabled. The visual comparison uses controlled readings and the running animation.

### Whole-change review

The workflow owns completion and GitHub owns check evidence. No polling,
permission or allowlist change was needed. Reusing GithubChecks preserves
its progress and conclusion behavior. No additional presentation state is needed.

### Process retrospective

Comparing the same animation before and after registration exposed a sizing
problem that visibility assertions alone missed.
