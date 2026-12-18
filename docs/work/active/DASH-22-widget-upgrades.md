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

Reproduce the transfer cost with a controlled origin and compare revalidation
with the [loader findings](DASH-21-widget-loader-experiment.md) when available.
Deliver the eager upgrade through the packaged request panel, including shared
package support if needed. Verify both switch settings and review the measured
upgrade with the owner before graduation.
