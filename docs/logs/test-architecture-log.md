# Test architecture baseline

On 2026-11-13, we used Coupling's testing guide as the structure for a current-state map
ahead of a later comparison. The dashboard document distinguishes in-process, browser,
packaged HTTP, and release-candidate evidence because each crosses a different boundary.
The executable commands also surfaced two distinctions worth preserving in the map. The
commit hook runs `verify`, which adds builds after `check`, and the standalone unit command
and the CI gate enumerate different Node script tests. This pass records the wiring as it
exists and leaves changes to the later comparison.

The follow-up made `check` the shared hook and CI gate. The package build already produces the
production client and the AWS package's Lambda. The standalone server Lambda command still
deserves a stage because it produces a minified entry point and stages the board separately.
The Node suite now uses the union of the previous entry points so consolidation preserves coverage.

The startup review kept Chromium evidence for CDN module loading, hosted HTTP evidence for
hostname routing and version-specific entrypoints, and container evidence for the packaged
server's upstream request-to-signal path. The hosted browser test still proves the value reaches
the page. Its HTTP status assertion duplicated the hosted HTTP check.

Playwright requires file scope for its trace setting, so the reload scenario moved into its own
spec. A temporarily blocked production JavaScript request prevented the public board from
rendering, and the retained trace named the failed asset. The credential-backed browser cases
run outside that trace scope.

The auth review kept missing-bearer rejection at one representative protected hosted board.
Separate valid reads still prove the shared policy reaches both boards, and the public-host request
still checks that a forwarded host cannot expose the private board. The fixture and real-provider
checks exercise different token and session boundaries.

The packaging review kept staging, installation, and deployment evidence. They exercise
different inputs and failure modes. Within staging, an exact list already proves its count or
excludes unlisted dependencies. The release assembly scenario now relies on its generated files
for evidence, since checking the pre-call parameters array afterward only checked test-owned data.

The Testmints review found two inputs that needed stronger links to their observable outputs.
The forwarded-host request now uses an eligible token, so a 404 isolates the host boundary.
The staged CLI scenario compares its supplied secret reference with the named output parameter.
The reload scenario starts with a rendered board and advances the browser clock after advertising
a new identity. It observes main-frame navigation and the recovered board. With the clock installed,
navigation timing entries were unavailable in Chromium, so the scenario waits for Playwright's
navigation event. The negative controls selected the authenticated host, supplied a different
secret reference, and left the client identity unchanged. Each failed at the expected boundary.

The first CI run after unifying the Node suite hit the dev-watcher test's five-second kill
timer. The check graph had started that suite alongside the build that recreates its package
inputs. The local test also passed with shared dist moved aside, so missing shared output alone
did not reproduce the CI failure. The gate now orders the suite after the build, matching the
focused command, and the test allows for slower startup while still waiting on actual process
exit. On timeout it kills the process group and includes the captured output and exit signal.

## 2026-12-15 — First-attempt browser diagnostics

In [run 49628678314](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/49628678314)
Testmints identified a navigation waiting for load. The Playwright error context only
reported a timeout. Repeating the animation file could not recover the missing network
history. Retain traces and failure images for public browser specs by explicit file
opt-in. A new file starts without capture because authentication flows can expose tokens.

Three deliberate script faults produced identical screenshots. Network and page-error
events in the built-in traces separated an unfinished request, an abort and a successful
response that threw. That evidence removed the need for a custom request recorder.
Recording still costs time on successful runs. One local two-worker Docker comparison
took 27.2 seconds before and 27.4 seconds after, too little evidence to predict CI cost.

## 2026-12-22 — Test cost audit

The browser stage set the pace in six successful main checks. Between the first and last
samples, the gate grew by 81.2 seconds. Main Playwright elapsed time explains 35.5 seconds
of that difference. The rest of the browser stage grew by 46.5 seconds. That remainder
includes installed-package tests, setup and teardown. The reports cannot divide it further.

| Main run                                                                                | Vitest cases | Main browser cases | Main Playwright | Browser stage | Full check |
| --------------------------------------------------------------------------------------- | -----------: | -----------------: | --------------: | ------------: | ---------: |
| [Dec 16](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/49931236662) |         1008 |                112 |           39.3s |         79.8s |      84.4s |
| [Dec 20](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/50676583448) |         1190 |                208 |           64.9s |        137.2s |     140.7s |
| [Dec 21](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/50883161962) |         1233 |                221 |           70.5s |        156.8s |     160.4s |
| [Dec 21](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/50944655828) |         1252 |                226 |           72.3s |        161.2s |     164.9s |
| [Dec 22](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51083233749) |         1274 |                235 |           93.3s |        186.7s |     191.4s |
| [Dec 22](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51095287080) |         1274 |                241 |           74.8s |        161.8s |     165.6s |

At `cd41215`, two local reports for 1,274 Vitest and 245 main browser cases showed
175.7s and 85.8s overall. The latter spent 83.7s in the browser stage, 41.0s in main
Playwright and 7.8s in Vitest. A separate unfiltered `npm run test:browser:no-build`
ran three starter cases in 3.2s and 25 installed contracts in 25.6s before the main
245 in 39.9s. Focused runs omit those first two suites. These observations establish
growth and variability. They cannot assign a cost to a specific commit or predict savings.

### Findings and follow-up

Start with repeated work and weak evidence. The cards can proceed independently.

- [DASH-62 release fixtures](../work/archived/DASH-62-reuse-release-fixtures.md) — four calls pack all three packages at the same version.
  Two happen in setup for security disclosures that only consume client widgets.
- [DASH-63 timeout evidence](../work/archived/DASH-63-widget-timeout-evidence.md) — the 6.1s stalled reply test checks the proxy error body
  but an immediate failure could satisfy it. Prove the callback was pending before cancellation.
- [DASH-64 installed contracts](../work/archived/DASH-64-installed-widget-boundaries.md) — separate authorization permutations from real TLS,
  installed process, browser leakage and publisher compatibility checks.
- [DASH-65 browser isolation](../work/archived/DASH-65-widget-browser-isolation.md) — widget upgrades accounted for 31.4s across 69 cases.
  The final 38 completions in the six-worker rerun were all in this file. Shared publisher
  state makes simply enabling parallel execution unsafe.
- [DASH-66 contributor grants](../work/archived/DASH-66-contributor-test-boundaries.md) — 34 cases took 20.1s. Eligibility and binding
  variations repeatedly build a server and browser board. Preserve actual frame isolation.
- [DASH-67 check refresh](../work/archived/DASH-67-check-report-test-boundaries.md) — 22 cases took 15.2s. Move report replacement evidence
  to the component while keeping clipping, focus and scrolling in Chromium.
- [DASH-68 animation evidence](../work/archived/DASH-68-animation-test-evidence.md) — 12 cases took 14.4s. Artwork counts obscure framing.
  Advancing time and alternating CSS alone cannot prove a marker reversed.

File figures sum individual case durations. Workers overlap. Remote panels (21.0s) and
OIDC (17.5s) also cost time, but real browser integrity, redirects, session restoration
and layout deserve integrated evidence. Keep deterministic snowman replay, watcher exit
and CLI process checks for now. They exercise distinct contracts outside the critical path.

### Preventing recurrence

- [DASH-60 review guidance](../work/archived/DASH-60-test-cost-guidance.md) — ask which specific regression each new variation
  detects and how often a shared fixture runs.
- [DASH-61 browser reporting](../work/archived/DASH-61-browser-cost-report.md) — show all three runs alongside elapsed stage time.

For cleanup, save the stage ledger and native reports before editing. Compare repeated
equivalent runs with the same worker count, browser mode and enabled integrations.
Explain changes in scenario counts by mapping old assertions to their new owners.
Use a reversible fault to show each moved contract still fails for the right reason.
Report elapsed gate time separately from case totals and disclose unavailable CI evidence.

### Follow-up on execution complexity

The initial audit treated the current set of runners as given. Even a fast parallel run
can add another place to maintain discovery, setup, cleanup and failure reporting.
[DASH-69](../work/archived/DASH-69-consolidate-test-runs.md) owns consolidating existing
paths. [DASH-60](../work/archived/DASH-60-test-cost-guidance.md) covers review of new ones.
The three browser runs above describe the baseline. Reporting should follow the work
through consolidation without requiring three invocations.

### 2026-12-22 — Browser time accounting

[DASH-61](../work/archived/DASH-61-browser-cost-report.md) keeps installed results
separate from the dashboard test-count series. Subtract only measured sequential
Playwright process durations from browser stage elapsed time. If runs overlap after
consolidation, revisit that calculation before comparing residuals.

### 2026-12-22 — Installed Playwright consolidation

[DASH-69](../work/archived/DASH-69-consolidate-test-runs.md#result) replaces the
starter and contracts timings with one installed row. The difference in executable
lookup belongs to the certificate subprocess alone. Both specs can therefore run
under the starter's restricted PATH. Installed and main remain sequential, so the
residual calculation and dashboard count boundary hold.

### 2026-12-22 — OIDC package reuse

[DASH-62](../work/archived/DASH-62-reuse-release-fixtures.md) counted calls at
`pack` with temporary instrumentation. Release 9.8.7 went from four calls to three
(published, installed and one OIDC worker), each producing three tarballs.
The independent snapshot stayed at one. No stage dependency changed.

Local Docker checks with default workers ran 1,276 Vitest, 28 installed and 245 main
tests. The passing baseline took 124.8s overall, 122.4s in browser and 77.0s in main.
With reuse those times were 88.8s, 86.6s and 40.7s. An earlier baseline with a lint
error in the temporary counter still passed browser in 91.6s (44.3s main).
Variation precludes attributing the gate difference to packing. Worker setup also
falls outside individual case timings. No CI comparison was available.

### 2026-12-22 — Separating test responsibilities

[DASH-64](../work/archived/DASH-64-installed-widget-boundaries.md) kept the installed
signed viewer pair on anonymous access. The bearer route now receives the verifier's
denial and checks that no request escapes. An upstream call injected during denial
still returned 403 and failed the zero-call check. Startup and disposal need a real
process but no certificate. Two standalone runs fell from 27.9s and 27.2s to 22.1s
and 21.7s. The six avoided key generations are only part of that workload change.

[DASH-66](../work/archived/DASH-66-contributor-test-boundaries.md) uses the slot's
External label to distinguish eligibility before layout. A missing frame alone would
pass even for eligible names in a DOM without layout. [DASH-67](../work/archived/DASH-67-check-report-test-boundaries.md)
starts with two same-name previews at the component and measures the final error
layout in Chromium. This leaves the specific poll-to-error transition outside that
browser scenario. Polling has no check-specific merge and adjacent refresh scenarios
still exercise delivery.

### 2026-12-22 — Publisher test isolation

[DASH-65](../work/archived/DASH-65-widget-browser-isolation.md) kept one dashboard
and one main Playwright run. Files now follow shared mutable resources. Publisher
pages load the names module, so those tests share a worker. The display probe checks
silence on `/graphql`. Concurrent module and page requests use separate fixture paths
on the same origin so they cannot contaminate that observation. Keep cases within
each file sequential while they share fault switches and transfer logs.

### 2026-12-22 — Combined browser review

[DASH-68](../work/archived/DASH-68-animation-test-evidence.md) replaces artwork
inventories with framing and motion evidence. A marker can keep its CSS animation
name and still freeze. Observing its offset from the moving anchor caught that fault.

Local Docker Playwright with four workers and the same contributors, github-checks,
widget-upgrades and running-animations filters took 44.2s before and 22.5s and 27.2s
after. The original 137 cases became 131. Contributor eligibility and recipient checks
account for three fewer cases, and omitting repeated avatar widths accounts for three.
The other browser groups kept their counts. One baseline, varying host load and the
changed workload limit attribution. These measurements exclude installation and
fixture startup. No comparable CI run of this local change was available.

### 2026-12-22 — Where browser tests spend their time

The [Playwright inventory and case study notes](browser-test-audit.md) separate
Testmints phase totals from elapsed time. They trace setup-heavy interactions
and installed polling to different causes and record the controls for moving
assertions closer to their owners.
