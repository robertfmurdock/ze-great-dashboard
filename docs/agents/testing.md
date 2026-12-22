# Writing and reviewing tests

## Verification cost

- Choose the interface that exposes the fault, then use an existing suite to exercise it.
  Moving a test to another architectural layer rarely requires a new runner. Before adding
  a suite, invocation or setup path, name the execution requirement the current runs
  cannot meet and the failure that sharing them would hide. Count maintenance cost even
  when parallel execution hides the elapsed time.
- Keep focused and full runs on the same discovery and setup path for the tests they share.
  Reuse expensive preparation where isolation permits. Retire redundant orchestration
  when moving scenarios and verify that existing callers still run the intended tests.
- For costly changes to tests, shared fixtures or build tasks, save stage timings before
  editing. Count repeated setup across callers and compare equivalent runs locally and
  in CI where available. Keep a representative integration check and cover variations
  at the cheapest layer that exposes each fault. Explain any substantial remaining
  slowdown, the evidence it buys and the alternatives.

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

## Focused browser runs

- For focused browser tests use `npm run test:browser -- github-checks` with the relevant
  spec filter. Add Playwright arguments after the filter. Use `npm run test:browser:no-build -- github-checks`
  only when the packaged build is current. Prefer these scripts over assembling a custom
  Playwright environment. If a new approval is necessary, request a narrow reusable command
  prefix where supported and leave changing filters and paths out of it.
