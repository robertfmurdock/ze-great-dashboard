# Contributing

## Prerequisites

Use Node.js 26+ and npm 11+.

Browser checks require the OpenSSL command-line tool to generate a temporary TLS certificate
for the incident fixture. Only the test container trusts it. This keeps real HTTPS verification
in the packaged exchange without committing a key or installing another npm dependency.

Browser checks use Docker by default, so install Docker Desktop or use a Linux Docker engine. The
containerized Playwright server keeps local browsers aligned with CI. If your environment deliberately
manages Playwright browsers natively, opt out explicitly with `PLAYWRIGHT_DOCKER=0 npm run test:browser`.

## Planning a change

Use [work cards](work/README.md) to find an open question, plan a reviewable slice or hand
off the evidence behind a decision. Routine fixes can go straight to the change.

## Feature incubation

For a new unsettled contract, write down the supported behavior to preserve, what must
fail closed by default, what works with `ENABLE_PRERELEASE_FEATURES=true` and whose
review will settle it. One operator decision enables all incubating features on the
same artifacts. Keep board permissions separate. Extend the shared schema and guard
execution independently. Test both modes through packaging and runtime, including
security and failure evidence. Document opt-in and rollback before release.

[Dashboard modes](../packages/shared/src/dashboard-mode.ts) define availability.
Select the [board contract](../packages/shared/src/board-config.ts) once with
`boardContractFor(prerelease)`. Use `.at(assetPath)` for release validation so the editor
URL and runtime schema travel together. Vite publishes both contracts. For widgets,
[one presentation](../packages/client/src/widget-presentation.tsx) pairs the renderer
with its security disclosure. Enforce access independently at the server boundary.

Reserve incubation for work behind this switch. Describe incomplete provider evidence
directly, including which observations would support a stronger claim.

An incubating contract can change or disappear. For example, requiring a new widget
policy pin can be `[minor]` and correcting a preview validation bug can be `[patch]`.
Follow the [release markers](#contribution-checks) for changes to supported boards.
Never move a regression behind the switch. To graduate a feature, obtain explicit owner review,
stabilize its guide and tests, remove its gate and admit it to the supported schema.
Keep the shared switch for other work.

## Contribution checks

Install [jq](https://jqlang.org/download/) and run `npm ci` from the root. This installs
Digger and work-cards from the lockfile and activates the tracked Git hooks. The pre-push
hook runs the local Digger binary without downloading anything.

Run `npm run lint` for the lint stage of `npm run check`. Biome checks the repository.
[React lint](../eslint.config.js) checks client source for impure render work and
incorrect memo callbacks. Use a subscribed clock for live time and an effect for
animation start times. Pass an inline function to `useMemo`. Run the affected
packaged scenarios as well. Lint can miss stale readings.

Start each commit subject with the change's release impact. A breaking change to
supported behavior uses `[minor]` before 1.0 and `[major]` from 1.0 onward. Document the
migration in either case. Use `[minor]` for a compatible feature, `[patch]` for a fix
and `[none]` for work with no release impact. Keep each commit safe to push.
Stage intended paths, review the staged diff and keep the working tree consistent
with it while the pre-commit hook runs.

Attribute work by ending the subject with the card IDs it advances, primary first.
Use `[no-story]` for work without a card. Two examples follow.

```text
[patch] Disclose missing selected checks [DASH-1]
[none] Correct a contributor guide link [no-story]
```

The pre-push hook and branch builds check the **contribution**. Digger looks back to the
last numeric release tag such as `0.34.2`. At a tagged tip it reports the contribution ending
there. At least one subject must supply a release marker and at least one message must supply
a card ID or `[no-story]`, even for documentation. They can be different commits. An inline
Markdown link alone does not count. Digger reports `no-story` in its story IDs as an explicit
exception. Reviewers still check the attribution and actual release impact.

Preview the contribution after committing from a full checkout with current release tags.

```sh
git fetch --tags
scripts/check-contribution.sh
```

Tag pushes and branch deletions need no new decision. Each outgoing branch is checked at
its proposed tip. CI fetches release history independently. The local push scenarios in
`npm run check` run both locally and in CI.

## Local development

```sh
git clone https://github.com/robertfmurdock/ze-great-dashboard.git
cd ze-great-dashboard
npm install
npm run dev
```

Use a local board file when needed:

```sh
BOARD_CONFIG_URL="$PWD/boards/ze-great-team.yaml" npm run dev
```

### React Compiler

The [Vite configuration](../packages/client/vite.config.ts) uses the same React Compiler
preset in development and production. It automatically memoizes eligible work in components
and hooks. Make changing inputs explicit, including [elapsed time](../packages/client/src/useElapsedTime.ts)
and [diagnostic snapshots](../packages/client/src/diagnostics.ts). Keep existing memoization.
The [polling comparison](logs/browser-test-audit.md#what-would-change-for-a-board-using-memo-today)
still favored keeping the PanelRenderer wrapper.

Three development dependencies add about a second to the client build here.
`@rolldown/plugin-babel` connects Vite to `@babel/core`, which runs
`babel-plugin-react-compiler`. The browser loads the runtime from the existing React pin.
Operators have nothing to configure. To roll back, revert the integration together with its
development dependencies and runtime assertion, then rebuild and run the full gate.

## Quality gate

See [Test architecture](test-architecture.md) for suite boundaries and release evidence.

Run the full repository gate before handing off work:

```sh
npm run check
```

| Command                                                                       | Purpose                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                                 | Start the client and server development loop.                                                                                                                                                                                                                                                                                          |
| `npm run ado-entra-token`                                                     | Write a short-lived local Azure CLI delegated token file.                                                                                                                                                                                                                                                                              |
| `npm run check`                                                               | The same release evidence—lint, six TypeScript projects, one package build, unit and browser tests, packaged-container endpoint checks, example-board validation, and published-package smoke tests—run through a concise dependency-aware report. Independent checks run together; dependent checks wait for their declared artifact. |
| `npm run test:browser`                                                        | Build the client and run browser tests independently through Docker by default.                                                                                                                                                                                                                                                        |
| `npm run test:watch`                                                          | Run unit tests in watch mode.                                                                                                                                                                                                                                                                                                          |
| `npm run build`                                                               | Build the production client.                                                                                                                                                                                                                                                                                                           |
| `npm run format`                                                              | Apply Biome formatting fixes.                                                                                                                                                                                                                                                                                                          |
| `docker compose up`                                                           | Run the published GHCR server image against a published asset path.                                                                                                                                                                                                                                                                    |
| `docker compose -f docker-compose.yml -f docker-compose.local.yml up --build` | Build and run the current source locally.                                                                                                                                                                                                                                                                                              |

The pre-commit hook and CI both run `npm run check`, including the production client and standalone
Lambda builds. `npm run verify` is an alias.

New dependencies need a clear justification: the project deliberately keeps its dependency surface
small.

## Automated npm dependency updates

The scheduled **Update npm dependencies** workflow runs daily at 17:00 UTC and can also be started
manually from GitHub Actions. It updates direct dependencies in the root project and every npm
workspace, regenerates `package-lock.json` without lifecycle scripts, and opens a pull request only
when there is a change. Playwright advances only after Microsoft publishes the matching pinned
browser image; an unpublished image is deferred to a later run while other updates continue. Its
rebase auto-merge waits on the normal required Build workflow; it does not create a shortcut around
release checks. The same update can be prepared locally with:

```sh
npm run update:dependencies
```

The workflow requires the repository secret `DASHBOARD_PAT`, owned and rotated by a repository
administrator. Use a fine-grained PAT scoped only to this repository with **Contents: read and
write**, **Pull requests: read and write**, and **Workflows: read and write** permissions. Workflow
access is needed only because a dependency update can legitimately change a package that alters CI
configuration; the token is used only for the branch, pull request, and auto-merge operations.

GitHub Actions and Docker base-image changes are deliberately outside this automation and receive
normal human review.

Use focused checks that exercise the interface under active work while iterating. Before committing,
always run the unified `npm run check` gate as well. Its `START`, `PASS`, `FAIL`, and `BLOCKED`
lines keep concurrent work readable; failed child output is grouped beneath its stage and the final
ledger is always in the same order. It is the release-evidence boundary for
unexpected cross-package, browser, container, board-validation, and published-package effects. The
automated updater deliberately excludes the pinned npm toolchain for now; updating npm itself needs
a separate review of its relationship to the Node 26/npm 11.19.0 CI contract.

## AWS bootstrap output contract

Bootstrap validation and handoff commands support `--format json|text`; the formats are
behaviorally equivalent. JSON is the stable automation contract and text is the operator-facing
contract. `--format-shell` is an intentional exception: it emits only one copy/pasteable AWS shell
command, while remediation is available from JSON or text. Remediation wording and commands must
come from the AWS package's package-owned instruction model, not from a second CLI, workflow, or
Markdown procedure. AWS commands are emitted for explicit administrator review and invocation; the
library never hides or executes AWS mutations.

CLI backward compatibility has high value. Treat command names, flags, defaults, output format,
JSON field names and meanings, and exit statuses as public bootstrap contracts. Prefer additive
fields, new opt-in flags, and explicit migrations. Any change that could break an existing user or
automation must be called out in the change and approved by a human before merging; passing tests
alone is not approval. Add a meaningful real-interface compatibility test for the preserved behavior
or the approved migration path.

## Container image

The Dockerfile deliberately splits the build and runtime concerns. An Alpine Node 26 builder runs
the existing `esbuild` dependency and emits one standalone server bundle; the production image is
the free, shell-free Google Distroless Node 26 Debian 13 `nonroot` image and contains only that
bundle and the board files. This keeps npm, `tsx`, source files, and build-time dependencies out of
the deployed image without adding a dependency to the repository.

Both base images are pinned to reviewed multi-architecture manifest SHA256 digests. A digest update
is therefore an intentional review of the builder and runtime release pair, rather than an
automatic tag refresh.

## Regression and compatibility testing

Tests are release evidence, not coverage theater. Spend the fast-check budget on distinct, real
interfaces and failure modes that give extremely high confidence an automatic dependency update
works in release-relevant conditions or fails before merge. Do not add duplicate structural
assertions, source-text checks, or coverage targets. When an update exposes a regression, add the
smallest meaningful real-interface regression test so that class of breakage is caught next time.

Treat existing tests as contracts for previous defaults and behavior. When adding a feature, prefer
adding new tests over editing existing tests, so the old behavior remains visibly defended. New
board-format fields should have both feature coverage and a legacy-shape test proving that the field's
absence still behaves as before.

Tests justify themselves by running the code they test through its real interface. Source-text
assertions and tests that merely repeat implementation details do not provide behavioral coverage.
For example, SQL tests must execute the SQL against the database engine that interprets it. For
shell and deployment interfaces, exercise observable inputs and outputs, or test syntax when syntax
itself is the contract. Prefer fewer real contract tests over symbolic assertions about source text.

If a behavior must intentionally change, keep an explicit test for the prior default or compatibility
path and explain the changed expectation in the change. Tests at separate package boundaries—such as
the shared board validator and the AWS release validator—must agree on the accepted configuration
shape. Cosmetic fields may use safe fallback behavior for newer values; security- and routing-
relevant fields remain strictly validated.

### Browser test server

The root browser command starts one packaged dashboard container for the run. Browser specs and
the hosted-deployment HTTP specs share it. A separate fixture host serves immutable assets,
board configuration, and controlled upstream responses. Docker browsers resolve deployment
hostnames on the Compose network. Native Chromium maps the same names to the container's
ephemeral loopback port. Startup and single-deployment packaging checks retain their own
fixtures because they exercise different entry points and startup conditions.
