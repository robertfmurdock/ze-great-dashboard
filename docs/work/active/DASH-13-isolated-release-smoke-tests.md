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
shell. Two kinds of shared state currently weaken that evidence:

- **Process environment.** `scripts/test-packaged-configuration.mjs` imports the packaged Lambda
  runtime into the test process, so it mutates `process.env` (`ASSET_PATH`, `BOARD`,
  `BOARD_CONFIG_URL`, `ENABLE_PRERELEASE_FEATURES`) and restores it afterward. Child CLI calls
  that omit `env` inherit whatever the test process environment holds at that moment. The `0ab3625` build
  failed in CI (Node 26.13.1, Linux) but passed locally (Node 26.15, macOS). In CI the release
  `package` call reported `EnablePrereleaseFeatures: 'true'` after `testWidgetFrame` had set the
  switch, and the test had restored it with `process.env = previous`. The patch restores keys in
  place, but any future mutation that is skipped or reordered could leak again.
- **Files rewritten across scenarios.** `facts.yaml` and `validation-parameters.json` in one
  artifact root are overwritten by successive scenarios and deployments, so a scenario can read
  its predecessor's input. Re-importing the runtime with a `?preview` query works around the
  module cache rather than starting a fresh runtime.

Either can make a check pass on stale input or fail for reasons unrelated to the package. That
misleads the maintainer deciding whether a release is safe.

## Feature flow

Test script → arranges one scenario's inputs → runs a packaged CLI or the unpacked Lambda runtime
as a **child process with an explicit, complete `env`** → observes stdout, files or HTTP-shaped
handler responses → asserts. The test process's own environment and module cache never take part
in the scenario. Today, CLI calls partly follow this, but the Lambda runtime scenarios run
in-process and several CLI calls inherit the environment of the test process.

## Evidence

- Negative control: run `npm run test:published` with `ENABLE_PRERELEASE_FEATURES=true` and other
  runtime variables (`BOARD`, `BOARD_CONFIG_URL`, `ASSET_PATH`) exported in the shell. The result
  must match a clean shell. On the current code, removing the in-place restore must make the release
  `package` assertion fail locally, not just in CI.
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

1. Pass an explicit `env` (a minimal base plus the scenario's variables) to every packaged CLI
   invocation in `test-published-packages.mjs` and `test-packaged-configuration.mjs`. Prove the
   shell-variable negative control fails before and passes after.
2. Run the unpacked Lambda runtime scenarios (`testPackagedRuntime`, `testStartupRefusals`,
   `testWidgetFrame`) in a child process per environment instead of importing it into the test
   process. Remove the `?preview` re-import and the `process.env` mutation and restore.
3. Give each scenario and deployment its own input directory, and stop rewriting shared
   `facts.yaml` / `validation-parameters.json`. Confirm reordering scenarios doesn't change the verdict.

## Execution log

- 2026-12-16 — Opened after the `0ab3625` CI failure. Rob accepted the CI failure as the red run
  for the in-place env restore patch, which is the green check for that patch. This card removes
  the shared state that made the miss possible.
