# Writing and reviewing tests

## Verification cost

### What failure requires this test level?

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
- Ask separately whether the behavior needs Chromium and the full application.
  Prove routing and state transitions at the lowest useful level, then rely on that evidence.
- For layout, distinguish fitting a known slot from fitting the space a board
  allocates. Before replacing a board with an isolated panel, compare the actual
  bounds at the relevant viewports and locate the test for the input handoff.
  [The chart pilot](../logs/browser-test-audit.md#what-a-standalone-panel-left-out)
  passed with the real CSS but gave the panel 107 extra pixels of height.
  Full viewport intersection catches clipping by an ancestor. If a sibling
  can cover the reading or control, check the competing edges or hit target.
  [Details passed the viewport check](../logs/remote-panels.md#2026-12-22--request-status-and-the-live-page)
  with 9.4px hidden behind the widget.

### What must be ready before the action?

- Trace a shared helper through its callers. Identify what each consumes and
  count how often it runs per case, worker and invocation, including generated
  cases and nested runners. The [browser needed one user](../testmints-case-study.md#why-did-the-browser-need-a-second-user)
  even though the server checks needed two.
- For slow Playwright cases, inspect `phase.end` durations in the main run’s
  `check-results/playwright-artifacts/*/attachments/*.ndjson`. Read the costly
  phase before choosing a fix. The [browser audit](../logs/browser-test-audit.md)
  found image capture and unrelated sign-in during setup. After a successful
  local installed run in `npm run check`, compare `check-results/installed-phases.json`
  (milliseconds by title) with `installed.xml` and `installed.json` in the same
  directory to identify costs outside the measured phases. Look across phases
  for the same operation. Loading a board can be exercise in a delivery test
  and setup in a refresh test.
- Use [installed resource timings](../test-architecture.md#installed-resource-costs)
  to separate acquisition from cleanup. A resource can be inside a phase
  and a wait can overlap preparation. Never add those costs to phase totals.
  Use fixed, public resource names. They appear in saved measurements.

### What needs to be fresh?

- Prefer fresh state when it's cheap. Count server starts and browser navigations
  separately and measure their cost. If initialization is expensive, ask whether
  a simpler fixture or product change could make fresh starts cheaper or let
  independent interactions share a running board. Weigh reset complexity and
  order dependence.
- Share immutable dependency assets while isolating mutable application state.
  The [module helper](../../e2e/dashboard-modules.ts) reuses eligible public scripts
  within one worker. Keep each scenario's own browser context. Keep the requests
  under test live when checking headers, caching and upgrades. Playwright routing
  disables the browser HTTP cache even for unmatched URLs. In upgrade specs,
  scope reuse to setups that already route requests. A shared hook can change a neighboring
  [revalidation test](../../e2e/widget-upgrades.spec.ts).

### What actually has to wait?

- For a slow gate, trace the [stage report](../test-architecture.md#reports)
  back from the last stage to finish. For each wait, identify the input, shared resource
  or cleanup constraint that requires it. Before overlapping work, check that
  failures still fail the gate and interruption leaves no children or services behind.
- Save reports before costly changes. Alternate comparable runs with the same
  total worker budget, browser mode and integrations. Match scenario identities
  and skips, including nested runs. For moved assertions, show the new owner
  catches the fault. Compare local and CI results separately when available.
- Measure the wait the change is meant to shorten. [Both suites got slower](../testmints-case-study.md#when-both-suites-got-slower)
  while the local gate finished sooner. Overlap measures simultaneous work.
  Estimate savings from repeated elapsed times and include regressions.
- Before sharing a fixture, record when each consumer first needs it.
  [Sharing release archives](../logs/browser-test-audit.md#when-sharing-added-a-wait)
  removed three npm calls but made every dashboard test wait for files
  that only two examples used late in the run.
- Report elapsed gate and stage times separately from summed case durations. Parallel
  cases overlap and runner reports can omit preparation. Leave unexplained time
  unattributed. Record which failure each expensive check still catches and why a
  cheaper alternative would miss it. Routine changes need no timing report.
- When a slow test suggests excessive application work, count it over
  equal observation windows. Include a state where the work should stop.
  A [finished build](../testmints-case-study.md#why-was-a-finished-build-still-animating)
  exposed an animation clock that remained active without visible progress.

## Testmints

Use `$testmints` when installed for writing and reviewing Testmints tests
([install](https://github.com/robertfmurdock/testmints/tree/master/skills/testmints) via
`$skill-installer`). Every new or changed Vitest (including scripts) and Playwright scenario
uses `mint` from `@continuous-excellence/testmints-js/vitest` or
`@continuous-excellence/testmints-js/playwright` respectively. Keep runner suites, fixtures and
hooks. Keep reporting out of scenarios. Use the library's reporter and reader
for local measurements. Do not introduce shared Testmints infrastructure.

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

## Visual review in Rex

When RoB asks to review screenshots in Rex, show labeled PNG pairs inline
with the [viewer](../../scripts/rex-review.mjs). Use the same viewport and
reading for before and after. Choose the target with `rex ls --json` and
assign its full session ID to `session`. Run this from the repository root
with the paths to your captures.

```sh
rex window new -s "$session" -c "$PWD" "Panel review" -- node scripts/rex-review.mjs \
  Before /tmp/before.png After /tmp/after.png \
  Wrapped /tmp/wrapped.png Phone /tmp/phone.png
```

Each group of four arguments adds a comparison. The viewer uses Kitty
graphics and fits both images at a shared scale, rounded to terminal cells.
Resize the pane to enlarge them. Use ← and → to switch pairs, 1–9 to jump
and q to close. Tell RoB the tab name and keys. A captured label alone
cannot confirm the images rendered. No Remote Control or external app is needed.

## Focused browser runs

- For local [repeated measurements](../test-architecture.md#compare-focused-browser-runs),
  add `--measure=LABEL` to the same browser command and compare two fresh
  groups with `npm run compare:browser -- BEFORE AFTER`. Check the workload
  and sample spread before interpreting a median.
- For focused browser tests use `npm run test:browser -- github-checks` with the relevant
  spec filter. Add Playwright arguments after the filter. Use `npm run test:browser:no-build -- github-checks`
  only when the packaged build is current. Prefer these scripts over assembling a custom
  Playwright environment. If a new approval is necessary, request a narrow reusable command
  prefix where supported and leave changing filters and paths out of it.
