---

area: remote-panels
review: design
---

# DASH-167 — Test an embedded widget locally as easily as a whole panel

## Outcome

From an npm install in their own project, an author can point a Playwright
test at their built module, supply sample data and see it inside a real
build panel. They can step through changes in Chromium and run the same
test headlessly in CI. Match the [queue starter](../../../examples/widget-test/queue.spec.mjs)
from [DASH-30](../archived/DASH-30-widget-test-harness.md) without requiring
a Dashboard checkout, cloud credentials, certificates or a running service.

## Trust boundary

**Evidence over assertion.** A direct call to render can pass while the
real host rejects a grant or clips the output. Use synthetic data on
loopback. Keep the packaged client, sandbox, policy and integrity checks,
server authorization and [per-panel grants](../../board-configuration.md#approve-an-embedded-widget).
The author supplies code, inputs and expectations. The fixture owns
temporary files, disposable permissions, isolation and cleanup.

## Feature flow

The installed [showWidget fixture](../../../examples/widget-test/dashboard.mjs)
returns a frame for a standalone request. Extend that workflow so tests
can inspect the native build, widget and fallback even when no frame
exists. Compare extending the fixture with a companion fixture before
settling the public API. Reuse the packaged host and file serving.

- Supply contributor names or check progress through controlled build
  observations. Let a test advance the build without reloading the page.
- For independent requests, keep the existing imports, resource and
  reply callback. Let the build and service change independently.
- Expose realistic panel sizing and Playwright viewport controls. Show
  how to substitute an author's module in a copyable Testmints example.

## Evidence

1. Run the documented starter from the packed tools in a clean project.
   Verify the matching assets load and the existing whole-panel starter
   still passes. Exercise teardown after a thrown callback and confirm
   the original error reaches Playwright.
2. Use [names and counts](../../../e2e/build-readings.spec.ts) as worked
   examples. Change the crew and advance two of three finished checks to
   three. Assert visible output and native detail. Withhold complete
   evidence and check fallback. A frozen initial rendering must fail.
3. Use [independent incidents](../../../e2e/build-requests.spec.ts) to
   verify the exact request body, a successful reply and an outage.
   Confirm the module receives no build data. Change only the approved
   panel ID and require no unauthorized delivery or upstream call.
4. Inspect a roomy wall and a crowded laptop. Resize until the frame
   disappears and restore it. Verify full output bounds, the failed
   check, keyboard access and the independent request warning. Inspect
   overlap as well as text. A deliberately clipped result must fail.

Local replies cannot prove production hosting, login or upstream policy.

## Delivery

Expected `[minor]` for additive developer tooling. Keep existing callers
working. Ship the starter, [tools instructions](../../../packages/tools/README.md),
[author guide](../../widget-author.md) and [installed checks](../../../scripts/widget-install/contracts.spec.mjs)
with the fixture. No new production permission.

## Plan

1. Reproduce the gap from the published queue workflow. Compare the
   smallest calls for a changing reading and a service-backed widget.
2. Deliver the reading workflow and its installed example. Reuse it for
   the independent request example and verify both alongside the original.
