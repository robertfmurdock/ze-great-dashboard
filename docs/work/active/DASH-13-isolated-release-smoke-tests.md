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
shell. Two kinds of shared state have weakened that evidence:

- **Process environment.** `scripts/test-packaged-configuration.mjs` imports the packaged Lambda
  runtime into the test process, so it mutates `process.env` (`ASSET_PATH`, `BOARD`,
  `BOARD_CONFIG_URL`, `ENABLE_PRERELEASE_FEATURES`) and restores it afterward. Child CLI calls
  previously inherited whatever the test process environment held at that moment. The `0ab3625` build
  failed in CI (Node 26.13.1, Linux) but passed locally (Node 26.15, macOS). In CI the release
  `package` call reported `EnablePrereleaseFeatures: 'true'` after `testWidgetFrame` had set the
  switch, and the test had restored it with `process.env = previous`. The patch restores keys in
  place. Runtime scenarios still share one process.
- **Files rewritten across scenarios.** `facts.yaml` and `validation-parameters.json` in one
  artifact root are overwritten by successive scenarios and deployments, so a scenario can read
  its predecessor's input. Re-importing the runtime with a `?preview` query works around the
  module cache rather than starting a fresh runtime.

Either can make a check pass on stale input or fail for reasons unrelated to the package. That
misleads the maintainer deciding whether a release is safe.

## Feature flow

The [runner](../../../scripts/test-published-packages.mjs) stages one release →
packs it once → shares read-only inputs with the [named package scenarios](../../../scripts/published/).
Staged contents, consumer CLI behavior, the extracted client and registry decisions
have separate suites. Each CLI receives an explicit environment. Configuration
smoke tests still load the unpacked Lambda in-process outside the checkout.

## Evidence

- Running with `ENABLE_PRERELEASE_FEATURES=true`, `BOARD`, `BOARD_CONFIG_URL`,
  `ASSET_PATH` and a disposable `PUBLISH_STAGING_DIR` originally passed but wrote
  both packages into the caller's directory. The new run left it empty. Restoring
  inherited environment in [the AWS CLI fixture](../../../scripts/published/aws-cli.test.mjs)
  made “assembles a versioned Lambda release” observe true instead of false.
- Changing only the extracted contributors label failed that example's
  [template comparison](../../../scripts/published/client.test.mjs#L56). Both examples
  now check the same URL, digest, board, schema and opt-in contracts.

Remaining evidence:

- Reorder scenarios (for example, run the widget-frame scenario last and first). The verdict must
  not change.
- Each scenario's inputs live in their own temporary directory, written once during setup.
- CI on Node 26.13.1/Linux and a local run on a different Node minor version agree.

This cannot establish behavior under consumer-specific shells beyond the variables the packages
read. Keep that list in one place next to the harness.

## Delivery

`[none]` test-only changes, starting with the next release-evidence slice. No production or allowlist changes. If
running the runtime out of process needs a helper, keep it inside `scripts/`. Don't add a
dependency unless `node:child_process` and the existing fixtures fall short.

## Plan

1. Run the unpacked Lambda runtime scenarios (`testPackagedRuntime`, `testStartupRefusals`,
   `testWidgetFrame`) in a child process per environment instead of importing it into the test
   process. Remove the `?preview` re-import and the `process.env` mutation and restore.
2. Give each scenario and deployment its own input directory, and stop rewriting shared
   `facts.yaml` / `validation-parameters.json`. Confirm reordering scenarios doesn't change the verdict.

## Execution log

- 2026-12-16 — Opened after the `0ab3625` CI failure. Rob accepted the CI failure as the red run
  for the in-place env restore patch, which is the green check for that patch. This card removes
  the shared state that made the miss possible.

- 2026-12-16 — Split the release checks by consumer task. Approval to publish
  remains outside the suite. Registry scenarios use separate fake npm executables,
  including a fresh snapshot dry run. The release commands and CI gate are unchanged.
