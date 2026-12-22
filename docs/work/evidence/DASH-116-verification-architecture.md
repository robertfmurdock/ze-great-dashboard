# Which failures should stop a local commit?

At `664b374`, imagine changing a widget and the adapter that supplies its
reading. A working source example can still ship with an old pin, an
unusable CLI, or a server that sends the wrong reading. Start from the
first place each fault is observable. Keep a second observer when the
handoff itself can fail.

## From edit to evidence

| Failure                                                 | Fresh input and observer                                                                                                           | Independent check and lifetime                                                                                                                                 |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inconsistent source or broken types                     | Biome and TypeScript read the checkout                                                                                             | Rules and declared interfaces. Each command owns its process.                                                                                                  |
| Wrong adapter mapping, authorization or component state | Vitest uses controlled upstream responses, real Hono routes and isolated DOMs                                                      | Worked examples, denied calls with zero upstream reads, visible state. Cases restore clocks and fixtures.                                                      |
| Invalid example or missing generated entry              | [Package build](../../../scripts/build-packages.mjs) regenerates distributions for 9.8.7. The built validator reads the example.   | CLI exit and schema failures catch broken wiring. Vitest covers individual refusals. Build owns checkout outputs until the next build.                         |
| Bundler or deployment mismatch                          | Standalone Lambda build plus the AWS package's own bundle                                                                          | A build exit proves compilation. Packaged configuration separately exercises the extracted runtime outside the checkout. Keep both build modes.                |
| Broken packaged API or admission                        | [Endpoint runner](../../../scripts/container-endpoint.mjs) starts the image, fixture origins and optional real provider session    | Health, entrypoint, known normalized value, 401/403 and upstream count. Runner closes servers, Compose project and image.                                      |
| Wrong assets, browser policy, rendering or request      | [Browser runner](../../../scripts/test-browser.mjs) starts Compose and hosted deployments. Playwright opens fresh contexts.        | Expected hashed URLs, real conditional transfers, rendered values and disclosures. Workers own contexts. Runner owns services and teardown.                    |
| Missing files, pins or publication errors               | [Published checks](../../../scripts/test-published-packages.mjs) stage a dry run, pack, extract and run nested Vitest              | Compare manifest, board, source bytes and versioned URLs. Fake registry checks collisions and a separate snapshot. Disposable release and configuration trees. |
| Unusable installation                                   | [Installed checks](../../../scripts/test-widget-install.mjs) install real client and tools into an empty project and cache offline | Exact dependency version, accepted and refused CLI input, packaged starter and browser contracts. Wrapper disposes project after Playwright.                   |

## Which waits are necessary?

The clean-sheet proposal gave each immutable product one producer. Start
source checks and builds together, release each consumer as soon as its
inputs exist and keep writable state private. An independent review traced
that design back through the [actual graph](../../../scripts/check.mjs).

```
hook → check → lint | types | standalone Lambda | packaged HTTP
             → package build → Vitest | validator | published | browser
browser → authentication + Compose → installed project → installed Playwright
                                  ↘ hosted dashboard → main Playwright → OIDC pack on demand
pilot   → authentication + Compose + browser pack → same branches without repacking
```

The fork describes the full local gate on a multi-worker host. CI and
smaller hosts run the browser branches in sequence. [AWS template cases](../../../packages/aws/test/template.test.ts)
consume built files. Starting source cases earlier would require splitting
discovery or scheduling within the suite. At 11.2s against 54.7s of browser
work in the instrumented baseline, that split buys no demonstrated local win.

A gate-wide pack stage would make even the published fixture wait on another
owner and require passing temporary paths across siblings. Independent
subset packs would preserve lazy startup, but the [publisher](../../../scripts/publish-packages.mjs)
requires all three outputs and generates boards with version-specific URLs,
schema and pins. Adding a selective release mode solely for tests would
create a second path to verify. Try sharing within the browser runner first.

## What a green report can tell us

The [runner](../../../scripts/check-runner.mjs) blocks dependents on failure,
drains independent stages, prints failed logs and writes the ledger. Nested
command failures propagate by exit status. Browser reports distinguish
omitted, incomplete and failed work. Successful child logs disappear.
A passing authentication step can mean the provider was unavailable. Check
the live case's skip status separately. The endpoint skip message and nested
published case list are absent from the successful ledger. Strict provider
resolution still fails on missing credentials.

Interrupts block pending stages and signal direct children. The browser
wrapper aborts startup, drains overlapping installation and tears down its
fixtures. Direct-child signalling alone cannot establish that grandchildren
exited. Unique directories prevent reuse after a crash, though files may remain. Concurrent full
checks in one checkout still contend for build outputs and reports. Separate
worktrees are needed to isolate those writes.

## Ranked alternatives

1. **Packages** have identical inputs within a build and separate readers.
   Count real calls and measure whether sharing creates a wait. See
   [the alternating trial](../../logs/browser-test-audit.md#when-sharing-added-a-wait).
2. **Environment** lets Docker reuse common build layers. The
   [endpoint image](../../../scripts/container-endpoint-docker.mjs) bakes
   in a fixture origin and `container-endpoint` release. The
   [dashboard image](../../../scripts/browser-fixture.mjs) uses `unused`
   and the development default. Runtime board and asset overrides, project
   names, ephemeral ports and service lifetimes differ. A wrong runtime
   origin can break the entrypoint or the [hashed asset assertions](../../../e2e/hosted-deployments.spec.ts).
   The endpoint status check alone cannot detect a wrong baked release
   or a default masked by an override. Startup tests check release mapping.
   Sharing tags would couple cleanup, and a persistent service would need
   invalidation for server code, boards, dependencies and credentials.
   Keep per-run processes and separate admission checks. The endpoint
   needs an unlisted user, the browser only an allowed one.
3. **Publisher state** belongs to the [incident fixture](../../../scripts/incident-fixture.mjs).
   The [publisher](../../../scripts/widget-upgrades.mjs) reads a group mode
   on each request and appends status, byte counts and private
   header names to that group's log. Pages and modules reset separate
   groups. Two cases in the same group could erase a forbidden contact or
   substitute a response mid-navigation. Pure status selection can be tested
   directly. Only the real browser shows whether it sent a conditional
   request or contacted an origin at all. A private server per case needs
   new origin wiring, grants, TLS setup and cleanup. Path partitioning changes
   URLs and requires attribution even for unexpected requests. Neither
   removes a launch. Keep the groups given the [measured tail](../../logs/browser-test-audit.md#where-the-last-workers-finish).
