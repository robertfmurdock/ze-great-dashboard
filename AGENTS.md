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

## Documentation

Before editing READMEs or setup, deployment and configuration guides, name the audience and
decision or task. Review as a first-time consumer. Explain purpose, supported scope, exclusions,
next steps, ownership and security boundaries without internal vocabulary. Check every command,
link, version, default and config example against the product. Prefer complete copyable examples.
Recheck changed fences after `npm run format`, especially YAML nesting.

Keep the root README short. Put package/version badges near the top. Preserve easy access to
feature and status examples, screenshots or demos, security behavior, measured costs and supported
versions. Remove contributor language on final review. Move useful history, rationale, compatibility
contracts, roadmaps, implementation status, test, capture and release procedures to appropriate
contributor or architecture docs. Retain useful depth there.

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

## Testmints

Use `$testmints` when installed for writing and reviewing Testmints tests
([install](https://github.com/robertfmurdock/testmints/tree/master/skills/testmints) via
`$skill-installer`). Every new or changed Vitest (including scripts) and Playwright scenario
uses `mint` from `@continuous-excellence/testmints-js/vitest` or
`@continuous-excellence/testmints-js/playwright` respectively. Keep runner suites, fixtures and
hooks. No reporting or shared Testmints infrastructure.

When designing an interface, sketch `exercise` before building the fixture.
What should the caller supply and what should they learn from the result?

Group by contract with `describe`. Name only what the scenario proves. Recheck after refactoring.
Expose one feature owner from outside. Awkward phases, harvested observations, multiple turning
points or incidental DOM checks signal a design problem. Reconsider ownership, narrow the
production boundary, split distinct scenarios or merge redundant evidence. Never hide the
problem behind phase labels or native tests.

- **setup** creates isolated inputs, fresh mocks, clocks and resources once. Build enabling
  apps, clients or stores here when the interaction is the subject. Return each value through
  one owner without aliases. Snapshot prior state only when relevant. Only static context-free
  defaults belong at file scope.
- **exercise** visibly performs one subject action on those inputs. Split materially different
  inputs, actions or contracts. Repeat only to test repetition (e.g. determinism). For multiple
  requested formats, request each once and compare together where practical.
- **verify** owns all observable assertions, collaborator checks and condition waits after
  the action. Compare against the same arranged values, avoiding repeated literals. Group
  assertions on one output together with named sections or invariant helpers as useful.
  Until adapters support expected rejection, wrap the action locally, return the caught error
  to verify and throw on resolution.
- Keep bodies linear. Use typed, branch-free tables only for uniform mappings with explicit
  scenarios and outcomes. Separate differing contracts into tests or named tables. Keep shared
  branching in small helpers. Use fixtures, helpers and tables only for call-site clarity.
  Inline or compose setup freely. Fixtures and assertion helpers never register tests or hide
  the action.
- Avoid repeated expensive setup. Restore shared mocks, globals and timers in runner hooks
  such as Vitest `afterEach`. Reserve `scope.using()` and scoped cleanup for scenario-specific
  resources such as temporary directories or servers. Client `packages/client/test/setup.ts`
  already runs React cleanup. Never duplicate it.

## Async, React and browser tests

- Await actual completion when available, otherwise use bounded waits on live results.
  Never retry subject actions or wait on stale snapshots. Control time for retries and polling.
  Await unrelated I/O separately. Sleeps, ticks, microtask flushes, empty `act` and generic
  `settle` pumps cannot prove completion.
- Render presentational components directly and hooks via `renderHook`. Parents prove composition.
  Assert accessible behavior and public state. Use `act` around actual updates when needed
  (release responses, advance timers). Use bounded `waitFor` on live hook state or await
  `findBy*` for UI. Synchronous `getBy*` throws on absence and `queryBy*` returns null.
- Query by accessible role and name. Await async interactions explicitly. Default to Testing
  Library `user-event` for clicks, typing, keyboard and focus. Reserve `fireEvent` for unsupported
  low-level events or controlled time that interferes with interaction timers.
- Reserve Playwright for browser-only behavior. Apply the same accessible queries, user actions
  and observable outcomes. Measure only geometry, motion or navigation contracts. Synchronize
  animations on frames or events. Scope scenarios by behavior and setup, never retry granularity.
  Share one packaged dashboard process except when testing startup or distinct packaging.

## Commands

- Reuse existing command approvals. Run each approved command directly from the repository
  root using the tool's working directory and elevated mode when needed. Keep environment
  assignments, shell wrappers, pipes, redirects and chained commands out of the invocation.
  Use tool output limits and session polling for long runs.
- For focused browser tests use `npm run test:browser -- github-checks` with the relevant
  spec filter. Add Playwright arguments after the filter. Use `npm run test:browser:no-build -- github-checks`
  only when the packaged build is current. Prefer these scripts over assembling a custom
  Playwright environment. If a new approval is necessary, request a narrow reusable command
  prefix where supported and leave changing filters and paths out of it.

- `npm run dev` runs Vite :5173 and server :3000 with HMR through real rendering.
- `npm run test:watch` watches Vitest. `npm run format` applies Biome fixes.
- `npm run build` builds the production client. `docker compose up` uses a published `ASSET_PATH`.

## AWS administration

Provide reusable deployment artifacts that fit operators’ existing infrastructure.
Leave general cloud management and deployment decisions with the operator.

Never wrap or run AWS CLI for consumers except clearly named and documented read-only diagnostics.
Validate local inputs and emit stable files, template paths or structured arguments. Provide
machine-readable output and copyable commands for admins and CI to invoke explicitly, keeping
identity, approvals, logs and side effects visible.

## Immutable Web Application

Build once without environment values and publish to `{cdn}/dashboard/{version}/`. Promote or
roll back via one server environment variable.

- Always set `base: '/__ASSET_PATH__/'` in `vite.config.ts`. Vite serves that prefix in dev.
  The server replaces only the sentinel with the real asset path in every environment.
- Fetch deployable `{assetPath}/index.html` at runtime. Baking it into the image risks mismatched
  hashed assets. Never use `<base href>` (it redirects even `/api` to the CDN).
- Inject `window.env` first in `<head>` before module evaluation. Serve the entrypoint with
  `cache-control: no-store` and cache immutable assets aggressively.
- `e2e/hosted-deployments.spec.ts` exercises two differently hashed versions via the packaged server.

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

- Stateless server, no database or persistent history. Cache immutable templates by asset path,
  disposable on restart. Browser history caches bounded public readings. Current polling renders
  first and remains authoritative. Opportunistically repair missing, expired or disconnected test history
  on a sparse cadence
  from a small source window without delaying polling. Disclose incomplete evidence.
- Upstream failure returns HTTP 200 with `state: "error"`. Reserve 5xx for proxy failures.
  Unreadable panels must disclose failure, never appear healthy or blank.
- Keep credentials and server adapters server-only. Keep `App` compositional. Client lifecycle
  emits public evidence via `DiagnosticSink` without accessing storage or Diagnostics UI.
  Define compact public diagnostic projections alongside presentation. Register each symbol,
  renderer, observation strategy and projection under one typed contract in
  `packages/client/src/panel-registry.tsx`. Derive supported types solely there.
- **Mind your own backyard.** Prove extension and integration APIs through real interfaces with
  fixture modules, origins and captured or controlled responses. Consumers may motivate examples.
  Never plan, track or build the consumer's side here. Completion never depends on adoption.
- The server administrator owns both the credential and the policy governing which widget
  packages may receive data obtained through it. Keep grants independent of board configuration
  and secret rotation. Require an explicit server-side grant for the exact pinned package,
  endpoint and scope, including for host-provided readings. A replacement or upgrade cannot
  inherit access. Check alternate paths to the same data for bypasses.
- Keep widget tests easy to try with a built module, sample replies and different panel sizes.
  Keep hosting setup and proxy enforcement checks out of the starter example.
- Before adding widget loader features, reconsider ownership. Prefer a stable host protocol
  that lets publishers evolve their builds and browsers resolve modules. Preserve existing
  executable and data grant checks unless a replacement trust model is explicitly approved.
- Never proxy or host widget code on the dashboard server. The viewer’s browser retrieves it directly from the publisher.
- For request modules trust approved code publishers with widget data. Enforce publisher origins and executable pins independently. Leave module resolution to the browser, caching to publishers and package size review to operators.
- For request modules block external images by default. Let administrators approve exact HTTPS image origins for a pinned package. Disclose that each provider can receive widget data in URLs. Image permission grants no script or direct fetch access.
- For publisher pages the server administrator approves the exact dedicated HTTPS
  origin and pinned release. The board author opts in by selecting it. No per-viewer
  prompt is required. Trust everyone deploying there with the full reply. The publisher
  controls dependencies, images, storage and network access. The HTML digest checks
  one download and cannot attest the navigation. Keep dashboard documents out of
  publisher frames and check both the sender origin and frame window.
- For widget-initiated requests the widget builds the entire request body. The dashboard
  verifies the configured package and attaches the credential only at the granted endpoint.
  Any authorized viewer can submit a body directly. Leave API permissions to the upstream
  service or gateway. Never treat a package pin as proof of who sent an HTTP request.
- The dashboard owns identity disclosure policy, and the widget owns personalization.
  Where Security details is available, disclose what each external widget can receive.
  Explain why operators must trust its author. For the planned widget contract, pin both
  the module and author policy and require both checks before execution.
- Use each showcase as the contract's working-case release test module, written solely against
  the published API. Dependency breakage must fail before merge. Keep hostile and failure
  controls in tiny separate modules.
- Review new panel evidence alongside competing content at realistic panel sizes. For pipelines,
  include test results, age, duration and animation. Prefer tapping existing content for details.
- Keep panel-scale running animations filling the panel. They can run behind readable
  text. Adjust contrast or intensity when evidence competes with motion.
- Iterate visually with `npm run dev`. Scale font size with viewport for laptops and wall TVs.
  Every status needs a glyph and label. Reserve good/warning/serious/critical colors for status,
  never categorical series. Computationally recheck CVD separation and dark-surface contrast
  after status color changes in `styles.css`. Prefer symbols for panel evidence with detail on
  hover, focus or tap. Follow [motion design](docs/motion-design.md) for layout and animation.
