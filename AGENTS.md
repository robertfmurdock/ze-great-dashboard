# Working in this repo

A team-visible trust dashboard. The design lives in
`~/git/ze-great-idea-pit/tool-ideas/trust-dashboard.md` — read it before making architectural
decisions, because most of the surprising choices here are explained there. Changing a board-config
contract, a panel's data model, or anything the allowlist derives from counts as architectural.
When local precedent and the design doc disagree, follow the design doc or raise the conflict.

Check [implementation status](docs/implementation-status.md) for current capabilities.
For substantial planned slices and handoffs, use [work cards](docs/work/README.md).
Look for an existing card first. State the outcome, what could mislead a viewer or exceed
operator authority, and how the evidence would expose that mistake. Keep routine work light.
For card queries use the repository work-cards skill and `npm run cards --` from the root.

`docs/logs/initialization-log.md` records why this repo is shaped the way it is, and — more usefully —
the handful of things that look like bugs and are not. Read it before "fixing" something odd, and
before the first deploy: it is explicit about what has never been executed.

After a substantial work slice reaches a meaningful completion point, record the reasoning and
discoveries before context is lost, even if nobody separately asks for it. Consult
[`docs/logging-guidance.md`](docs/logging-guidance.md) for the lightweight prompts. Routine fixes and
routine passing checks do not require log entries; do not gather extensive historical context first
or turn verification into a test-results transcript.

When the implementation departs from a plan Rob approved — a step dropped, a placement changed, a
promise narrowed — say so in the completion report, not only in a log.

Keep agent knowledge in this repository, not in an agent's private memory, so every agent and
contributor works from the same record.

When Rob gives a durable engineering or collaboration principle that would help future agents
understand why current guidance exists, append the wording and context to
`docs/logs/agent-guidance-principles.md`. That archive keeps Rob's words and the history behind
them; this file states the current rules. Promote a settled principle here in the same change, and
say in the archive entry whether it was promoted. When reviewing work against this repository's
norms, read the archive as well as this file. An entry that has not been promoted still reflects
Rob's direction. When a review of your own completed work finds misses, treat them as evidence that
guidance is missing or easy to skip, and propose the guidance change.

## The two rules

**1. `npm run check` before declaring anything done.** The pre-commit hook and CI run this same
gate, including production builds and release checks. Keep focused checks fast and use the stage
report to track the cost of the full gate.

**2. New dependencies need justification.** A tool whose pitch is trustworthiness should not accrete
packages. Say what it buys and what it costs in the change that adds it. This is the design doc's
_curated dependencies_ constraint, and it is why there is no test-HTTP library (Hono's
`app.request()` covers it), no husky (`core.hooksPath` covers it), and no separate formatter (Biome
does both).

## Commit discipline

For requested implementation work, make local commits by default once the scoped change is
reviewed and green, unless asked to leave it uncommitted. Reviews and proposals stay read-only.
Get explicit permission to push. Never bypass hooks or amend without an explicit request.

Plan independently safe slices. Stage specific paths and inspect the staged diff. Commit the
tree that passed `npm run check`, including the tests that prove the behavior. The hook checks
the working directory, so isolate unrelated changes and leave inputs alone during verification.
If related changes accumulated, verify them together or independently verify each split.
After a failed hook, fix the problem and retry as a new commit. Verify status afterward.

Start each subject with its release marker. End it with the IDs of cards meaningfully advanced,
primary first, for example `[patch] Disclose missing selected checks [DASH-1]`. Simply opening
or linking a card does not count. Across the contribution since the release tag, include a
card ID or explicitly record `[no-story]` for work without a card. Digger and jq check the
combined evidence at push time. See [contribution checks](docs/contributing.md#contribution-checks).

## Release evidence and dependency updates

Assume every commit may be pushed immediately. Make each commit safe to push and choose its
release marker for the change it actually contains: for example, `[minor]` for a user-facing
feature, `[patch]` for a user-facing fix, and `[none]` for work with no release impact. Being local,
unpushed, or part of an ongoing initiative is not a reason to mark a releasable change `[none]`
or defer its release marker to a later commit.

Committing means the change is releasable. Card completion is independent of release timing.
When an increment must leave consumers unaffected, enforce that in the code. An open card,
an unpushed branch or an expectation about when someone will release cannot protect consumers.

Tests are release evidence, not coverage theater. Their purpose is extremely high confidence that an
automatic dependency update works in release-relevant conditions or fails before merge. Spend the
fast-check budget on distinct real interfaces and failure modes, not duplicated structural
assertions, source-text checks, or coverage targets. When an update exposes a regression, add the
smallest meaningful real-interface regression test that catches that class of breakage next time.

**A test miss starts with reproduction, before a fix.** When a production or release-relevant
defect exposes an evidence gap and a fix is being planned, first add or adapt the smallest realistic
test that demonstrates the observed bad behavior on the prior implementation. Run it red before
changing production code, then run it green with the correction. Use the closest meaningful
interface—not a mock that merely mirrors the intended implementation. If reproducing the condition
is not reasonably possible (for example, a real provider session or browser privacy policy), record
that boundary and the nearest representative evidence before choosing the fix. A test that only
looks plausible but still passes on the known-bad implementation is not regression evidence.

**Behavioral evidence needs a negative control.** For a new or materially changed behavioral
contract, name a concrete broken implementation the test must detect and demonstrate that it does.
Prefer red/green against the prior implementation; when behavior already exists, use a small,
reversible fault where practical. Check that failure comes from the intended observable assertion,
not a syntax error, failed setup, or unrelated gate. Restore the implementation and run green.
Isolate the condition being tested so another condition cannot make the assertion pass for the
wrong reason. A rejection scenario starts from an input an accepting scenario proves valid; when a
schema tightens, complete any partial fixtures so their rejections cannot pass on an unrelated
missing field. Apply this to meaningful contracts rather than multiplying executions per assertion;
a passing test alone does not establish that the claimed behavior is protected.

Use relevant focused checks while iterating to get feedback quickly, but every commit must still run
the unified `npm run check` gate so unrelated effects cannot evade release evidence.

The daily `Update npm dependencies` workflow updates direct npm dependencies in the root project and
every workspace, then opens a PR with rebase auto-merge enabled. The existing Build workflow and its
normal protected-branch requirements are the only acceptance boundary; auto-merge never replaces
them. GitHub Actions and Docker base-image updates remain deliberate review work.
The npm toolchain pin is also deliberate for now: dependency automation excludes it until a separate
review decides how to update npm alongside the Node 24/npm 11.19.0 CI contract.

## Consumer-facing documentation

README files and setup, deployment, and configuration guides are for people deciding whether to use
the dashboard or trying to use it—not for contributors reconstructing the repository. Before
editing one, name its audience and the decision or task the reader needs to complete. Review the
result as a first-time consumer with no repository context:

- Does it say what the product does, what is supported, what is out of scope, and what the reader
  should do next?
- Do every command, link, version, default, and configuration example match the current product and
  work for the audience being addressed?
- Does each section help the reader evaluate, install, configure, deploy, or safely operate the
  product? If it mainly explains implementation history, test mechanics, release internals, or
  contributor workflow, move it to contributor or architecture documentation.
- Can a consumer understand security boundaries and required ownership without knowing package
  names, internal stages, or the repository's development history?

After `npm run format`, re-read changed documentation code fences; the formatter can rewrite an
indented YAML fragment so it reads as a top-level key. Prefer complete, copyable examples to bare
fragments.

Keep the top-level README especially short and consumer-oriented. Do a final pass looking for
contributor vocabulary such as “the repository currently,” implementation status, test commands,
capture scripts, internal roadmaps, or design archaeology; remove it unless it directly helps a
consumer succeed.

Audience focus is not a reason to erase useful depth. Preserve and make easy to find the evidence a
prospective user needs to decide whether the product fits: feature and status examples, screenshots
or demos, security behavior, measured operating costs, supported versions, and package/version
badges near the top. Layer that proof after a concise introduction when necessary rather than
removing it as non-procedural detail.

Contributor and architecture documents have a different audience. They should retain test and
release mechanics, capture procedures, compatibility contracts, design rationale, and implementation
history when those details help a contributor change the project safely. Tighten stale or repeated
material, but do not delete contributor information merely because it does not belong in a consumer
guide; move it to the correctly named document when placement is the problem.

## Code and test design

Let code structure carry the explanation: improve names, grouping, data flow, and types before
adding a comment. Reserve comments for facts a reader could otherwise break, such as an ordering
another module depends on or behavior that looks like a bug and is not. In tests, an explanatory
comment can hide a scenario that is not legible on its own.

**Tests justify themselves by running the code they test through its real interface.** A test that
only checks source text or repeats an implementation detail has no meaningful behavioral value. For
example, tests of SQL must execute the SQL against the database engine that interprets it; tests of
a shell or deployment interface must exercise its observable inputs and outputs, or validate syntax
when syntax is the actual contract. Prefer a smaller number of real contract tests over symbolic
assertions about how the implementation happens to be written.

**A test case is an input scenario plus one execution of the subject and its observable outputs.**
Assertions about different aspects of the same output belong together; splitting them into separate
tests does not add coverage if each test repeats the same setup and subject execution. Organize
those assertions into named sections or small assertion helpers when that improves legibility.
Arrange an input value once, pass that same value through the subject, and compare its observable
result to it; do not duplicate semantically meaningful test data as disconnected literals on either
side of the action. This keeps the exercised data flow obvious and makes accidental substitution
visible. Execute the subject again only when the input scenario is intentionally different, or when
repeated execution is itself the behavior under test (for example, proving deterministic output).
When one input supports several requested output formats, exercise each intentional request once and
compare the results as one scenario where practical. Avoid wall-clock sleeps and repeated expensive
setup; use fake or controlled time for timing behavior and reserve browser tests for behavior that
requires a real browser.

Keep test bodies linear and easy to preview. Test-case tables should declare scenarios and expected
outcomes; they should not require the reader to execute branching logic in the test definition to
discover which path is under test. When cases have different observable contracts, use separate
tests or named case tables. Put shared branching in production-facing helpers or small test helpers,
not in a conditional decision tree inside the assertion flow.

For asynchronous behavior, await the subject’s completion or use a bounded condition-based wait
for its observable result. Do not assume that one tick, microtask flush, or event-loop pump completes
unrelated I/O. Keep assertions about controlled retry or polling time separate from completion of
other asynchronous prerequisites.

## React and browser tests

Test components and hooks at their narrowest meaningful interface: render presentational components
directly and use `renderHook` for hook state. Parent tests should verify the composition they own,
not repeat child structural invariants. Assert accessible behavior and public state rather than
incidental DOM tags or layout structure.

Use Testing Library's `user-event` by default for clicks, typing, keyboard navigation, and focus.
Query by accessible role and explicitly `await` asynchronous interactions so the completion boundary
is visible in the test. `getBy*` and `queryBy*` queries are synchronous; `getBy*` throws when missing
and `queryBy*` returns null. `findBy*` queries return promises and must be awaited. Use `fireEvent`
only for a low-level event contract that `user-event` cannot express, such as a synthetic pointer
event, or when controlled time makes user-event's own interaction timers part of the tested behavior.

Await the actual asynchronous operation when its completion is available. Otherwise use bounded
`waitFor` assertions against live hook state or `findBy*` for the expected UI. Do not capture an
unfinished state snapshot and then wait on that stale value. Keep subject actions outside retrying
assertion callbacks; in Testmints, observable assertions and their condition-based waits belong in
`verify`.

Use `act` to contain the actual operation that causes React updates when needed, such as releasing
a controlled response or advancing timers. Do not use empty `act(async () => {})` callbacks or
generic event-loop-pumping `settle` helpers as completion signals. Advancing fake time does not
complete unrelated I/O; await its result separately. Browser animation tests should synchronize on
frames or animation events rather than fixed-duration sleeps.

Browser (Playwright) tests follow the same Testing Library principles for ordinary interactions:
accessible roles and names, user actions, and observable outcomes. Use browser measurements only
when the contract is itself geometry, motion, or navigation. Choose browser scenario boundaries by
the behavior proved and the setup it needs, never by retry granularity. Scenarios share one
packaged dashboard process; a test owns its own server lifecycle only when startup or a distinct
packaging contract is its subject.

Client tests already receive React `afterEach(cleanup)` from `packages/client/test/setup.ts`.
Do not register duplicate React cleanup in individual tests or fixtures. Keep shared mock, global,
and timer restoration in ordinary Vitest hooks; reserve scoped disposal for resources specific to
one scenario's setup.

## Writing tests with Testmints

When writing or reviewing Testmints tests, use `$testmints` if installed. The
[upstream Testmints skill](https://github.com/robertfmurdock/testmints/tree/master/skills/testmints)
can be installed with `$skill-installer`.

Testmints is the standard for this repository's Vitest and Playwright tests, including the script
tests run by Vitest. Write every new or changed scenario with `mint` from the matching adapter
(`@continuous-excellence/testmints-js/vitest` or `@continuous-excellence/testmints-js/playwright`).
Keep ordinary runner suites, fixtures, and lifecycle hooks. Do not enable reporting or add shared
Testmints infrastructure.

Testmints adds semantics that should inform test-design decisions. Phase labels make claims about
what the test arranges, executes, and proves; merely fitting code into those labels does not make
the claims true. Treat an awkward or incoherent phase boundary as a review question. Identify the
real subject and resolve the discrepancy by changing ownership, splitting distinct scenarios,
consolidating duplicate evidence, or dissolving a redundant test into existing contracts. Even an
imperfect Testmints test can expose its own incoherence; syntactic conformity is not proof that the
semantic questions have been resolved.

Preserve the scenario's real data flow: `setup` arranges
isolated inputs, apps, mocks, clocks, and scoped resources; `exercise` visibly performs the
meaningful subject action; `verify` owns every observable assertion, including collaborator calls.
Do not assert while the action is in progress. The phases should expose one feature-owning subject
from the outside perspective. If they instead harvest observations, expose multiple inflection
points, or require incidental-DOM assertions, split the contracts or extract a narrower production
boundary. Resolve the semantic mismatch rather than falling back to a native Vitest test body.

Create scenario-specific values once in `setup`, return them, carry them through `exercise`, and
compare the resulting public or collaborator evidence to those same values in `verify`. Do not
repeat meaningful inputs as disconnected literals across phases; phase boundaries should reveal the
scenario's actual data flow.

A test name must not promise a broader contract than the scenario exercises. Revisit names after
refactoring.

Prefer one location for each arranged value in the setup result. Reference a value through its
existing owner when practical instead of returning aliases or duplicate owner/child fields. Keep
distinct before-action snapshots when the earlier state is part of the contract.

One input scenario has one visible exercise. Split cases with materially different inputs, actions,
or contracts; repeat an exercise only when repetition is itself the behavior under test. Group
scenarios by contract boundary with `describe`. Construct an app, client, store, or other enabling
world in `setup` when a later request or interaction is the subject, but do not force a scenario
through a shared fixture when inlining or composing its setup is clearer. A typed, branch-free
descriptor table is appropriate only for a genuinely uniform mapping; its fields should make the
scenario and expected outcome clear, and fresh mocks belong in `setup`, not the descriptor.

Fixtures may arrange reusable world state and assertion helpers may name a stable invariant, but
neither may register a test or hide its subject action. Add helpers, fixture builders, and tables
only when they make the scenario easier to read at the call site. Static, context-free defaults may
be file-scoped; scenario-specific values and fresh mutable collaborators remain setup-owned. Keep
expected-rejection wrappers local until the adapter supports them natively: fail if the action
resolves, return the error to `verify` if it rejects. Keep shared teardown in Vitest `afterEach`
or existing suite hooks; do not repeat it in scenario setup just to use Testmints cleanup. Reserve
`scope.using()` and scoped cleanup for one-time resources or cleanup specific to that scenario’s
setup, such as a temporary directory or server acquired there.

```ts
test(
  'rejects an invalid access token before any adapter fetch',
  mint({
    setup: () => ({ ...protectedValueFixture(), headers: { authorization: 'Bearer wrong' } }),
    exercise: ({ app, headers }) => app.request('/api/boards/ops', { headers }),
    verify: (response, { fetcher }) => {
      expect(response.status).toBe(401)
      expect(fetcher).not.toHaveBeenCalled()
    },
  }),
)
```

```ts
function rejects<Input>(action: (input: Input) => Promise<unknown>) {
  return async (input: Input) => {
    try {
      await action(input)
    } catch (error) {
      return error
    }
    throw new Error('Expected the exercise to reject.')
  }
}

test(
  'denies an untrusted token',
  mint({
    setup: tokenFixture,
    exercise: rejects(({ verifier, token }) => verifier(token)),
    verify: (error) => expect(accessDenied(error)).toBe(true),
  }),
)
```

## Commands

|                      |                                                                     |
| -------------------- | ------------------------------------------------------------------- |
| `npm run check`      | The full gate. Lint, typecheck, builds, and tests.                  |
| `npm run dev`        | Vite on 5173 + server on 3000, HMR through the real rendering path. |
| `npm run test:watch` | Vitest in watch mode.                                               |
| `npm run format`     | Biome, writing fixes.                                               |
| `npm run build`      | Production client build.                                            |
| `docker compose up`  | The deployed shape, against a published `ASSET_PATH`.               |

## AWS command boundary

For consumer-facing AWS administration, do not wrap or execute AWS CLI commands from this package.
CLI commands should validate local inputs and emit stable files, template paths, or structured AWS
command arguments for administrators and CI to invoke explicitly. This keeps AWS identity, approval,
logs, and side effects visible at the call site. Preserve ease of use with copyable documented
commands and machine-readable output—not hidden subprocesses. Read-only diagnostics are an explicit
exception only when a command is clearly named and documented as a diagnostic.

## The one mechanism to understand first

The client is an **Immutable Web Application**. It is built once, published to
`{cdn}/dashboard/{version}/`, and contains **zero environment values** — which is what lets one build
serve any environment, and makes promoting or rolling back a client version a single environment
variable on the server with no rebuild.

That works via one rule. `vite.config.ts` sets `base: '/__ASSET_PATH__/'` **unconditionally**, dev
and prod alike. The server's only rewriting is replacing that sentinel with the real asset path. Dev
uses the identical code path because Vite's dev server also serves under the sentinel prefix.

Things that follow, and are load-bearing:

- `index.html` is **deployable configuration**, not a build artifact to bake in. It is fetched from
  `{assetPath}/index.html` at runtime. Baking it into the server image would serve one version's
  assets under another version's hashed filenames — the most confusing available failure.
- `<base href>` is **not** an option. It would repoint _every_ relative URL including `/api`, sending
  proxy calls to the CDN.
- `window.env` is injected as the **first** element of `<head>`, because the client's modules read it
  during initial evaluation. Later is a race.
- The entrypoint is served `cache-control: no-store`. The assets it names are immutable and cached
  hard; this document is not.

`e2e/hosted-deployments.spec.ts` checks this rendering path through the packaged server with
two fixture client versions that have different hashed filenames.

## Things that are security-relevant, not stylistic

- **`window.env` is browser-visible.** Only public values go in it. Anything secret lives in the
  server's environment and must never reach the template. There is a test asserting
  `BOARD_CONFIG_URL` does not leak.
- **Board config never holds credentials.** It names an environment variable (`token_env:`); the
  value lives in the environment. The failure mode is a PAT in git history, which is not a thing to
  discover later.
- **Duplicate panel ids fail validation loudly.** Ids will key the Stage 2 allowlist and address
  panels in the proxy URL, so "whichever came first" would silently repoint a URL.
- **The allowlist is `packages/server/src/allowlist.ts`, and every rule deciding what the proxy
  will fetch belongs there** — including predicates over browser-supplied input such as a branch
  query. Adapters receive already-authorized input; routes in `app.ts` apply the rule. Test it at
  the route: pair an accepted case with a table of near-miss refusals (other configured lists,
  case, separators, prefix stems), and assert each refusal makes no upstream request. Say in the
  change summary and commit message that the allowlist changed and needs human review. Wrong there
  is a vulnerability, not a rendering bug.
- **Board-config fields and their cross-field rules live in the shared schema**
  (`packages/shared/src/board-config.ts`), not only in an adapter. The published editor schema and
  the `validate` CLI that consumers run before deploying see only the shared schema, so
  adapter-only validation passes validation and then fails at server startup — even where
  neighboring fields set that precedent.
- **A breaking board-config change is proven against a real consumer board.** Run the built
  validator on a consumer's current board (it must fail, naming the fix in the error _message_,
  which is what the CLI prints) and on a migrated copy (it must pass). The consumer guide shows the
  before and after.

## Signals and state

- **Stateless server. No database or persistent history.** The dashboard is a lens, not a ledger.
  Its immutable template cache is keyed by asset path and lost freely on restart.
- **Browser history is a bounded cache of public source readings, not an independent authority.**
  Current polling renders first and remains authoritative. Missing, expired, or disconnected test
  history can be repaired from a small source-history window on a sparse cadence. Repairs run
  opportunistically, never delay current polling, and disclose incomplete evidence. Losing browser
  storage loses context, not the underlying truth; no server history store is introduced.
- **`state: "error"` is still HTTP 200.** An upstream being down is a fact to render, not a failure
  of the proxy. 5xx is reserved for the proxy's own breakage. Getting this backwards makes a broken
  upstream look like a broken dashboard.
- A panel that cannot be read must **say so** — never render as healthy, never render blank. For a
  trust radiator a blank panel is the worst outcome available.

## Feature-module evolution

New panels keep source credentials and server adapters server-only. Client lifecycle work emits
public evidence through the client `DiagnosticSink`; it must not reach into browser storage or the
Diagnostics UI. Define each panel's compact public diagnostic projection alongside its presentation
boundary, and keep `App` as composition rather than feature-specific lifecycle logic. Continue the
curated-dependencies rule above. Each panel type registers its symbol, renderer, observation
strategy, and diagnostic projection in `packages/client/src/panel-registry.tsx` under one typed
contract. Derive supported types from that registry. Do not maintain a separate list of supported
types.

**Mind your own backyard.** This repository owns its contracts, not its consumers' features or
backlogs. Define an extension or integration API and prove it with fixtures through its real
interface: fixture modules, fixture origins and captured or controlled responses. Scope work so it
completes at that interface. Do not make completion wait on another product adopting the API, and
do not plan, track or build a consumer's side of an integration here. A named consumer can
motivate the design and serve as an example, not a deliverable.

A showcase example is the working-case test module for the contract it demonstrates, not a
separate deliverable with separate tests. Write it only against the published contract and run it
in that contract's release evidence, so a dependency update that breaks it fails before merge.
Keep failure and hostile cases in tiny single-purpose modules; the showcase does not double as a
negative control.

## Design constraints for the cosmetic work

Most of the work ahead is visual, and `npm run dev` is the loop for it.

- Sized for a wall: `font-size` scales with the viewport, so the same board reads on a laptop and on
  a TV across the room.
- **Status is never color alone.** Every status pairs with a glyph and a label. The palette in
  `styles.css` was validated computationally against the dark surface for CVD separation and
  contrast — if you change a status color, re-validate rather than eyeball it.
- Status colors (good/warning/serious/critical) are reserved and never reused as categorical series
  colors.
- Panel real estate is at a premium: prefer symbols to words for panel evidence, and put further
  explanation behind hover, focus, or tap. This never replaces the glyph and label a status
  requires.

For shared layout transitions and animation objectives, see [Motion design](docs/motion-design.md).
