# GitHub Checks initiative

**Status: a first opt-in pipeline-integrated slice is implemented.** Independent check panels,
cross-panel request sharing, broader provider and pagination evidence, and qualification remain
future work. This is a working engineering
plan, not a supported configuration contract. Record consequential discoveries and changes of
direction in `docs/logs/` as slices are completed, and update this plan and
[implementation status](implementation-status.md) to reflect current reality.

[DASH-1](work/archived/DASH-1-missing-checks.md) records the missing-name fix.
[DASH-34](work/archived/DASH-34-defer-missing-checks.md#result) defers those warnings during
queued and running workflows by default. Set `defer_missing: false` for immediate warnings.

[DASH-3](work/archived/DASH-3-check-provider-identity.md#result) found that even one app can
return two runs with the same name under `latest`. Keep every matching run by run ID. A name
selects all matches on the observed page. It cannot attest that a particular app reported.
If provider selection is added, match the app ID and exact name together and disclose missing
pairs independently. A missing app ID cannot satisfy a provider-specific request. How GitHub
filters same-name checks across apps remains unverified.

[DASH-16](work/archived/DASH-16-github-check-progress.md#result) supports opt-in previews of
selected running summaries within that same page and permission budget. The
[board guide](board-configuration.md#preview-selected-check-summaries) explains selection
and what becomes visible to passersby.

## Outcome

Let a board incorporate GitHub check runs as build and activity evidence. A check can be produced by
any GitHub integration. Show its name, native status
and conclusion, output title and summary, available timestamps, and details link as appropriate;
make active, successful, failed, unknown, missing, and stale evidence distinguishable. Updates to
active checks should appear through the existing refresh lifecycle. The dashboard remains a lens on
GitHub, not a progress protocol or a historical record.

For the first usable slice, checks follow the commit of the GitHub Actions workflow run already
selected for a pipeline panel. This supplies a useful moving commit without implying that each check
is a job in that workflow. Independent check selection remains a later composability goal, not a
prerequisite for this slice. Avoid duplicating Actions-owned checks by making selection deliberate
rather than assuming every check represents separate work. Do not embed knowledge of Gradle or
another producer.

## First-slice direction

The selected Actions run is the anchor: while a run is active, read checks for its commit; when the
selected run completes, keep using its commit until the existing Actions selection moves to another
run. Reuse that selection rather than independently picking another workflow run. If the selected
run or its commit is unavailable, disclose that checks cannot be associated; do not silently use a
different commit.

Prefer the most recent execution of each relevant check from each provider. Keep providers distinct
when they use the same check name. Use an execution-level relationship to the selected workflow only
when GitHub supplies reliable evidence; otherwise call the checks evidence for the commit. Two
workflow runs can share a commit, and the latest check on that commit is not proof that the selected
run produced it. When already-available evidence shows multiple workflow executions on that commit
and the check-to-run association is unclear, show a lightweight, accessible ambiguity indicator
with an explanation available on hover, focus or tap. Absence of that indicator does not prove an
unobserved execution does not exist; do not make an extra request solely to look for ambiguity.
The implementation must investigate GitHub's actual filtering and identity
semantics before promising that its default produces precisely one run per provider and check name.

Use a smart, bounded default: start with at most one check-list page per refresh and request GitHub's
latest results. Disclose when available response evidence indicates more results; do not fetch pages
without a deliberate reason or claim the result is exhaustive. This budget is for check-list reads;
the existing workflow selection can require its own requests. Share overlapping readings where
practical and safe, but measure the behavior and disclose remaining fan-out rather than promising a
cache that has not been built.

## Boundaries to settle before exposing configuration

- **Selection and association.** Decide how the pipeline panel expresses check selection, including
  whether and how a provider or check name can be selected, and how it avoids duplicating
  Actions-managed checks. Show enough commit identity to avoid presenting one commit's checks as
  another's. Do not infer a workflow/job relationship merely from matching names or timing. Fix
  field names and presentation from actual consumer use cases.
- **Identity and repetitions.** Preserve GitHub check-run and provider identity; names are neither
  unique nor stable identifiers. Verify how GitHub's `filter=latest` handles repeated executions
  and providers with the same name, and disclose any limits of the first-page selection. It is not
  complete execution history.
- **Bounded observations.** GitHub's list endpoint is paginated and has documented limits on check
  suites considered for a reference. Choose a bounded request budget and a useful ordering or
  selection policy, and disclose truncation or incomplete evidence. An empty or partial result is
  not proof that all checks passed. A malformed response, missing conclusion, and an unavailable
  source must not become a healthy state.
- **Security and permissions.** Derive every upstream operation and any permitted browser input
  from validated board configuration at the allowlist boundary; do not accept arbitrary URLs or
  unbounded refs from the browser. Put panel/source and cross-field rules in the shared schema so
  the published schema and validator see them. Reuse the existing GitHub credential boundary;
  fine-grained tokens and GitHub Apps need repository **Checks: read** permission. Treat output
  and links as untrusted public data: render text safely, restrict link schemes, and avoid exposing
  credentials or raw upstream errors. Any allowlist change needs explicit human review and must be
  called out in its change summary and commit message.
- **Freshness and cost.** Reuse existing poll scheduling and update-health disclosure. Preserve
  upstream cache validators only where they describe the whole normalized response; pagination or
  multiple upstream reads require an honest alternative. Investigate sharing overlapping reads
  within a viewer without weakening per-panel authorization or sharing credentials across sources.
  Measure the request budget for multiple panels and viewers; the existing design deliberately does
  not promise a shared server cache. Document remaining fan-out and rate-limit behavior.
- **Presentation.** Reuse the panel registry, diagnostic projection, accessible status glyphs and
  labels, and existing visual language. Long output must remain usable on a wall and via keyboard,
  without interpreting producer-supplied markup as trusted HTML. Preserve observation age and
  distinguish it from source timestamps. Retain useful evidence when refresh fails, while making
  missed updates visible.

GitHub's [check-run API documentation](https://docs.github.com/en/rest/checks/runs) is the
authority for current endpoint behavior, permissions, status values, pagination, and limits. Verify
it again when implementing; this document does not promise that a single list call is exhaustive.

## Incremental delivery

Each slice should leave the product and its published configuration coherent, have reviewable
behavior and evidence, and pass `npm run check`. Do not expose a configuration option before its
server and client behavior work together. Slice boundaries may change when real examples expose a
better design; record material departures and their reasons.

1. **Discovery and contract.** Capture representative, redacted real responses where possible,
   including active updates, completion, reruns and multiple providers. Establish a concrete
   concrete selection and presentation for the selected workflow's commit with realistic boards.
   Verify the latest-result semantics, one-page budget and incomplete-result behavior. Identify
   which cases cannot be captured and the nearest representative evidence. Resolve the open
   boundaries above before making the shared configuration or allowlist changes.
2. **First usable vertical slice.** Implement one deliberately bounded selection through shared
   validation, allowlist, authenticated adapter, signal, polling, and accessible presentation.
   Include explicit empty, unknown, source-failure, and stale/update-failure behavior. Document the
   supported configuration and permissions for consumers only when it works. Surface observed
   ambiguity between same-commit workflow executions without suggesting unobserved cases are
   impossible. Keep unsupported
   selectors out of the published contract rather than accepting and ignoring them.
3. **Identity and breadth.** Extend the slice as needed to cover multiple checks, repeated
   executions, provider ambiguity and independent selection. Expand beyond the initial request
   budget only when a concrete use case justifies it. Preserve incomplete-evidence disclosure and
   add representative evidence for each expanded contract.
4. **Efficiency and qualification.** Demonstrate request behavior for overlapping consumers,
   conditional requests where valid, rate limits, and pagination. Add real-response replay and
   browser evidence for the release-relevant lifecycle and accessible interaction. Document
   operational limits and remaining qualification gaps before making broader support claims.

These are dependency-ordered work areas, not a promise to ship a misleading intermediate panel.
If the first useful selection requires multiple checks or moving refs, include those in the first
vertical slice instead of deferring essential behavior.

## Evidence required for each contract

Follow the repository's Testmints and release-evidence guidance. Exercise the real shared
validator and bounded panel route, including an accepted configuration and near-miss refusals that
make no upstream request. Cover credentials, 304/cache behavior where applicable, upstream
authorization and transport errors, malformed and partial responses, and truncation. Exercise
provider identity, reruns and commit changes with inputs that would expose accidental merging or
misassociation. Verify displayed activity, status, links, age, and failed refreshes at the narrowest
meaningful client interface; use a browser for behavior that requires one.

For every new or materially changed behavioral contract, name a concrete broken implementation and
demonstrate an intended observable failure against the prior behavior or a small reversible fault,
then restore it and run green. Use captured provider responses for realistic replay where available;
controlled responses complement them for difficult failure and timing conditions. Keep the full
`npm run check` gate for every completed slice and commit.
