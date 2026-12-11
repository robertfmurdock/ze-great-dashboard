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
