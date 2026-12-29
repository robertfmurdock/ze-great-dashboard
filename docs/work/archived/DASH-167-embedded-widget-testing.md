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

The [tools package](../../../scripts/package-layout.mjs) supplies a
[starter](../../../examples/widget-test/build.spec.mjs) and three modules.
The author chooses one reading or a service reply, size and expected output.
[showBuildWidget](../../../examples/widget-test/dashboard.mjs) returns the
native panel and frame locators plus an update function. Standalone callers
keep the frame returned by showWidget.

[Shared helpers](../../../examples/widget-test/fixture.mjs) pin module bytes
and serve them through Playwright. The [build fixture](../../../examples/widget-test/build.mjs)
supplies an exact host grant and workflow replies to the [installed server](../../../packages/server/widget-test-host.mjs).
The normal adapter and client turn those replies into a selected reading
or a native fallback. An independent request receives only its own reply
through the proxy. After checking the visible output, the author advances
the build through a real poll using the page clock.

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

## Closeout review

### Test walkthrough

The [clean install](../../../scripts/test-widget-install.mjs#L72) copies
both starters from the tarball. The original queue showed “42 open” but
couldn't satisfy the native failed-check assertion. In the [build starter](../../../examples/widget-test/build.spec.mjs#L7)
the same service survives a build outage. Moving its output down one
viewport kept the text and failed the bounds assertion at ratio zero.
Freezing observations broke the [finished count and crew](../../../examples/widget-test/build.spec.mjs#L21)
assertions for three checks and Pat, and suppressed the [missing check](../../../scripts/widget-install/contracts.spec.mjs#L34)
notice. The real fallback also leaves the failed check openable by keyboard.

The [crowded build](../../../scripts/widget-install/contracts.spec.mjs#L53)
shrinks after a successful POST and expands to an outage. The test checks
both exact bodies and opens the warning by keyboard. The [import probe](../../../scripts/widget-install/contracts.spec.mjs#L91)
round-trips null and the selected resource. Bypassing the mode check let
a mixed request through. The [same route](../../../scripts/widget-install/contracts.spec.mjs#L167)
serves one reply for the approved panel and makes zero calls for a different
one. Restoring the approved ID eliminated the expected refusal. Both
[callback failures](../../../scripts/widget-install/contracts.spec.mjs#L220)
preserve the thrown error and leave the listener unreachable.

### Whole-change review

Review separated shared request preparation from standalone board creation
and made successive short commit IDs distinguishable. The companion
fixture keeps fallback inspectable without changing existing callers.
[Wall and laptop inspection](../../logs/remote-panels.md#2026-12-28--running-an-embedded-widget-from-the-tools-install)
found no overlap. The queue gave way to native details at laptop size.
No production permissions or rendering rules changed.

## Result

Delivered [local embedded widget tests](../../../packages/tools/README.md#test-a-widget-inside-a-build).
All 33 installed Chromium cases passed in 13.9 seconds after restoring the
controls. The fixture owns one page clock per preview and models a synthetic
GitHub workflow. Headless checks cover the tests used in UI mode. Public
publication, service credentials and deployed hosting remain outside this evidence.
