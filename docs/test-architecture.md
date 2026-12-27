# Test architecture

The dashboard uses tests as release evidence. A change to application code or a direct npm
dependency should either preserve the supported behavior or fail at a boundary that exposes the
regression. The suites exercise source modules, the assembled dashboard, and the artifacts a
consumer installs or deploys. The [contributor guide](contributing.md) covers setup and commands.

## Choosing a test boundary

| Behavior under test                              | What runs                                                                                                                                                                                                                                                                                                                           | Where to look                                                                                                                    |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Configuration, layout, and public data contracts | Vitest in Node exercises shared parsers and serializers, layout resolution, and signal envelopes. Core tests cover package behavior.                                                                                                                                                                                                | [Shared tests](../packages/shared/test/), [core tests](../packages/core/test/)                                                   |
| Adapters and server request handling             | Vitest runs real adapter or Hono app code in process. Injected fetchers control upstream responses. Hono's request interface exercises routing, authorization, and response contracts without a listening server. The pipeline conformance suite reuses scenarios across providers.                                                 | [Server tests](../packages/server/test/), [pipeline conformance](../packages/server/test/pipeline-adapter-contract.test.ts)      |
| Client state and component behavior              | Vitest uses happy-dom for the client project. React Testing Library renders components and hooks, with user-event for interactions and controlled time for polling and expiry. App tests cover composition.                                                                                                                         | [Vitest projects](../vitest.config.ts), [client tests](../packages/client/test/)                                                 |
| AWS tooling and repository scripts               | Vitest covers AWS configuration, bootstrap, CLI behavior, and generated deployment artifacts. Node's test runner covers selected repository tools, including check orchestration, Auth0 environment resolution, and test-summary generation in the gate.                                                                            | [AWS tests](../packages/aws/test/), [check entry point](../scripts/check.mjs)                                                    |
| Browser and hosted behavior                      | Playwright drives Chromium against local fixtures serving built assets and running dashboard servers. It checks production startup and asset version changes, layout and interactions, motion, and OIDC session behavior against a fixture identity provider. Hosted scenarios also make HTTP requests through the packaged server. | [Browser specs](../e2e/), [browser fixture](../scripts/browser-fixture.mjs)                                                      |
| Packaged server over HTTP                        | A separate container check starts the packaged server against fixture asset and upstream origins and calls it over HTTP. With Auth0 credentials, it also exercises provider-issued tokens.                                                                                                                                          | [Container endpoint runner](../scripts/container-endpoint.mjs), [endpoint scenarios](../scripts/container-endpoint-fixtures.mjs) |
| Consumer package and deployment interfaces       | The package smoke test stages release contents and exercises packaged configuration, the AWS CLI, and release assembly. CI adds checks with the exact candidate tarballs and image.                                                                                                                                                 | [Package smoke runner](../scripts/test-published-packages.mjs), [Build workflow](../.github/workflows/main.yml)                  |

Choose the narrowest boundary that observes the whole contract. For example, use a hook test
for polling state, a request-level test for the server's response, and Chromium when the
behavior depends on layout, animation, or browser session handling. A passing hook test cannot
establish that the built client loads against a deployed asset origin. The hosted checks
exercise that boundary with distinct versioned client fixtures and real HTTP requests.

## Scenario design

[Repository guidance](../AGENTS.md) defines how to change tests. New and changed Vitest
scenarios use Testmints `mint` with ordinary Vitest suites and lifecycle hooks. Setup arranges
scenario-owned data and collaborators. Exercise visibly calls the subject. Verify checks its
observable result, including collaborator calls where those are part of the contract. Related
observations belong to the same execution. Playwright examples also use Testmints.
Node scripts keep their native runner APIs.

For a regression, run the smallest meaningful reproduction against the prior behavior before
changing production code. For a new or materially changed contract, demonstrate that the test
catches a concrete broken implementation, using prior behavior or a reversible fault where
practical. Confirm that the intended assertion fails. When the original environment cannot
be reproduced, record the missing condition and the closest representative evidence.

## Local and CI execution

- `npm run check` starts lint, typechecking, the package build, the container endpoint check,
  and the standalone Lambda build independently. Vitest, Playwright, example-board CLI
  validation, and the package smoke test depend on the shared build. The package smoke stage consumes a fixed
  test release version. [Stage graph](../scripts/check.mjs)
- The installed pre-commit hook and CI invoke `npm run check`. `npm run verify` is an alias.
  [Commands](../package.json) and [hook](../.githooks/pre-commit)
- `npm run test:unit` and `npm run test:browser` are narrower entry points that build their
  prerequisites. Their `no-build` variants reuse existing artifacts. `npm test` runs unit
  then browser with one build. The gate runs them concurrently after its versioned build.
- Unit, watch and gate runs share [six Vitest projects](../vitest.config.ts).
  [Published tests](../scripts/test-published-packages.mjs) run separately under
  `scripts/published` with only PATH, HOME, TMPDIR and the temporary release fixture
  location. `npm run test:published` prepares that fixture, and its `no-build` variant
  reuses the gate build. `npm run test:installed -- ./package.tgz 1.2.3` checks a
  supplied AWS package in a fresh consumer directory.
- Full browser runs [install client and tools offline](../scripts/test-widget-install.mjs)
  outside the checkout. One Playwright worker runs the packaged queue example and
  contract specs with PATH restricted to that directory. Only the contract fixture's
  OpenSSL subprocess restores PATH to generate certificates. The main run uses the
  [dashboard configuration](../playwright.config.ts) and its own hosted fixtures.
  In the local full check, machines with 12 logical CPUs use
  [eight workers](logs/browser-test-audit.md#2026-12-22--five-warm-checks-and-a-worker-comparison).
  Other machines use half the logical CPUs, rounded down. With at least two workers,
  the installed suite gets one and the main suite gets the rest. Smaller
  machines, CI and standalone browser commands run the suites sequentially.
  If interrupted, cleanup can wait for the installed process to finish.
  Passing Playwright arguments such as `npm run test:browser -- client-startup`
  skips installation and forwards the arguments to that same main run.
- Browser checks use a Docker-hosted Playwright browser by default. A contributor with a
  native Playwright installation can set `PLAYWRIGHT_DOCKER=0`. The packaged endpoint check
  still uses Docker. CI runs the gate on Node 26 with npm 11.19.0. [Browser runner](../scripts/test-browser.mjs)
  and [Build workflow](../.github/workflows/main.yml)

## Provider and release evidence

The Build workflow requires credential-backed Auth0 checks on trusted `main` and explicitly
skips that portion on other refs. Fixture-backed endpoint and OIDC browser scenarios still
run there. The live browser case starts with a freshly minted Auth0 token, so it establishes
token acceptance through the packaged dashboard. The fixture OIDC suite separately exercises
session restoration, expiry recovery, and sign-out. [Auth0 browser case](../e2e/auth0-token.spec.ts)
and [OIDC session scenarios](../e2e/oidc-session.spec.ts)

For a non-snapshot main release, CI builds exact-version npm tarballs and a candidate Docker
image. It installs the candidate AWS tarball into a consumer directory, checks a deployed
reference composition, validates ECS packaging and runs an ephemeral Docker smoke test against
the candidate image. A separate job installs the same AWS tarball for consumer bootstrap
validation and deploys a source-free reference board. The release job publishes the saved
tarballs and promotes the verified image to `latest`. Automated dependency PRs use the normal
Build workflow and required branch checks. [Build workflow](../.github/workflows/main.yml) and
[dependency workflow](../.github/workflows/dependency-update.yml)

## Verify a published widget

The package smoke test extracts the real npm tarball and verifies that the pinned
module is byte-identical to the showcase used by Playwright. The browser suite uses
a controlled second origin so an unpublished candidate can pass the release gate.

After publication, check out the matching tag and install the project prerequisites.
Follow [Use the release widget](board-configuration.md#use-the-release-widget) in a
temporary directory with `VERSION` set to the exact release. From that directory,
compare the jsDelivr response with the extracted file.

```sh
url="https://cdn.jsdelivr.net/npm/@continuous-excellence/ze-great-dashboard-client@${VERSION:?Set VERSION}/widgets/release.mjs"
curl --fail --location --max-redirs 0 -H 'Origin: null' -D headers.txt -o served.mjs "$url"
cmp package/widgets/release.mjs served.mjs
cat headers.txt
export BOARD_CONFIG_URL="$PWD/package/widgets/release.yaml"
```

Require HTTP 200, public CORS (`Access-Control-Allow-Origin: *`), a JavaScript media
type, long-lived caching and matching bytes. Return to the repository root in the same
shell and run `npm run dev`. Open the releases board at `http://localhost:3000/boards/releases`.
Verify that the browser fetched the pinned URL, the dashboard reports a successful value
read, and the widget displays the version returned by the panel endpoint. Verify the
next reading updates the comparison. Stop the server and unset `BOARD_CONFIG_URL`.
Record the version and result on the card. A local tarball check alone cannot establish
public availability.

## Reports

The check runner writes stage results and available runner reports under `check-results/`.
The browser stage measures preparation and both test processes. Use `installed.xml` for both
installed specs and `playwright.xml` for the main suite. The dashboard count includes
only `vitest.xml` and `playwright.xml`. The report counts overlapping intervals
once when calculating unattributed time. Overlap shows simultaneous work.
Compare elapsed times at the same worker budget to estimate actual savings.
CI publishes the Markdown stage summary and uploads that directory as `check-evidence`.
It also generates a bounded `test-summary.json` and uploads it separately as `ci-evidence`
for the dashboard's test-count reader. Use the stage results and raw runner reports to
investigate a failed gate.
[Public startup spec](../e2e/client-startup.spec.ts), [check runner](../scripts/check-runner.mjs),
[summary generator](../scripts/test-summary.mjs), and [artifact upload](../.github/workflows/main.yml)

### Installed resource costs

After a successful local `npm run check`, count and total the work for
each kind of resource in milliseconds.

```sh
jq '.resources | group_by(.label)[] | {label: .[0].label,
  acquisitions: (map(.acquireMs | numbers) | length),
  acquireMs: (map(.acquireMs | numbers) | add),
  releases: length, releaseMs: (map(.releaseMs) | add)}' check-results/installed-resources.json
```

Use each row's `title` to find its phases in `installed-phases.json`.
The [HTTPS service](../scripts/widget-install/contracts.spec.mjs#L96)
includes a temporary directory, key and certificate creation, and listening.
The dashboard starts a child and waits until it is ready. Closing the child
precedes service disposal. A deferred cleanup alone has no `acquireMs`.
The `shared` array lists each Testmints preparation once with its resources
and individual waits or reuses. The current suite has none.

Only Testmints scopes contribute resource rows. Preview hosts, explicit
disposal and refused startups still contribute phase time. Compare to the
whole installed process in `summary.md` for costs outside the examples.
The [launcher](../scripts/test-widget-install.mjs) keeps raw recordings in
the disposable project. Local timing files are best effort. Missing files
or incomplete runs cannot establish a zero cost. CI keeps its JUnit report.

### Compare focused browser runs

For a local experiment, pick two fresh labels. Run the same filter and
worker budget on each version. These examples measure the contributor
keyboard scenario. Repeat both commands, alternating versions and order,
then compare the two groups.

```sh
npm run test:browser -- contributors -g 'keyboard detail' --workers=1 --measure=credits-before
npm run test:browser -- contributors -g 'keyboard detail' --workers=1 --measure=credits-after
npm run compare:browser -- credits-before credits-after
```

The [browser runner](../scripts/test-browser.mjs) still builds by default.
Like a filter, `--measure=LABEL` selects main Playwright only. The measured
interval covers its child process, including its reporters. It excludes
builds, starting the dashboard and containers, installation and teardown
of the surrounding fixtures. Use `check-results/summary.md` from separate
full checks to assess the effect on the gate.

Each measured launch appends one sample under `.browser-measurements/LABEL/`.
Use letters, digits, dots, underscores or hyphens, starting with a letter or
digit. The [recorder](../scripts/browser-measurements.mjs) keeps the raw
Playwright JSON and Testmints streams in a disposable directory. The saved
sample contains timings, titles, resource labels and run conditions. Keep
sensitive data out of test names. A failed or interrupted launch leaves an
incomplete sample. Investigate it and use new labels for a fresh experiment.
Do not cherry-pick individual repetitions. Remove old groups when finished.

The [comparison](../scripts/compare-browser.mjs) requires identical full
titles, browser mode, worker settings, Auth0 availability, platform, CPU
and tool versions recorded in the sample. A skipped, retried or partially
recorded case cannot supply a comparable run. Look at each sample's
one-minute system load averages at start and end alongside the elapsed
range. They can miss short spikes and are unavailable on Windows. Verify
the same machine, warm-up, provider paths and assertions yourself.
Matching titles alone cannot do that.

Deltas in milliseconds subtract the before median from the after median.
Each column uses its own median. Read across all four phases to spot
work moving between them. Summed work adds rounded phase durations across
workers, including overlapping time. A smaller sum alone cannot establish
that anyone waited less.

### Investigate a public browser failure

Download and unpack the failed run's `check-evidence` artifact. Find the test in
`playwright.xml` and follow its attachment paths under `playwright-artifacts/`.
Local `npm run check` uses the same layout under `check-results/`. Open the failure
PNG for a quick look. From the repository root with dependencies installed, replace
the path below with the absolute path to the inner ZIP and keep that ZIP intact.

```sh
npx playwright show-trace /path/to/trace.zip
```

Select the failed action. For navigation timeouts, check Network for the document
and any unfinished or failed assets. Compare Console and Errors with the snapshots.
The test's `testmints-events.ndjson` can identify the interrupted phase and call
even when the browser exits before saving a trace.

Public fixture specs opt in at file scope with
[`test.use(publicFailureEvidence)`](../e2e/client-support.ts). Playwright records
the first attempt and keeps traces and screenshots on failure. Captures can contain
request headers, page content and response bodies. Review the whole file before
opting in. Keep Auth0, OIDC and hosted bearer scenarios in separate files without
capture. Inspect artifacts locally before sharing them.

## Auth and packaging boundaries

- In-process Hono tests own authorization decisions and check that denied requests cause no upstream
  access. Hosted HTTP tests own hostname exposure, forwarded-host handling, and a representative
  missing and malformed bearer check through the packaged host. Both authorized reads remain in the
  shared-policy scenario because the contract spans two boards. [Hono auth](../packages/server/test/api-auth.test.ts)
  and [hosted deployments](../e2e/hosted-deployments.spec.ts)
- The fixture OIDC browser tests own session transitions. The credential-backed container checks
  exercise provider-issued tokens through the packaged API, including denied upstream access.
  The credential-backed browser startup case owns rendering with a provider-issued token.
  [OIDC sessions](../e2e/oidc-session.spec.ts), [container checks](../scripts/container-endpoint-fixtures.mjs),
  and [Auth0 browser case](../e2e/auth0-token.spec.ts)
- The staged-package check owns the publication surface and exercises generated release files and
  packaged configuration before merge. The installed-package command owns npm installation and
  invocation through the installed binary. The release workflow installs the exact candidate and
  deploys the generated composition to establish that AWS accepts it and the reference runs.
  [Staged package](../scripts/test-published-packages.mjs), [installed package](../scripts/test-installed-package.mjs),
  and [release workflow](../.github/workflows/main.yml)
