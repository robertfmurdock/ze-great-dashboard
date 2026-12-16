---

area: release-evidence
review: standard
---

# DASH-13 — Make packaged release smoke tests independent of shared process and file state

## Outcome

A maintainer reading a `published-packages` result can trust that it describes the packages, not
the order the scenarios ran in, the Node version or the operating system. Each packaged scenario
gets exactly the environment and input files it declares, so a failure in CI reproduces on any
machine with the same command, and a pass on a laptop means the same thing as a pass in CI.

## Trust boundary

The check stands in for consumers running the published CLIs and Lambda runtime from a clean
shell. Two kinds of shared state previously weakened that evidence:

- **Process environment.** `scripts/test-packaged-configuration.mjs` imported the packaged Lambda
  runtime into the test process, so it mutated `process.env` (`ASSET_PATH`, `BOARD`,
  `BOARD_CONFIG_URL`, `ENABLE_PRERELEASE_FEATURES`) and restored it afterward. Child CLI calls
  previously inherited whatever the test process environment held at that moment. The `0ab3625` build
  failed in CI (Node 26.13.1, Linux) but passed locally (Node 26.15, macOS). In CI the release
  `package` call reported `EnablePrereleaseFeatures: 'true'` after `testWidgetFrame` had set the
  switch, and the test had restored it with `process.env = previous`. The patch restores keys in
  place. That patch left the runtime scenarios sharing a process.
- **Files rewritten across scenarios.** `facts.yaml` and `validation-parameters.json` in one
  artifact root were overwritten by successive scenarios and deployments, so a scenario can read
  its predecessor's input. Re-importing the runtime with a `?preview` query worked around the
  module cache rather than starting a fresh runtime.

Either can make a check pass on stale input or fail for reasons unrelated to the package. That
misleads the maintainer deciding whether a release is safe.

## Feature flow

The [runner](../../../scripts/test-published-packages.mjs) stages one release →
packs it once → shares read-only inputs with the [named package scenarios](../../../scripts/published/).
Staged contents, consumer CLI behavior, the extracted client and registry decisions
have separate suites. Each CLI receives an explicit environment. The [configuration checks](../../../scripts/test-packaged-configuration.mjs#L431)
assemble one four-fact release and unpack it outside the checkout. Each scenario starts
a fresh [Lambda driver](../../../scripts/invoke-packaged-lambda.mjs) there with explicit
inputs. Requests in a single scenario use the same handler.

## Evidence

- Running with `ENABLE_PRERELEASE_FEATURES=true`, `BOARD`, `BOARD_CONFIG_URL`,
  `ASSET_PATH` and a disposable `PUBLISH_STAGING_DIR` originally passed but wrote
  both packages into the caller's directory. The new run left it empty. Restoring
  inherited environment in [the AWS CLI fixture](../../../scripts/published/aws-cli.test.mjs)
  made “assembles a versioned Lambda release” observe true instead of false.
- Changing only the extracted contributors label failed that example's
  [template comparison](../../../scripts/published/client.test.mjs#L56). Both examples
  now check the same URL, digest, board, schema and opt-in contracts.

- Exclusive writes against the prior runner failed on the second invalid-widget.yaml
  write. The [fixture writer](../../../scripts/test-packaged-configuration.mjs#L21)
  now refuses overwrites. Each deployment owns its parameters and each refusal its board.
- Temporarily inheriting the caller's true prerelease flag turned the disabled widget
  startup refusal into HTTP 200. The expected 503 caught it. With isolation restored,
  running preview last instead of first and reversing Lambda/ECS order passed even with
  conflicting caller settings for board, config URL, secret reference and prerelease.
- The packaged suite passed on macOS Node 26.15.0 and in a clean Linux Docker
  container with Node 26.13.1, the version from the original failure.

This cannot establish behavior under consumer-specific shells beyond the variables the packages
read. Keep that list in one place next to the harness.

## Delivery

`[none]` test-only changes, starting with the next release-evidence slice. No production or allowlist changes. If
running the runtime out of process needs a helper, keep it inside `scripts/`. Don't add a
dependency unless `node:child_process` and the existing fixtures fall short.

## Plan

Complete. The hosted Build confirmed the local results on the original Node version.

## Execution log

- 2026-12-16 — Opened after the `0ab3625` CI failure. Rob accepted the CI failure as the red run
  for the in-place env restore patch, which is the green check for that patch. This card removes
  the shared state that made the miss possible.

- 2026-12-16 — Split the release checks by consumer task. Approval to publish
  remains outside the suite. Registry scenarios use separate fake npm executables,
  including a fresh snapshot dry run. The release commands and CI gate are unchanged.

- 2026-12-16 — Isolated configuration inputs and runtime processes. Separated
  cold startup failures from retrying the same handler after a configuration correction.

## Closeout review

### Component map

The [runner](../../../scripts/test-published-packages.mjs#L41) passes the staged and packed
release to Vitest and owns cleanup. The configuration harness supplies the CLI inputs
and [starts each child](../../../scripts/test-packaged-configuration.mjs#L401) with a
private working directory. The child writes responses separately from diagnostic stdout.
Only the extracted runtime and static template are shared across Lambda scenarios.
No changes to publishing authority, deployment, proxy rules or viewer behavior.

### Test walkthrough

- [client ships dependency-free versioned assets without GitLab hostnames](../../../scripts/published/staging.test.mjs#L16)
  checks the staged files. The [contributors example](../../../scripts/published/client.test.mjs#L55)
  checks the extracted template against the versioned assets. Registry evidence includes
  [only dry-runs publication with the snapshot tag](../../../scripts/published/registry.test.mjs#L88)
  using a fake npm executable. It cannot establish public registry availability.
- [assembles a versioned Lambda release with the consumer secret reference and prerelease off](../../../scripts/published/aws-cli.test.mjs#L71)
  catches inherited opt-in. [testWidgetDeployment](../../../scripts/test-packaged-configuration.mjs#L129)
  checks explicit opt-in reaches each template and board. [testAssemblyRefusals](../../../scripts/test-packaged-configuration.mjs#L149)
  checks the rejected board's own path and absence of output.
- [testStartupRefusals](../../../scripts/test-packaged-configuration.mjs#L176) checks
  each failure against that process's redacted diagnostic. [testStartupRecovery](../../../scripts/test-packaged-configuration.mjs#L371)
  requires 503 then 200 with all four facts after the source corrects its response.
  [testPreviewFrame](../../../scripts/test-packaged-configuration.mjs#L355) admits v2 only,
  while [testStableFrame](../../../scripts/test-packaged-configuration.mjs#L345) rejects it
  and checks the entrypoint for accidental opt-in.

### Whole-change review

The original loop also exercised recovery implicitly. Isolating each invocation would
lose that evidence. A dedicated two-request scenario keeps the useful dependency explicit.
The existing script can drive these checks without another runner or dependency.

## Result

[Build and check](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/49860054142/job/153642113930)
passed published-packages in 23.1 seconds on hosted Linux with Node 26.13.1 at
`970b5d3`, matching the local verdict. The [Release job](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/49860054142/job/153643709294)
dry-ran both 0.37.1-SNAPSHOT packages as expected for a test-only change.
It published no packages and created no release tag.
