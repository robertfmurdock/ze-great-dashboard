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
