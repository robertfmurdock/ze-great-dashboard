# Team-visible trust dashboard

Check [implementation status](docs/implementation-status.md). Before architecture decisions
(including config, panel models and allowlist inputs), read
`~/git/ze-great-idea-pit/tool-ideas/trust-dashboard.md`. Later approved decisions override the pitch
within their scope. The pitch overrides implementation precedent. Flag unresolved conflicts.
For odd behavior or first deployment, read the [initialization notes](docs/logs/initialization-log.md).

Identify who owns each decision and what the dashboard can verify. Leave other systems'
policies to them. Name the failure each restriction prevents. Weigh known consumer impact
separately from speculation. Prefer a documented limit or simple migration when sufficient.

## Task guides

Read the relevant guides before starting. Edit each convention in its owning guide.

- For substantial plans and handoffs, check [work cards](docs/work/README.md) first
  with the work-cards skill and `npm run cards --`. Keep the flow, plan and related cards
  current. Start [closeout](docs/work/closeout.md) once the feature works across slices.
  Keep routine work light. Review patterns across cards only when Rob asks.
- [Testing](docs/agents/testing.md) for test design, review, cost, Testmints and browser runs.
- [Documentation](docs/agents/documentation.md) for READMEs and consumer guides.
- [Delivery](docs/agents/delivery.md) for rehearsals, dependencies, AWS and immutable assets.
- [Panels](docs/agents/panels.md) for polling, history, diagnostics, rendering and motion.
- [Widgets](docs/agents/widgets.md) for publisher trust, loading, requests and examples.

[Log](docs/logging-guidance.md) substantial discoveries and decisions promptly. Skip
history dives, routine fixes and passing checks. Report every departure from Rob’s plan
in the final response. Propose guidance improvements for misses found in self-review.

Keep knowledge here, never in private memory. Append Rob’s durable principles verbatim
with context and promotion status to the [archive](docs/logs/agent-guidance-principles.md).
Promote settled rules to the owning guide in the same change. For norms reviews read
both this file and the archive. Unpromoted guidance still applies.

## Sequential card work

When RoB asks for one agent per card in sequence, give each agent ownership
from reproduction through closeout. The orchestrator reviews the design and
Testmints examples, including which fault each negative control exposed.
Bring consequential decisions to RoB with the evidence. Run the full gate,
commit the reviewed card and check status before starting the next.

## Checks and commits

- Run **`npm run check` before declaring work done and for every commit**. Pre-commit and CI
  run this gate (lint, types, production builds, tests, release checks). Iterate with fast focused
  checks and monitor full cost via the stage report.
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
  limit work to inspection or isolated local steps and report the gap. Check the
  [tarball exception](docs/agents/delivery.md#release-rehearsals) before simulating npm publication.
- Never intentionally commit a state you would be uncomfortable shipping.
  Every commit must be immediately releasable regardless of branch, push or card status.
  When consumers must remain unaffected, enforce that in code. Start subjects with release impact
  (`[minor]` feature, `[patch]` user-facing fix, `[none]` no impact). Never defer markers.
  For breaking changes to supported behavior use `[minor]` before 1.0 and `[major]` from 1.0 onward.
  End with meaningfully advanced card IDs, primary first, e.g.
  `[patch] Disclose missing selected checks [DASH-1]`. Opening or linking alone doesn't count.
  [Digger and jq](docs/contributing.md#contribution-checks) require a card ID or explicit
  `[no-story]` across the contribution since the release tag at push.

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

Give each decision one owner and pass the result to callers. Preserve independent checks
at trust boundaries. Clarify intent through names, grouping, types and data flow. Comment
only fragile facts such as cross-module ordering. Make scenarios self-explanatory.

- Catch dependency regressions before merge with minimal tests of distinct real interfaces and
  failure modes under release conditions. Avoid coverage targets, source checks, structural
  duplication and mocks that repeat the implementation. Execute SQL on its engine. Exercise
  shell and deployment I/O. Check syntax alone only for syntax contracts.
- Before changing a failing expectation or fixture, trace the first meaningful difference.
  Preserve the behavior the assertion protects, including old inputs when compatibility matters.
  When implementations share logic, check agreement against an independently worked example.
- Confirm the intended workload ran during each measurement. Discard comparisons distorted
  by defects. Repeat under equivalent conditions after an in-scope fix or leave the question open.
- Reproduce production and release misses before production edits. Run the smallest
  realistic regression at the closest meaningful interface on prior code, then with
  the fix. If impractical, record the gap and nearest evidence before choosing a fix.
- Prove one negative control per new or materially changed behavior. Show the intended
  assertion fails for a specific fault on prior code or with a small reversible fault
  where practical. Setup and syntax failures don't count. Restore and run green.
  Isolate each refusal from proven accepted inputs. Complete fixtures when schemas
  tighten so unrelated omissions cannot explain rejection.

## Commands

- Don't request approval for one-off scripts. Use existing tools and approved
  project commands. For temporary visual comparisons, run a focused Playwright
  spec through the [browser test scripts](docs/agents/testing.md#focused-browser-runs)
  and remove the temporary spec after review.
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
