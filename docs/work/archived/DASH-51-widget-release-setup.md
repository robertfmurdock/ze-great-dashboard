---

area: remote-panels
review: design
---

# DASH-51 — How much work does automatic widget approval save an administrator?

## Outcome

Decide whether to keep the [DASH-50](../archived/DASH-50-widget-release-policy.md)
example as written, improve its instructions or supply a reusable tool.
What must an administrator build and maintain before routine releases save
work over [manual approval](../../board-configuration.md#approve-a-widget-request)?

Deliver each recommended improvement as a [playable work card](../README.md#keep-cards-independently-deliverable)
linked to the comparison.

## Trust boundary

[Ownership over extraction](../../implementation-status.md#product-principles)
means the administrator can keep manual pins or return to them. Exclude
shortcuts that let a deployer choose code, alter policy or write grants.
Only the administrator can trust a publisher with future responses.

## Feature flow

Start with a working manually approved request module. Follow the
[operator guide](../../widget-production-releases.md) from a clean checkout.
The administrator sets up the protected job once. A publisher releases a
fix and the ordinary deployer triggers it. The administrator then rolls
back, withdraws trust and returns to manual approval.

## Evidence

- Run the same two local releases manually and with the job. Record initial
  setup separately from each routine deploy and recovery. List the actions
  by role, files edited, permissions needed and custom code still required.
- Identify what the [fixture](../../../scripts/production-fixture.mjs)
  supplies for free. Can an operator connect a production record, read
  artifacts and launch the board and grant together using the guide alone?
  Record the first missing step and any Dashboard-specific knowledge needed.
- Verify the fix on reload, rejection of a deployer-selected version and
  rollback without resolving latest. Distinguish stopping future updates
  from removing live access. Label assumptions about CI and live cutover.
  A local walkthrough cannot establish production permissions or adoption.

## Delivery

`[none]` for the assessment. No consumer integration, live deployment,
approval change or graduation decision.

## Plan

Assessment complete. Keep the preview job as an example. Make its integration
steps runnable in [DASH-52](DASH-52-widget-job-walkthrough.md) and
resolve conflicting withdrawal instructions in [DASH-53](../active/DASH-53-widget-release-caching.md).

## Execution log

### 2026-12-22 — One public checkout panel with a synthetic feed bearer

Started from a clean working tree with dependencies installed. Ran the two
[guide commands](../../widget-production-releases.md#try-the-workflow-locally).
For the manual browser run I temporarily replaced only the record construction
in productionDeployments (later [rewritten for DASH-52](../../../scripts/production-walkthrough.mjs#L7)).
For each version I called publish, read incidents/N/manifest.json from files,
hashed the exact text (SHA-256, base64 with sha256- prefix), and assembled
the requests board and a single feed grant independently following the
[manual steps](../../board-configuration.md#approve-a-widget-request).
Used the same publisher, host setup and two reload cases for both runs.
Disabled unrelated Auth0 retrieval for focused runs. Restored all scripts.

| Stage               | Manual pins                                                                                                                                        | Protected job                                                                                                                                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Working v1          | Board editor embeds manifest text and pin. Admin reviews entry, helper, statement and full reply access, writes matching grant and saves the pair. | Admin approves future promotions, pins the statement, fixes source, scope, viewers and credential name in protected policy. Trigger v1 to seed release-1.json and active.json. Existing manual deployment alone gives no rollback archive. |
| Publisher ships v2  | Publish entry, helper, statement and manifest at new URLs.                                                                                         | Same files plus authenticated promotion of version and manifest digest. Anyone who controls promotion can now select code receiving the reply.                                                                                             |
| Routine v2 deploy   | Editor replaces manifest and pin. Admin reviews package and replaces grant pin. Deploy both together.                                              | Deployer triggers with no inputs. Job verifies files, creates release-2.json and replaces active.json. No admin edit or package review for unchanged policy.                                                                               |
| Recover v1          | Admin rechecks and restores saved board and grant together.                                                                                        | Admin runs rollback(1) with retained files and current policy. Redeploy the resulting pair. The next ordinary trigger can select v2 again unless blocked.                                                                                  |
| Withdraw and resume | Admin removes grant, replaces instances, then independently approves a new exact pair to resume.                                                   | Disable opt-in and restrict triggers first. Perform the same grant removal and replacement. Return to manual inputs without invoking the job.                                                                                              |

Both paths require an operator-controlled launch with preview enabled,
viewer approval, board URL and separately supplied bearer. Both require
checking the candidate and switching traffic. The job adds private durable
storage with hard links and rename, serialized policy and deployment writes,
read access to promotions and files, and a protected launch identity.
Only the trigger can be delegated to the ordinary deployer.

### Where the guide stops

The first missing executable step after building is creating a job with a
real administrator reader. The example exports a factory. The fixture supplies
a mutable policy object including a precomputed statement pin. Even after
copying that object, production(source) just returns the last publication
and artifact(url) reads a Map of strings. Neither authenticates a promotion
nor implements HTTP status, redirect, credential or byte handling. The job
accepts only flat release filenames with js, mjs or txt extensions and builds
a new single-panel board. It cannot update one panel in an existing layout.

The [browser harness](../../../scripts/browser-fixture.mjs#L84) also supplies
the missing launch adapter. It serves generated boards as YAML, selects
BOARD=requests, passes grants as serialized JSON and applies viewer settings
to separate hosts. The [incident fixture](../../../scripts/incident-fixture.mjs)
provides HTTPS, the synthetic bearer and API error. An operator must write or
supply all three readers and connect one snapshot to their launcher. There
is no guide-only command from a production record to a running candidate.

## Closeout review

### Evidence walkthrough

- Both [reload rows](../../../e2e/widget-upgrades.spec.ts#L1000) passed on
  each path. The same API error went from “No incidents” to “Incident feed
  incomplete” and back. Rollback demonstrated restoration of a known defect.
  API rerouting on reload simulates cutover between prepared hosts.
- All 22 [job tests](../../../scripts/production-release.test.mjs#L46) passed.
  Supplying v1 to the trigger after v2 promotion selected v2 and retired the
  old pin. The argument was ignored, with no rejection error. [Rollback](../../../scripts/production-release.test.mjs#L232)
  restored the original record with just two total production lookups.
- In a separate local comparison at api.example.org/graphql, both manual
  boards and parsed grants matched job output for each version. After rollback,
  disabling trust rejected the next trigger. The [server authorizer](../../../packages/server/src/allowlist.ts#L282)
  still accepted v1 with its existing grant, denied it with an empty grant
  list and accepted independently pinned manual v2. This exercised fresh
  authorizers, leaving live instance replacement untested.

### Whole-change review

The fixture's [year-long freshness](../../../scripts/incident-fixture.mjs#L111)
includes policy and code. That follows the job guide but conflicts with the
[author instructions](../../widget-author.md#publish-and-pin). The manual
run held headers constant to isolate approval. Neither reload proves that
removing a published file stops a warm browser from using it.

## Result

For the one upgrade after setup, automation saved one administrator package
review and grant edit plus the editor's manifest and pin update. It moved
trust to the promotion channel. It saved no launch or recovery step. Keep
manual approval where that delegation is unacceptable or releases are rare.
For frequent releases with protected promotion and launch already available,
the repeated handoff disappears. No measured time threshold, production
permissions or adoption follows from this run.

Improve the example first. Dashboard can demonstrate its record formats,
download checks and startup wiring. A general CLI would still leave identity,
promotion provenance, retention and fleet switching to the operator. This
single fixture gives no evidence for a common provider interface beyond the
existing callbacks.
