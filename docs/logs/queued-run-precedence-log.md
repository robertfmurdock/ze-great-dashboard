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
