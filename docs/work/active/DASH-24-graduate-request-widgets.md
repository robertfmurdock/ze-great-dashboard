---

area: remote-panels
review: design
---

# DASH-24 — Graduate request widgets to supported status

## Outcome

An operator can validate, package and run a `widget-request` panel with
`ENABLE_PRERELEASE_FEATURES` unset. Today the operator can
[opt in](../../board-configuration.md#enable-or-roll-back-widgets) on the same
artifacts, which enables every incubating feature and carries no compatibility
promise. Graduation makes request widgets available independently. It grants
no widget access by default.

Keep push widgets and contributor slots in incubation. Their
[reading grants](DASH-19-widget-reading-grants.md) are separate. Neither
consumer adoption nor graduation of other widgets is a prerequisite.

## Trust boundary

The administrator approves the viewer policy, exact package, endpoint,
resource and server credential. Every authorized viewer can submit an
arbitrary POST body and inspect the full JSON reply. The upstream service
controls what the credential permits. Reviewers must trust the author and
every code publisher with that data. Browser origin checks and executable
pins cannot keep private readings out of URLs sent to an approved publisher.

## Feature flow

The author publishes modules and a pinned statement. The operator reviews
destinations, sizes, caching and permissions, installs the manifest and
configures the [grant](../../board-configuration.md#approve-a-widget-request).
The browser verifies the statement and imports pinned code directly from
publishers. Only the server attaches the bearer to the granted API call.
The panel distinguishes exchange failure or staleness from the widget’s
interpretation. Removing the grant stops new authorized calls after restart.

## Plan

1. Obtain RoB’s explicit review of the supported contract, including
   [request permissions](../archived/DASH-18-widget-requests.md),
   [viewer approval](../archived/DASH-20-credential-access-policy.md),
   [module reuse](../archived/DASH-22-widget-upgrades.md) and
   [native imports](../archived/DASH-23-widget-lazy-loading.md). Review
   browser requirements, disclosures, failure states and release evidence.
   Prior incubation approvals cover the preview only.
2. Separate request availability from the shared widget gate. The
   [viewer check](../../../packages/shared/src/viewer-policy.ts) currently
   rejects approval outside preview. Require matching approval for supported
   request grants without changing existing source-only deployments.
   Preserve the preview checks for other credential uses.
3. Admit request panels to the supported editor schema, validator, packaging,
   startup and runtime. Update author and operator guides for installation,
   migration from preview, revocation and rollback. Follow the
   [graduation rules](../../contributing.md#feature-incubation).

## Evidence

- Run the packaged incident example against controlled origins with the switch
  omitted, false and true. Verify the same grant, API result, shared runtime,
  on-demand chart and Security details where available. Prove push panels
  and slots still fail closed outside preview and existing supported boards
  without widget grants still work.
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
removing the request gate. Keep the broader [1.0 commitments](../../1.0-commitment.md)
separate.
