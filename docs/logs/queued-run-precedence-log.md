# Queued-run precedence for `pipeline-status`

## 2026-12-07 — defect found; fix not started

### Reported behavior

When a workflow run is queued behind one that is still running, the panel restarts its elapsed timer
and tracks the queued run. It should keep showing the running build until that build finishes and
the queued one actually starts.

### What the code does

The report is accurate for GitHub Actions, and this repository's own Build hits it.
`.github/workflows/main.yml` declares `concurrency: group: ${{ github.ref }}` without
`cancel-in-progress`. A second push to `main` therefore creates a run whose status is `pending`,
waiting for the run that is already in progress.

- `selectGithubWorkflowRun` (`packages/server/src/adapters/github-actions.ts`) picks the run with the
  newest `created_at` (`newestGithubRun`). The waiting run is newer, so it wins.
- `normalizeStatus` maps every status other than `completed` to `running`. That includes `queued`,
  `pending`, `waiting`, and `requested`. A run that has not started looks like the active build.
- The signal then carries the queued run's `sourceRunId` and `runStartedAt`. The client
  (`running-timing.ts`) only renders the time it receives, so the timer jumps back to the queued
  run's start. Progress and duration estimates restart along with it. The source link and
  `activity`, which reads the run's jobs and finds the queued job, also move to the run that is not
  doing anything yet.
- The selector is shared, so `test-count` panels on the same workflow show the same wrong run.

The other `pipeline-status` adapters have the same structure, so this is a cross-source contract
gap, not a GitHub-only one:

- **Azure DevOps** sorts by `queueTimeDescending` and maps `notStarted`/`postponed` to `running`. A
  queued build has no `startTime`, so the panel probably shows "running" with no timer at all,
  instead of a restarted timer.
- **GitLab CI** takes `per_page=1` and counts `created`, `pending`, `waiting_for_resource`, and
  `preparing` as running, with `runStartedAt` coming from `created_at`.

Not verified against a live response: whether GitHub fills in `run_started_at` for a run that is
still `pending`. The reported timer restart suggests it does. Capturing a redacted real response is
part of the plan below.

### Why the tests missed it

`uses the newest run without deriving client timing history on the server` and the shared
conformance suite only ever give the adapter one unfinished run. No scenario has an in-progress run
next to a newer run that hasn't started, which is exactly the overlap that `concurrency` produces.
The tests checked "newest run" without ever making "newest" and "active" point at different runs.

### What the repository's norms call for

1. **This is architectural, so settle the contract first.** The design doc defines `pipeline-status`
   as the "latest run of a named pipeline", and the selection rule is part of the panel's data
   model. Proposed rule, for Rob to decide: among unfinished runs, the newest run that has
   **started** takes precedence over newer runs that have not. A run that has not started is shown
   only when nothing is running. Whether a run that hasn't started should still be called `running`
   (or should be disclosed as queued, through `rawStatus` or a new canonical state) is the
   still-open _status vocabulary normalization is lossy_ question in the design doc. Decide it
   explicitly; do not let it fall out of the fix.
2. **Defect-closure pause** (`docs/logging-guidance.md`). Before changing production code, write the
   smallest realistic reproduction at `fetchGithubActionsPipeline`: an `in_progress` run plus a
   newer `pending` run. Assert that the envelope's `sourceRunId` and `runStartedAt` are the
   in-progress run's. Run it red against the current `newestGithubRun`; that serves as the negative
   control. Then run it green with the correction. Add an isolating scenario with only a `pending`
   run, so the rule cannot pass just by always ignoring runs that haven't started. Record the test
   miss above in this log once the reproduction exists.
3. **Fix it once per contract, not once per adapter.** If the rule applies to every source, put the
   scenario in the shared conformance suite, and give each adapter provider-specific tests for its
   own "not started" vocabulary (GitHub `queued`/`pending`/`waiting`/`requested`, ADO
   `notStarted`/`postponed`, GitLab `created`/`pending`/`waiting_for_resource`/`preparing`). GitLab
   needs more than one run per request (it currently uses `per_page=1`). That changes a permitted
   call and its request cost, so the change needs a short justification.
4. **Allowlist.** Choosing among runs that were already fetched is not an allowlist rule. If a fix
   adds or changes upstream calls (for example GitLab paging), those changes go through
   `allowlist.ts` and are flagged for human review.
5. **Evidence.** Add a redacted real GitHub capture of the in-progress plus pending pair to the
   fixture corpus. The stage report lists GitHub qualification coverage, and none of the current
   captures include overlapping runs.
6. **Client side.** Once the server picks the right run, the client needs no change: `sourceRunId`
   stays stable until the waiting run starts. Check the monotonic source-timestamp guard from
   `github-actions-stale-results-log.md` against the hand-off, though. When the queued run starts,
   it must be accepted as newer evidence.

### Decisions (Rob, 2026-12-07)

- **The newest started run wins.** Among unfinished runs, the newest one that has actually started
  takes precedence over newer runs that have not. A run that hasn't started is shown only when
  nothing has started.
- **`queued` becomes a canonical `pipeline-status` status.** A run that hasn't started is disclosed
  as queued, not as running.
- **Possible follow-up, not committed to:** a UI element showing that queued runs are waiting
  behind the current one.

## 2026-12-07 — started-run precedence and the `queued` status

`packages/server/src/adapters/run-precedence.ts` holds the one selection rule for every
`pipeline-status` adapter. Given runs newest first: if the newest started run is still running, it
is shown; otherwise the newest run is shown. The second branch matters. A naive reading, "the
newest started, unfinished run wins", would let a run stuck in progress for days hide every newer
completed result. The isolating test (an old stuck run, then a newer completed run, then a newer
queued run) fails under that naive rule and passes under this one.

`queued` is a new canonical status in the shared schema. It means the run exists and has not
started:

- GitHub: `requested`, `queued`, `pending`. (`action_required` is a conclusion on a completed run, not a status.)
- Azure DevOps: `notStarted`, `postponed`.
- GitLab: `created`, `waiting_for_resource`, `preparing`, `pending`.

GitHub `waiting` (an environment approval mid-run) stays `running`, because jobs may already have
run. A queued signal omits `runStartedAt`, since nothing has begun, and does not read jobs or a
Timeline for activity. The client shows `⧖ Queued` in the neutral ink colour, so the status palette
is unchanged and needs no revalidation. It polls a queued panel at `running_refresh`, so the start
is seen promptly, and never shows a running treatment or timer for it.

Azure DevOps and GitLab previously listed one run, which made precedence impossible. Both now list
`RECENT_RUN_WINDOW` (10) runs in their existing newest-first order. This changes the permitted
calls' query strings, not the operations, and `allowlist.ts` does not inspect query parameters.
The cost is a slightly larger response per poll; validator relay is unchanged. GitHub already
listed up to 100 runs from the last 30 days. The Azure DevOps replay now answers the dashboard's
`$top=10` request with the captured one-build lists, which are equally valid pages. The queued
capture no longer exercises its retained Timeline, because a queued build does not request one.

**Test miss.** The reported behaviour was unprotected because no pipeline test, provider-specific
or shared, ever listed two unfinished runs. "Newest" and "active" therefore never named different
runs. The shared conformance suite now gives every adapter both overlap scenarios in its own
vocabulary and listing order. Against the prior adapters, all six scenarios failed on their status
and run-id assertions.

**Compatibility.** Each server image defaults to its matching client, so only a deliberate client
rollback pairs an older client with this server. That client cannot parse `queued` and shows the
panel's "Invalid signal" error state, an explicit failure rather than a false status.

**Deferred.**

- An indicator that runs are waiting behind the current one (Rob's possible follow-up).
- Pull-request health build and update-workflow items report `queued` through the shared GitHub
  normalizer, but they do not use the precedence rule. Their selection fetches a single run when
  no `build_events` filter is set.
- The README status-vocabulary screenshot does not yet include `queued`.
- A redacted real GitHub capture of an `in_progress` run with a `pending` run behind it.
- The design doc in `ze-great-idea-pit` still describes the panel as the "latest run" with
  pass/fail/running/unknown statuses. It should record this decision.

## 2026-12-07 — refactor pass: one owner for each piece of evidence

A Testmints review of the slice found the evidence was placed backwards. The provider-neutral
precedence rule was proven most strongly in a GitHub-only test (stuck, then finished, then queued),
while the shared conformance suite held a weaker scenario. Two further problems:

- Conformance fixtures repeated run ids as disconnected literals across the fixture and the
  expectation.
- The Azure DevOps queued fixture omitted `startTime`, so "a queued signal has no start" passed
  without the adapter's status rule. Removing that rule did not fail any test.

Conformance now defines provider-neutral runs (`id`, `lifecycle`, `startedAt`) once in setup.
Each adapter contributes only a `runListing` that renders them in its own vocabulary. Every run
reports a start, so withholding one is attributable to status. Both precedence scenarios now run
against every adapter. Two reversible faults confirmed this evidence can fail: dropping the Azure
DevOps start rule failed exactly its queued scenario, and the naive "newest running run" rule
failed the stuck-run scenario for all three adapters.

The duplicate GitHub precedence tests became a GitHub vocabulary table. It also records `waiting`
→ `running`, which was previously a decision with no evidence. The Azure DevOps table gained
`notStarted`, `postponed`, and `cancelling`. Provider normalization tables no longer assert
`runStartedAt`: conformance owns start disclosure, and the Azure DevOps replay still checks
`startTime` against real captures. In production, `disclosedRunStart` in `run-precedence.ts` is now
the single owner of "a queued run discloses no start". It replaces three differently written
checks, including a GitHub-only predicate.

## 2026-12-07 — correction: the newest started run wins, finished or not

A review against the recorded decision ("a run that hasn't started is shown only when nothing has
started") found that the implementation had departed from it. Once the newest started run
finished, a newer queued run took the panel. That hides a finished failure while its successor
waits for a runner: the panel went from "Running" straight to "Queued", and the failure never
appeared. The stuck-run argument used above to justify the extra branch was wrong. It refutes
"the newest _running_ run wins", but the literal rule ("the newest _started_ run wins") already
handles a stuck older run, because the newer finished run is the newest started one.

Rob confirmed the literal rule, noting it suits the possible queued indicator: a finished result
can be shown alongside "runs waiting". `displayedRun` is now
`newestFirst.find(started) ?? newestFirst[0]`. Conformance replaces the queued-after-finished
scenario with two others:

- A failed run, between a stuck older run and a newer queued run, stays on the panel. This fails
  against both the previous rule and the naive running-only rule.
- A listing whose only run is queued reports it as queued, without a start.

`queued` is now rare on a busy pipeline. A queued panel also polls at `running_refresh` only when
it is actually shown, so a finished result waiting on a queued successor polls at the normal
cadence. The successor's start can therefore appear up to one `refresh` late. That is acceptable
for now and a natural thing for the queued indicator to revisit.

## 2026-12-08 — live confirmation and a real capture

Pushing the fix and then the two guidance commits to `main` reproduced the reported condition in
this repository's own Build. Run 47981497201 was `pending` behind in-progress run 47981447439. The
live response settled both assumptions that had been open:

- GitHub reports the waiting run as `pending`.
- GitHub fills in `run_started_at` for the pending run, equal to its `created_at`. This is why the
  original adapter restarted the panel timer.

The redacted list is now `fixtures/github-actions/workflow-runs-pending-behind-in-progress.json`.
A replay test runs it through the adapter. Against the original adapter, the test failed by
selecting the pending run and its later start; against the fix, it passes. This closes the deferred
real-capture item. The other deferred items remain open: the queued indicator, the README
screenshot, and the design doc.
