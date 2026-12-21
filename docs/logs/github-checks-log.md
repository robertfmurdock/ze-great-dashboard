# GitHub Checks discovery

Recorded 2026-12-11. A redacted public check-run list from this repository contains repeated
Actions check names with different run IDs and conclusions, alongside a third-party provider's
check on the same commit. The external check supplies a title and Markdown summary while Actions
checks in this capture supply neither. This makes collapsing by name or assuming that all checks
are Actions jobs demonstrably wrong.

An isolated server-side normalization boundary preserves each run, provider, commit, native status,
conclusion and output, and marks a page incomplete when its reported total exceeds the returned
list. It is not wired to a route or panel and does not establish completeness beyond that response:
GitHub's suite limits, pagination, ref resolution and filtering still need design. A controlled
active example complements the completed capture; a real active update, pagination, and checks
from providers with identical names remain unobserved. A fault that discarded all but the first
run failed the run-count assertion; a fault suppressing partial-page disclosure failed its own
assertion. No user-facing configuration or allowlist changed.

## External details links

A real in-progress Azure Pipelines check in a public VS Code response exposed a link defect in the
initial normalization: its details URL identifies the build by a query parameter, so stripping
the query produced a plausible but wrong destination. The earlier link test covered a query-free
URL and an unsafe scheme; it did not exercise a valid provider URL whose query carries identity.
The captured active check now reproduces that boundary. The normalizer falls back to the separate
GitHub check-run URL when a details URL has a query or fragment, preserving the repository's rule
against disclosing arbitrary query values. The reproduction failed on the original implementation
at the link assertion and passed after the correction. The fallback still needs route and browser
evidence when this boundary becomes reachable from a panel.

## First-slice selection direction

Rob chose the commit associated with the currently selected GitHub Actions run as the initial
anchor, preferring the most recent check execution or one reliably associated with that run. He
asked for reasonable completeness with smart default cut points that do not waste resources. The
plan now starts with the existing workflow selection and one latest-results check-list page per
refresh. Because a commit can have multiple workflow runs, the plan does not equate a check on
that commit with a check produced by the selected run without evidence. Independent check
selection remains a later goal; actual provider and rerun filtering semantics still need evidence.
Rob also suggested a lightweight dashboard warning when multiple workflow executions share a
commit and the relationship is confusing. The plan limits that indicator to ambiguity supported by
available evidence and does not add a request solely to discover it.

## Bounded check read

The server now has an isolated check read for a full workflow commit SHA. It reuses the GitHub
credential client and asks for one page of latest results, without passing a workflow request's
validators to a different resource. It rejects results that identify another commit. A controlled
credentialed HTTP test verifies the requested repository, SHA, filter and page size; reversible
faults changing the filter or removing the commit guard made the respective tests fail. This helper
is not yet called by the Actions adapter, and no route or board configuration has changed. In
particular, authorization and incomplete-result presentation still require end-to-end evidence.

## Selected workflow commit

The GitHub Actions pipeline signal now retains a valid full commit SHA from the workflow run it
already selected. A scenario with a running workflow and a newer queued workflow verifies that the
SHA follows the displayed run, not simply the newest response entry; it failed on the previous
adapter because the selected commit was discarded. Invalid or missing SHAs remain absent so they
cannot be used to guess a commit. This is groundwork for checks, not a check read or a new
configuration option.

## Pipeline-integrated checks

The first slice opts in with exact check names on a GitHub Actions pipeline panel. A new allowlist
capability permits a one-page latest-results check read only for the configured panel and the
selected workflow's SHA; browser-supplied values cannot select a commit. Checks remain separate
evidence from the workflow status, including an error when the commit or check read is unavailable.
The combined response does not forward one constituent's cache validators. The UI preserves native
status and conclusion and displays the provider, output, times, links, observation age, truncation,
and observed same-commit workflow ambiguity. Summary text is rendered as text, not HTML.

The route scenario uses captured check data and a controlled workflow, verifies the check result and
request destination, and rejects an unconfigured panel without upstream access. Suppressing the new
allowlist capability or omitting the check read made the intended route assertion fail. The schema
refusal and visible title also failed under targeted reversible faults. The first slice does not
share requests across panels or prove GitHub's latest filter preserves every provider; those remain
explicit limitations. The allowlist change requires human review.

### Missing selected checks

The first route scenario selected only a name present in its response, so it missed the case where
one configured name was present but another was absent. The panel then showed the found check
without disclosing the missing one. The route scenario now includes both and failed against the
previous implementation at the missing-name assertion. The signal and panel disclose each missing
name, including when the one-page limit means it may simply lie beyond the observed page.

### Allowlist approval

On 2026-12-11, after reviewing the explanation of the new `check-runs` capability, Rob said,
"that makes sense. approved." The explained authority was that an opted-in GitHub Actions panel
may use its configured repository credential to read the latest checks for the commit GitHub
reports for the selected workflow run. GitHub returns a page to the server, which filters the
configured names before returning evidence to dashboard viewers. This records approval of that
change; later changes to the allowlist still require their own human review.

### 2026-12-16 — Provider identity

[The DASH-3 comparison](../work/archived/DASH-3-check-provider-identity.md#live-evidence)
found two successful build runs from one app in different suites even under `latest`.
Collapsing by app and name would discard evidence. Keep run IDs distinct and treat any future
app constraint as a selection rule. The cross-app conflict remains a controlled replay.

### 2026-12-17 — Selected check progress

[DASH-16](../work/archived/DASH-16-github-check-progress.md) keeps selection in the board.
The adapter's second strict list of keys would reject the new presentation field, so the
adapter now reads the shared shape while continuing to select by names alone. Three nonblank
lines include the finished count after Gradle's blank separator. A stacked preview hid the
third check at laptop size even when both reports fit. Use columns where space permits and
check the unfeatured status in the viewport too. Narrow panels can still require scrolling.

### 2026-12-17 — Half-width check reports

The [DASH-17 comparison](../work/archived/DASH-17-check-progress-legibility.md#owner-review)
showed unused space beneath a clipped Security scan. The fixed scroll limit and
17em tracks forced one column on the laptop. Let featured checks fill the
available height and wrap in 13em tracks. Quiet literal punctuation preserves
ambiguous text and keeps the omission boundary independent of presentation.

### 2026-12-17 — Check rows alongside workflow evidence

The tall DASH-17 panel overstated the space available. At six rows with animation,
test results and timing, Security scan disappeared again. RoB suggested using the row
as the disclosure. The [revised comparison](../work/archived/DASH-17-check-progress-legibility.md#owner-review)
keeps a single preview line and shares the running label only when all listed checks
agree. Other configured checks in that panel use the same disclosure for consistency.

### 2026-12-17 — Supported check previews

RoB approved [graduation](../work/archived/DASH-16-github-check-progress.md#result)
after reviewing the compact rows and disclosure tradeoffs. The supported validator
rejected the board example and a direct browser replay with the switch omitted hid
both selected reports. Removed both restrictions. The adapter uses the supported
selection schema and still reads by name alone. Widget controls remain independent.

### 2026-12-19 — Missing warnings wait for workflow completion

After reviewing [DASH-34](../work/archived/DASH-34-defer-missing-checks.md#result),
RoB chose delayed warnings as the supported default. The current Coupling board
selects Gradle without a timing preference. It remains valid and will wait for
completion. The panel applies the default so the board and reading scope need
no added field. Explicit false restores the previous display after upgrade.

### 2026-12-21 — Plain checks on compact builds

The compact progress test passed while plain rows with two timestamps
pushed a second provider out of view. Progress already folded those events.
[DASH-47](../work/archived/DASH-47-plain-check-details.md#closeout-review)
exercises both result orders without progress. Opening the identity keeps
both targets visible where a separate Details line lost the second target.
