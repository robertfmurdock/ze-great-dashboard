---

area: remote-panels
review: design
---

# DASH-24 — Graduate request widgets to supported status

## Outcome

An operator can validate, package and run a `widget-request` panel with
`ENABLE_PRERELEASE_FEATURES` unset. Access still requires an explicit grant.
An author can get a useful result from the published guide. An operator
can explain and withdraw that access. A viewer can tell whether the
widget, its service or the system being reported needs attention.

## Trust boundary

The administrator approves execution and each data permission. For proxied
calls, review the viewer policy, exact package, endpoint, resource and whether
the server supplies a credential. Every authorized viewer can submit an
arbitrary POST body and inspect the full JSON reply. The upstream service
controls what the credential permits. Reviewers must trust the author and
every code publisher with that data. Browser origin checks and executable
pins cannot keep private readings out of URLs sent to an approved publisher.

## Feature flow

The author publishes a pinned statement and either a module or a page.
For a page the operator must trust everyone deploying to the dedicated origin
with the full reply. The HTML check cannot attest a subsequent navigation. The operator reviews
destinations, sizes, caching and permissions, installs the manifest and
configures the [grant](../../board-configuration.md#approve-a-widget-request).
The browser verifies the statement and loads the selected page or pinned
modules directly from publishers. Only the server attaches a required bearer.
The panel distinguishes exchange failure or staleness from the widget’s
interpretation. Removing the grant stops new authorized calls after restart.

## Plan

1. Record which execution modes and data permissions are proposed for
   support. Review [page trust](../archived/DASH-33-federated-request-panel.md)
   alongside module enforcement. Keep [display-only pages](../archived/DASH-38-display-only-pages.md)
   separate from request permissions. Review [anonymous requests](../archived/DASH-39-public-widget-requests.md)
   independently of bearer access. Approval
   of one combination must never enable another implicitly. Review how
   [an approved page loads without a bearer](../archived/DASH-48-request-page-without-bearer.md)
   and how operators withdraw publisher access.
2. Obtain RoB’s explicit review of the supported contract, including
   [request permissions](../archived/DASH-18-widget-requests.md),
   [viewer approval](../archived/DASH-20-credential-access-policy.md),
   [module reuse](../archived/DASH-22-widget-upgrades.md) and
   [native imports](../archived/DASH-23-widget-lazy-loading.md). Review
   browser requirements, disclosures, failure states and release evidence.
   Prior incubation approvals cover the preview only.
3. Require matching [viewer approval](../../../packages/shared/src/viewer-policy.ts)
   for request grants in supported mode. Preserve existing access controls.
4. Admit only the reviewed combinations to the supported editor schema, validator, packaging,
   startup and runtime. Update author and operator guides for installation,
   migration from preview, revocation and rollback.
   For each graduating mode covered by the [protected release job](../../../examples/widgets/production-release.mjs),
   including separately approved bearer pages, update the example
   to validate against the target board contract. Prove deployment and
   rollback with preview off under the [approved release policy](../archived/DASH-50-widget-release-policy.md#result).
   Follow the [graduation rules](../../contributing.md#feature-incubation).

## Evidence

Bring RoB one row per proposed combination of execution mode and permission.
Show who can read the reply, what Dashboard verifies, how to revoke access
and which packaged scenarios passed. Record the decision for each before
changing the gate. Reuse [DASH-31](DASH-31-vite-widget-plugin.md) builds
when available, or use the existing hand-authored packages. Neither Vite
nor [deployment tooling](DASH-135-widget-release-integration.md) is a
prerequisite for support.

### First installation through removal

Use the same packaged incident example for each proposed mode. Record
the steps and any point where the reader had to consult Dashboard source,
guess a permission or copy a value by hand. Fix gaps in the guide or
workflow and repeat the affected step before recommending support.

- **Author.** Starting with the published instructions and sample reply,
  change a label, build or edit the package and display the result. List
  the tools, inputs and code the author had to supply. Keep this path
  usable without a deployment job or production credentials.
- **Operator.** From the package, grant and disclosures, identify who
  can see the reply, which publishers can receive it, where credentials
  go and how to revoke access. Compare that account with observed requests.
- **Viewer.** Show a failed widget load, an unavailable API and a successful
  reply reporting an active incident. At wall and narrow sizes and with a
  screen reader, distinguish the three without relying on color. The host
  reports exchange health and age. The widget interprets the incident.
- **Removal.** Withdraw the grant with the panel present and prove the
  denial below. Then remove the panel and its dedicated configuration,
  restart and reload. Verify the neighboring panel still works and the
  removed integration makes no further requests from the reloaded board.

### Packaged checks

- Run the packaged incident example against controlled origins with the switch
  omitted, false and true. Verify the same grant, API result, shared runtime,
  on-demand chart and Security details where available. Verify that existing
  supported boards without widget grants still work.
- For each proposed page contract, verify the exact origin, release,
  frame sender, navigation and withdrawal using the packaged browser.
  For each permission prove both what reaches the publisher and what
  stays private. Test unsupported combinations at validation and execution.
- Start from a working installation. Change the viewer policy without approval
  and verify startup refusal. Replace the package under the old grant, then
  test revocation and direct POST denial with zero upstream calls. Check that
  the bearer reaches only the approved endpoint.
- Reuse the packaged browser scenarios for changed bytes, redirects, warm
  caches and withdrawal. Check visible module, chart and API failures and
  stale evidence. A failed load must never imply an empty incident history.

## Delivery

Target `[minor]` for newly supported behavior. Require human review for any
allowlist changes. Record the owner decision and supported scope before
removing the request gate.
