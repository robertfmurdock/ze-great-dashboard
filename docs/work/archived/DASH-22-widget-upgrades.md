---

area: remote-panels
review: allowlist
---

# DASH-22 — Reuse unchanged widget dependencies across upgrades

## Outcome

An author can ship a label change without republishing the runtime. Returning
viewers see the new label without downloading the runtime body again, even when
the widget loads every module immediately.

## Trust boundary

**Ownership over extraction.** A valid digest proves identity but cannot establish
that a publisher still serves a file. [DASH-9](../archived/DASH-9-widget-policy.md)
allows withdrawal at mount. The manifest is copied into the board, so checking
its pin cannot detect publisher withdrawal. Preserve fresh policy checks and
test conditional revalidation of code with a controlled origin. Obtain owner
agreement before allowing cached code to outlive withdrawal. Keep grants
independent of browser cache state.

## Feature flow

An author builds two eager releases → the operator approves each package once →
the host loads the new entry and reuses verified dependencies → the frame
renders the changed summary. Follow [package acceptance](../../remote-panels-initiative.md#package-acceptance).

## Evidence

Build A and B from the same production fixture with only the summary label
changed. Compare URLs and digests and publish B without uploading unchanged
files. Use a cold browser for A, then a new document in that same cache for B.
Confirm the new label and working shared runtime. Report actual transferred
bytes per artifact and total for both loads, separating validation traffic
from response bodies. Compare with cold B. Forcing today's `no-store` on the
runtime must expose a second body transfer. No lazy import participates.

With a warm cache, withdraw the policy and code separately and verify the
agreed mount behavior. Exercise a changed dependency under a new approval
to catch stale reuse. Record origin headers and cache conditions so these
measurements make no promise about evicted entries or unrelated CDNs.

## Delivery

`[minor]` in incubation. Include author build instructions, cache headers,
operator review and withdrawal guidance. Require human review of allowlist changes.

## Plan

RoB [accepted the eager upgrade preview](../../logs/remote-panels.md#2026-12-18--eager-upgrade-acceptance)
on 2026-12-18. Keep named imports in incubation. Follow
[DASH-21](DASH-21-widget-loader-experiment.md#follow-up-investigation-2026-12-18)
for [DASH-23](../archived/DASH-23-widget-lazy-loading.md). No grant or proxy
allowlist change.

## Result

The [author build](../../../examples/widgets/build-incidents.mjs) changes only
the entry URL, its digest and the manifest for a label edit. Warm B reused
1,988 bytes of dependency bodies while validating both files. Chromium on a
controlled origin is the evidence boundary. No public CDN trial or graduation.

## Closeout review

### Component map

The [shared parser](../../../packages/shared/src/widget-manifest.ts) checks the
optional list of up to 15 distinct imports. Startup checks the exact manifest
pin before serving the board. The existing authorizer independently requires a
matching grant. After fresh policy verification the [session](../../../packages/client/src/widget-session.ts)
fetches the package with a 1 MiB decoded limit per file and the existing
mount deadline. The [frame](../../../packages/server/src/widget-bootstrap.ts)
verifies all bytes before import. Its failure replaces the frame with an alert.
Security details lists the URLs and access of the whole package.

### Test walkthrough

[Upgrade to Second v1, cold second release and upgrade to Second v2](../../../e2e/widget-upgrades.spec.ts#L29)
separate label edits from cold loads and changed runtimes. Warm cache refusals
cover policy and runtime withdrawal, tampering and a new pin on a 304.
The cold second release checks for cookies, authorization and referrer headers
at the publisher with a publisher cookie installed. The warm runtime redirect
checks both the visible failure and zero contact with an unlisted path.
Following the redirect still produced the expected alert because the target
returned 404. Only the origin log caught the extra request.
[Private request session](../../../e2e/widget-requests.spec.ts) covers undeclared
imports and nonce reuse without destination contact. [Request admission and grants](../../../packages/server/test/widget-request.test.ts)
cover both switch positions, duplicate identities, startup refusal with a stale
pin and zero upstream calls after repinning under an old grant.
Admission accepts 15 dependencies and refuses 16. The packaged gzip cases
render a 1 MiB decoded dependency and show download failure one byte over.
Raising either limit by one made the corresponding refusal fail.
[Request disclosure](../../../packages/client/test/SecurityDetails.test.tsx)
checks a separate dependency host alongside the grant decision.

### Whole-change review

Native imports preserve the reviewed bytes. The existing manifest pin covers
the mapping, so no per-file authority or persistent cache is needed. Kept the
single-file download path and push widgets unchanged. The first build exposed
a development serialization issue and the TLS fixture initially masked cache
behavior. Both are addressed in the [decision log](../../logs/remote-panels.md#2026-12-18--eager-upgrades).

### Refactor review

[Follow-up probes](../../logs/remote-panels.md#2026-12-18--frame-and-cache-review)
kept the manifest and frame message fields stable. One package download
chooses cache behavior for all files and one shared type describes the
bytes sent to the frame. The response blocks non-blob script URLs from
navigation. The final inline restriction still belongs before import.
The two new frame scenarios isolate those boundaries. The general browser
runner no longer needs the upgrade suite's certificate exception.
