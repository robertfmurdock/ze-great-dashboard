---

area: test-architecture
review: standard
---

# DASH-104 — Measure immutable dependency reuse in the installed consumer

## Outcome

Decide whether repeated public module loads justify reusing bytes within
one installed worker. Stop with a measured finding if they cost little.

## Trust boundary

Keep a real cold delivery and all provenance and changed-dependency checks.
Never share pages, cookies, hosts, keys, issuers, grants or mutable responses.
Keep the consumer independent of repository imports and the public starter unchanged.

## Feature flow

The [launcher](../../../scripts/test-widget-install.mjs) copies the
[existing helper](../../../e2e/dashboard-modules.ts) next to the test.
Only the [contract page fixture](../../../scripts/widget-install/contracts.spec.mjs)
opts in. The installed packages and starter remain independent.

## Evidence

Count eligible repeated requests and time on the critical path. For a pilot,
check a cold miss and warm hit, prove an ineligible response stays out and
verify changed dependencies still fail visibly. Compare alternating local
runs with identical scenarios and one worker, including process overhead.

## Delivery

`[none]` Test infrastructure only. Run `npm run check` and compare local installed and full gate elapsed time.

## Plan

Keep the lazy page fixture. The pilot saved over three seconds per installed child.

## Execution log

Opened from the [local installed test plan](../../logs/browser-test-audit.md#local-installed-test-plan).

## Closeout review

### Evidence walkthrough

A temporary probe rejected reused contexts and hits on ineligible responses.
Sixteen distinct contexts ran with one cold page and 600 hits. The changed
static dependency case still showed Widget module unavailable with zero API
calls. [Header cases](../../../scripts/dashboard-modules.test.mjs) still
exclude private, varying and cookie-setting responses.

### Whole-change review

The first cold load populates a worker-local map. No production changes,
additional suite or second cache policy. Alternating comparisons kept the
same 24 identities and showed a repeatable benefit even including preparation.

## Result

See the [installed run findings](../../logs/browser-test-audit.md#inside-the-installed-run) for measurements and limits.
