# Writing and reviewing tests

## Verification cost

- Sketch the action and expected result beside the closest existing scenario. For each
  added variation, ask what could break while the existing case still passes. A second
  viewport needs a layout risk. If two dimensions can fail independently, vary each
  once against a common baseline. Cross them only to expose an interaction.
- Choose the interface that exposes the fault, then use an existing suite to exercise it.
  Moving a test to another architectural layer rarely requires a new runner. Before adding
  a suite, invocation or setup path, name the execution requirement the current runs
  cannot meet and the failure that sharing them would hide. Count maintenance cost even
  when parallel execution hides the elapsed time.
- Keep focused and full runs on the same discovery and setup path for the tests they share.
  Reuse expensive preparation where isolation permits. Retire redundant orchestration
  when moving scenarios and verify that existing callers still run the intended tests.
- For browser tests ask separately whether the behavior needs Chromium, the full
  application and a fresh application. Prove routing and state transitions at the
  lowest useful level, then rely on that evidence. Prefer fresh state when it's
  cheap. When repeated initialization is costly, trace the cost to its owner.
  Ask whether a simpler fixture or a product improvement would make fresh starts
  cheaper or let independent interactions share one running board. Weigh the
  savings against reset complexity and order dependence. Count server starts
  and browser navigations separately. Neither count measures initialization cost.
- For layout, distinguish fitting a known slot from fitting the space a board
  allocates. Before replacing a board with an isolated panel, compare the actual
  bounds at the relevant viewports and locate the test for the input handoff.
  [The chart pilot](../logs/browser-test-audit.md#what-a-standalone-panel-left-out)
  passed with the real CSS but gave the panel 107 extra pixels of height.
- Share immutable dependency assets while isolating mutable application state.
  [stubDashboard](../../e2e/client-support.ts) reuses public esm.sh scripts in
  one worker. Keep each scenario's own browser context. Use live delivery
  for tests of network headers, caching and upgrades.
- Trace changed helpers through all callers. Count how often setup runs per case,
  worker and invocation, including generated cases and nested runners. A build added
  to shared setup can cost more than the scenario that prompted it.
- For costly changes, save stage and runner reports before editing. Repeat comparable
  runs before and after with the same worker count, browser mode and integrations.
  Check which scenarios actually ran, including nested runs. Account for moved or
  removed assertions and show the new owner catches the fault. Compare locally and
  in CI where available.
- For slow Playwright cases, inspect `phase.end` durations in the main run’s
  `check-results/playwright-artifacts/*/attachments/*.ndjson`. Read the costly
  phase before choosing a fix. The [browser audit](../logs/browser-test-audit.md)
  found image capture and unrelated sign-in during setup. After a successful
  local installed run in `npm run check`, compare `check-results/installed-phases.json`
  (milliseconds by title) with `installed.xml` and `installed.json` in the same
  directory to identify costs outside the measured phases.
- Report elapsed gate and stage times separately from summed case durations. Parallel
  cases overlap and runner reports can omit preparation. Leave unexplained time
  unattributed. Record which failure each expensive check still catches and why a
  cheaper alternative would miss it. Routine changes need no timing report.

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
  When only the next poll matters, jump to it. Step through intervening callbacks
  when their sequence matters. [The glide example](../logs/browser-test-audit.md#skip-the-wait-before-the-glide)
  separates reaching the poll from observing real motion.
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

## Focused browser runs

- For focused browser tests use `npm run test:browser -- github-checks` with the relevant
  spec filter. Add Playwright arguments after the filter. Use `npm run test:browser:no-build -- github-checks`
  only when the packaged build is current. Prefer these scripts over assembling a custom
  Playwright environment. If a new approval is necessary, request a narrow reusable command
  prefix where supported and leave changing filters and paths out of it.
