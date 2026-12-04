# Pull-request-health candidate prefixes

Recorded 2026-12-04.

## What prompted it

Coupling's board showed the testmints updates panel red, with nothing visibly failing in GitHub.
The red observation was the `main.yml` "update workflow": the newest `main.yml` run on a
`create-pull-request/` branch, belonging to PR #685. That PR had auto-merged when its only required
check (`Build Linux`) passed; `Build Mac` failed two minutes later. Master was later fixed and green,
but no new update PR had built since, so the panel kept reporting a merged PR's build.

The panel was faithfully executing its configuration. The configuration could not say what was
meant: `update_workflows[].branch_prefixes` did two jobs. Their union was candidate discovery (which
open PRs count) and the proxy's build-branch allowlist, and each entry also selected that
workflow's runs. Listing the build workflow there was the only way to declare PR branches, and it
also created an observation of builds whose PRs no longer existed.

## Decision

Candidate discovery is a separate `pull_requests: { branch_prefixes }` block, matching the
`candidate discovery -> observations -> rollup` separation in `change-health.md`. Update-workflow
prefixes now select only that job's runs. Rob's position: a merged PR's builds are no longer
relevant to check, and losing visibility of merged-with-failing-optional-check and
closed-unmerged-failing PRs is desirable rather than a cost. The target branch's pipeline panel owns
what landed; the dashboard should not compensate for repository merge policy by retaining past
changes.

Consequential choices:

- **Validation rejects overlap, not workflow names.** Rejecting `update_workflows` entries that name
  `build_workflow` was considered and rejected: a build workflow can legitimately be a scheduled
  update job on the default branch. The real contradiction is an update observation selecting runs
  on change branches. Overlap is checked in both directions.
- **Hard failure, no compatibility mode.** Silently deriving PR prefixes from old configs would
  quietly change which branches the proxy permits; a deprecation warning would land in server logs
  nobody watching a wall board reads. The validator and server name the fix in the error message,
  not only in the diagnostic constraint, because the CLI prints the message.
- **The block is an object** so later discovery criteria (labels, authors, same-repository heads)
  extend it without new top-level panel fields. Only `branch_prefixes` exists now.
- **The shared board schema owns the fields and rules.** `pullRequestHealthPanelSchema` moved from
  the adapter to `packages/shared`, and `panelSchema` validates pull-request-health panels against
  it. Board parse, the published editor schema, and the CLI validator now agree, which is the
  design doc's reason for a single shared zod schema. The editor schema describes the fields' shape;
  JSON Schema cannot express "required when `type` is pull-request-health", so that requirement is a
  runtime rule under the existing `cross-field-configuration` category.
- **The allowlist owns the security decision.** `permitsPullRequestBuildBranch` lives in
  `allowlist.ts`. The route applies it to the browser-supplied branch, and passes the same rule to
  candidate discovery, so a listed pull request is by construction one whose build may be read.
  The adapter no longer authorizes branches itself; that matches the other routes, where `app.ts`
  checks the allowlist and adapters do not. Importing the rule into the adapter would have created
  an `allowlist -> panel-adapters -> github-actions -> allowlist` cycle.

## Security effect

The build-branch rule previously permitted the union of all update prefixes. Every panel with a
`master` or `main` run-branch prefix therefore let a caller read that branch's build, and a fork PR
whose head ref was `master` became a candidate showing the base repository's master build as its
own. Both are now excluded.

Route-level tests cover one accepted branch and a table of refusals (an update job's run branch, an
unrelated branch, the prefix without its separator, a differently cased prefix), each asserting no
upstream request. Reversible faults in the rule — the old union, case-insensitive matching,
separator-insensitive matching — each failed exactly their intended scenario. Schema faults (a
one-directional overlap check, relying on the generic required-field error, adapter-only
validation) were likewise caught by the intended board-config scenarios.

Validating Coupling's real `board.yaml` with the built CLI rejected all six update panels before
migration and accepted a mechanically migrated copy.

## Review and rework

The first pass met the gate but drifted from repository standards in ways worth recognizing:

- The trust-dashboard design doc was not read before an architectural config decision.
- Validation was placed in the adapter beside existing fields, following local precedent instead of
  the design doc's shared-schema requirement, and the deviation from the stated plan (publishing the
  field) was not reported.
- The allowlist change had one status-only rejection test, no near-miss inputs, no assertion that
  no upstream request occurred, and no request for human review.
- Existing build-event rejection tests used partial pull-request-health panels. Once the schema
  required complete panels, they would have passed for the wrong reason; they now start from a
  complete valid panel shared with an accepting scenario.
- `npm run format` rewrote an indented YAML fragment in the consumer guide into a top-level-looking
  key, and the change was not re-read.

## Deferred

- Fork PRs whose head ref matches a configured PR prefix are still candidates. Restricting to
  same-repository heads belongs in the `pull_requests` block when wanted.
- Making `update_workflows` optional for panels that watch only PRs.
- Coupling's `deploy/dashboard/board.yaml` needs the migration before adopting this release.
