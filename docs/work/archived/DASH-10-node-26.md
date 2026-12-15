---

area: work-cards
review: standard
---

# DASH-10 — Install contributor tools together on Node 26

## Outcome

Contributors can query cards and check a contribution after one install. CI and the
dashboard container use Node 26. Library and AWS CLI users can stay on Node 22.

## Trust boundary

Evidence over assertion applies to runtime support. A green build on Node 26 cannot
prove a package runs on Node 22. Keep the consumer targets separate and exercise the
built CLIs on 22. A cached tool or global binary can conceal a missing dependency.

## Feature flow

Root npm ci installs work-cards and Digger. The cards script reads Markdown and the
pre-push hook checks the proposed tip with local Digger and jq. CI uses the same install.
Docker bundles the server on Alpine and runs it in Distroless. Consumer packages and
Lambda follow their own build targets.

## Evidence

Use a clean install with CI's npm pin. Query this card and push to temporary local remotes
with valid and incomplete metadata. Build the pinned image and check its runtime and
health. Compare the published package targets and exercise the Node 22 entry points.

## Delivery

`[patch]` for the distributed server image. No consumer minimum or proxy policy changes.

## Plan

Complete in one change. Revisit consumer minimums separately if package requirements change.

## Execution log

The question about a global CLI uncovered two optional installations. The private root
can adopt Node 26 independently of the published packages. See the
[tooling decision](../../logs/work-cards-log.md#2026-12-15--separating-development-and-consumer-runtimes).

## Result

A clean Node 26 install with npm 11.19.0 provided both tools. The built server image
reported v26.15.0. On v22.24.0 in a separate container, the core CLI validated
`boards/example.yaml` and the AWS CLI generated parameters for a fixture bucket.
This samples two local commands. Hosted CI, deployment and the full Node 22 suite
were outside this verification.

## Closeout review

### Component map

The [root manifest](../../../package.json) supplies both CLIs to contributors and
[CI](../../../.github/workflows/main.yml). The [hook check](../../../scripts/check-contribution.sh)
selects local Digger even when Git starts outside an npm script. The
[Dockerfile](../../../Dockerfile) copies the bundled server into the runtime.
[Library builds](../../../scripts/build-packages.mjs) retain their Node 22 targets.

### Test walkthrough

After a clean install, `npm run cards -- explain DASH-10 --section Outcome` returned
this card. The temporary Git repositories use the installed dependencies.
[accepts release intent and story on separate commits](../../../scripts/contribution.test.mjs#L68)
failed with the former hook and no Digger on PATH. It passed with the local path.
[rejects a story without release intent](../../../scripts/contribution.test.mjs#L44)
checks the missing semver diagnostic so a missing binary cannot count as rejection.
The [container health check](../../../scripts/container-endpoint-fixtures.mjs#L41)
requires HTTP 200 from the running server. Checking the version separately catches a
healthy image that still runs Node 24.

### Whole-change review

Removed the extra CI install and conditional test skip together. Retained the ignore
entries for older local installs. The Node 22 consumer examples still match their
package contract. Checking the version inside the compatibility container mattered
because an initial npm invocation picked up the host Node 26 binary.
