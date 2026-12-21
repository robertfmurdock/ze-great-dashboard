# Team-visible trust dashboard

- Check [implementation status](docs/implementation-status.md). Before architectural decisions
  (including board-config contracts, panel data models and allowlist inputs), read
  `~/git/ze-great-idea-pit/tool-ideas/trust-dashboard.md`. Follow the pitch over implementation
  precedent. Where a later approved architectural decision supersedes the pitch, follow that
  decision within its stated scope. Flag unresolved conflicts.
- **Establish ownership before designing enforcement.** Identify who owns each decision and
  what the dashboard can independently verify. Leave other systems responsible for their own
  policies. Name the concrete failure each additional restriction prevents.
- **Keep solutions proportional to demonstrated risk.** Distinguish known consumer impact
  from hypothetical compatibility concerns. Prefer a documented restriction or simple
  migration when it adequately addresses the problem.
- Before fixing odd behavior or deploying for the first time, read
  [initialization notes](docs/logs/initialization-log.md) for intentional choices and untried steps.
- Keep routine work light. For substantial plans and handoffs, check existing
  [work cards](docs/work/README.md) first. Query with the work-cards skill and `npm run cards --`
  from root. State the outcome, risks of misleading viewers or exceeding operator authority,
  and evidence that would expose each mistake. [Keep cards independently deliverable](docs/work/README.md#keep-cards-independently-deliverable)
  and surface external acceptance needs during planning. Estimate only when it helps
  decide whether to start.
- On substantial cards keep the feature flow and remaining plan current. Reconcile
  affected cards as shared capabilities land. Once the feature works across slices, use the
  [whole-change review](docs/work/closeout.md) to assess alignment with repository
  principles and decide whether another refactor would help. Review design and tests
  separately across all slices, link each claim to named scenarios, fix in-scope
  findings and refresh the account of what shipped. Capture useful
  [process observations](docs/work/closeout.md#process-retrospective) at closeout.
  Review patterns across cards only when Rob asks. Look first for rules to cut or simplify.
- At substantial milestones, promptly [log](docs/logging-guidance.md) reasoning and discoveries
  without prompting. Skip history dives, routine fixes, passing checks and test transcripts.
  Report every departure from Rob's approved plan in the final response.
- Keep knowledge in the repo, never private memory. Append Rob's durable engineering and
  collaboration principles verbatim with context and promotion status to the
  [archive](docs/logs/agent-guidance-principles.md). Promote settled rules here in the same change.
  For norms reviews, read both files. Unpromoted guidance still applies. Propose guidance
  improvements for misses found in self-review.

## Task guides

Read the relevant guides before starting. Edit each convention in its owning guide.

- [Writing and reviewing tests](docs/agents/testing.md) covers Testmints, React and browser runs.
- [Documentation](docs/agents/documentation.md) covers READMEs and consumer guides.
- [Delivery](docs/agents/delivery.md) covers AWS administration and immutable assets.
- [Panels](docs/agents/panels.md) covers polling, history, diagnostics, rendering and motion.
- [Widgets](docs/agents/widgets.md) covers publisher trust, loading, requests and examples.

## Checks and commits

- Run **`npm run check` before declaring work done and for every commit**. Pre-commit and CI
  run this gate (lint, types, production builds, tests, release checks). Iterate with fast focused
  checks and monitor full cost via the stage report.
- Justify each new dependency's benefit and cost in the same change. Prefer existing tools
  (Hono `app.request()`, Git `core.hooksPath`, Biome for lint and formatting).
- When retiring the last supported use of a dependency, tool or service, check local
  development, tests, CI and release paths. Remove obsolete wiring, declarations and
  documentation in the same slice.
- Reviews and proposals stay read-only. Locally commit requested implementation once reviewed
  and green unless asked otherwise. Push only with explicit permission. Never bypass hooks
  or amend without explicit request.
- Plan independently safe commits. Stage specific paths, inspect the staged diff and commit
  exactly the verified tree including tests. The hook checks the working directory. Isolate
  unrelated changes and freeze inputs during checks. Verify accumulated changes together or
  each split independently. Fix failed hooks and retry as a new commit. Check status afterward.
- Before each commit, including intermediate slices, ask “If this went live now, what
  would change for existing users, and who authorized that change?”
- Rehearsal authorizes simulation only. Trace subprocesses and destinations before
  running delivery code. Exclude live credentials and independently block writes to
  real registries, repositories and infrastructure. If either safeguard is missing,
  limit work to inspection or isolated local steps and report the gap.
  In [the publisher](scripts/publish-packages.mjs), `--publish-tarball` selects
  simulation by the `-SNAPSHOT` version suffix. Adding `--dry-run` alone is unsafe.
- Every commit must be immediately releasable regardless of branch, push or card status.
  When consumers must remain unaffected, enforce that in code. Start subjects with release impact
  (`[minor]` feature, `[patch]` user-facing fix, `[none]` no impact). Never defer markers.
  For breaking changes to supported behavior use `[minor]` before 1.0 and `[major]` from 1.0 onward.
  End with meaningfully advanced card IDs, primary first, e.g.
  `[patch] Disclose missing selected checks [DASH-1]`. Opening or linking alone doesn't count.
  [Digger and jq](docs/contributing.md#contribution-checks) require a card ID or explicit
  `[no-story]` across the contribution since the release tag at push.
- Daily `Update npm dependencies` PRs cover direct dependencies in root and all workspaces.
  Rebase auto-merge relies solely on Build and normal branch protection. Review GitHub Actions,
  Docker base images and the npm pin separately (CI uses Node 26/npm 11.19.0).

## Feature incubation

Scope promotion cards to the feature being promoted and its acceptance evidence.
Avoid listing which other features will remain in preview. Their status can change.

Identify unsettled new contracts on their work card. Start them behind the one operator switch
`ENABLE_PRERELEASE_FEATURES=true`. Name the off/on evidence and owner review needed to graduate.
Use one build, extend the shared schema, reject disabled input explicitly and guard execution.
Keep security, disclosures and release checks in both modes. Never hide regressions behind the flag.
Compatibility changes confined to incubation use `[minor]` for features or `[patch]` for fixes.
For supported behavior follow the release rules above. After explicit owner review, stable docs and tests,
remove only that feature's gate and admit it to the supported schema. See
[contributing](docs/contributing.md#feature-incubation).

## Release evidence

Prefer clear names, grouping, types and data flow. When several branches answer the same
question, give the decision one owner and pass the result to its callers. Preserve independent
enforcement at trust boundaries. Comment only easily broken facts such as
cross-module ordering or surprising intentional behavior. Make test scenarios self-explanatory.

- Catch dependency regressions before merge with minimal tests of distinct real interfaces and
  failure modes under release conditions. Avoid coverage targets, source checks, structural
  duplication and mocks that repeat the implementation. Execute SQL on its engine. Exercise
  shell and deployment I/O. Check syntax alone only for syntax contracts.
- For costly changes to tests, shared fixtures or build tasks, save stage timings before
  editing. Count repeated setup across callers and compare equivalent runs locally and
  in CI where available. Keep a representative integration check and cover variations
  at the cheapest layer that exposes each fault. Explain any substantial remaining
  slowdown, the evidence it buys and the alternatives.
- Before changing a failing expectation or fixture, trace the first meaningful difference.
  Preserve the behavior the assertion protects, including old inputs when compatibility matters.
  When implementations share logic, check agreement against an independently worked example.
- Confirm the intended workload ran during each measurement. Discard comparisons distorted
  by defects. Repeat under equivalent conditions after an in-scope fix or leave the question open.
- **Reproduce production and release test misses before fixing.** Add or adapt the smallest
  realistic regression test at the closest meaningful interface. Run red on the prior code
  before editing production, then green with the fix. If reproduction is impractical, record
  the limitation and nearest representative evidence before choosing a fix.
- **Prove negative controls per new or materially changed behavioral contract**, without
  repeating per assertion. Name a concrete fault and show the intended observable assertion
  fails for it. Setup, syntax and unrelated failures don't count. Prefer prior code, otherwise
  inject a small reversible fault where practical. Restore and run green. Isolate each condition.
  Start refusals from proven accepted inputs. Complete partial fixtures when schemas tighten
  so unrelated missing fields cannot explain rejection.

## Commands

- Reuse existing command approvals. Run each approved command directly from the repository
  root using the tool's working directory and elevated mode when needed. Keep environment
  assignments, shell wrappers, pipes, redirects and chained commands out of the invocation.
  Use tool output limits and session polling for long runs.
- `npm run dev` runs Vite :5173 and server :3000 with HMR through real rendering.
- `npm run test:watch` watches Vitest. `npm run format` applies Biome fixes.
- `npm run build` builds the production client. `docker compose up` uses a published `ASSET_PATH`.

## Security and configuration

- Only public values reach `window.env`. Keep secrets server-side and out of templates
  (tests cover `BOARD_CONFIG_URL`). Board config names credential variables via `token_env:`,
  never their values. Reject duplicate panel IDs loudly to prevent proxy URL reassignment.
- **All proxy fetch authorization belongs in `packages/server/src/allowlist.ts`**, including
  browser predicates such as branch queries. Routes in `app.ts` authorize before adapters.
  Pair accepted route tests with tabled near misses (other configured lists, case, separators,
  prefix stems). Assert zero upstream requests per refusal. **Flag allowlist changes as requiring
  human review in both summary and commit message.**
- Put fields and cross-field rules in `packages/shared/src/board-config.ts`. The editor schema
  and `validate` CLI miss adapter-only checks. For breaking changes run the built validator
  against a real current consumer board (must fail with fix in printed error message) and
  migrated copy (must pass). Show both in the consumer guide.
  If no affected consumer board is known or available, document the gap and exercise the
  extracted published example and migrated copy instead. Label this representative evidence.

## Signals and panels

- **Mind your own backyard.** Prove extension and integration APIs through real interfaces with
  fixture modules, origins and captured or controlled responses. Consumers may motivate examples.
  Never plan, track or build the consumer's side here. Completion never depends on adoption.
- The server administrator owns both the credential and the policy governing which widget
  packages may receive data obtained through it. Keep grants independent of board configuration
  and secret rotation. Require an explicit server-side grant for the exact pinned package,
  endpoint and scope, including for host-provided readings. A replacement or upgrade cannot
  inherit access. Check alternate paths to the same data for bypasses.
