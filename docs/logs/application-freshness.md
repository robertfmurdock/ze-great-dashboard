# What a fresh dashboard costs

[DASH-90](../work/archived/DASH-90-running-board.md) · December 22, 2026 · local Chromium, 6eacb96

**Keep fresh contexts as the default.** Two independent interactions took
912 ms together. Sharing a running board brought that to 616 ms, including
cleanup. Keeping both contexts fresh and serving captured dependency bodies
from memory took 630 ms before collection costs. The surprising part is how
much of the saving we could reproduce without sharing any application state.
The first place to investigate for users is dependency loading before the
board request.

## What starts 135 times?

The [widget ledger](../work/evidence/DASH-76-widget-cases.csv) counts 109
initial board navigations across 121 cases, 17 further navigations and nine
explicit reloads (4–5, 67, 72–76, 90). These are inferred from source. The
[runner](../../scripts/test-browser.mjs#L156) starts [one packaged
server](../../scripts/browser-fixture.mjs#L27) for the main suite.

The [server](../../packages/server/src/app.ts#L193) selects a board from
the URL and injects its identity into the document. The [entrypoint
test](../../packages/server/test/entrypoint.test.ts#L82) checks team-beta
and the [hosted test](../../e2e/hosted-deployments.spec.ts#L80) follows
release through to its upstream. Each document [mounts React](../../packages/client/src/main.tsx#L14).
[App](../../packages/client/src/App.tsx#L78) [loads that board](../../packages/client/src/useBoardConfig.ts#L24)
and replaces the placeholder with panels. Neither interaction below needs
a board switch. Changing the URL alone supplies no new board to this root.

## Where time goes

Temporary Testmints scenarios in the existing no-build browser command,
one worker, 1920 × 1080. Six rounds alternating board order, each with
a fresh context followed by another goto on that page. All 60 navigations
reached the specified content. Medians in ms. Page creation and fixture
installation precede navigation. Remaining columns are milestones from
navigation start. The final two columns repeat only panel and ready.

| Board and readiness check                | Page | Fixture | Entry JS | Last esm.sh | Config done | Panel | Ready | Repeat panel | Repeat ready |
| ---------------------------------------- | ---: | ------: | -------: | ----------: | ----------: | ----: | ----: | -----------: | -----------: |
| Hosted release value                     |   17 |       2 |       11 |         184 |         221 |   232 |   262 |           41 |           68 |
| First module checkout reading            |   17 |       2 |       12 |         191 |         224 |   239 |   299 |           40 |           83 |
| v1 history and module buttons            |   18 |       2 |       13 |         180 |         214 |   232 |   309 |           43 |          110 |
| Requests, both initial incident readings |   19 |       6 |       12 |         197 |         235 |   250 |   336 |          155 |          223 |
| Stubbed remote release value             |   17 |       8 |       14 |         204 |         240 |   250 |   353 |          148 |          233 |

HTML finished in 2–3 ms. Resource Timing showed 42 esm.sh entries per
load. The last response includes time spent discovering imports. It cannot
tell us bytes transferred or isolate network time. The placeholder appeared
at 210–234 ms, then the config request took only a few ms. A mutation
observer recorded the first non-placeholder panel. Ready includes Playwright
waiting for visible content from goto. Discarded an early sample that counted
the placeholder. Worker, build and server startup are outside these measures.

The two slower repeats both use Playwright routing. Their last module
finished around 128–129 ms versus 16–17 ms elsewhere. Routing and board
differ together. A same-page repeat is a poor proxy for a fresh test.

The ledger has 31 remote and six motion navigations, eight requests, 28
deployments, 29 pages and 33 upgrades. The early dependency cost recurs
even on a stubbed board. Only seven requests navigations use the same
showcase, and they include different input devices, viewports and pending
responses. Upgrade tests can depend on a first fetch or intentional cache
reuse. Multiplying the pair saving by 135 would ignore those differences
and concurrent workers.

## Can two cases really share?

On the requests board, route the example incidents module and text as in
[widget requests](../../e2e/widget-requests.spec.ts#L342). Start both
selectors at All. Run each as its own selectable test.

- Focus Checkout severity and press ArrowDown. Expect checkout stalled,
  with selector, status and Details fully in view.
- Select warning for Orders. Expect the denied redirect to produce
  Incidents unavailable inside the frame and Request failed on the host.

Rotate four arrangements and reverse case order on alternate rounds.
Each cell sums the two cases from Testmints setup through observations,
reset and page close, including the final shared close. Excludes scheduling,
worker startup and the replay seed. Three batches of two rounds each took
6.8, 7.1 and 7.4 seconds including a seed and 16 cases apiece.

| Arrangement                       | Documents | Pair times (ms)               | Median |
| --------------------------------- | --------: | ----------------------------- | -----: |
| Fresh contexts                    |         2 | 869, 872, 962, 866, 952, 1051 |    912 |
| Same page, navigate again         |         2 | 758, 710, 833, 734, 830, 730  |    746 |
| Same running board                |         1 | 619, 578, 635, 612, 697, 584  |    616 |
| Fresh contexts, replay 42 scripts |         2 | 628, 587, 713, 610, 696, 631  |    630 |

In the final batch fresh Testmints setup took 376–481 ms. Setup on the
already running board took 9 and 18 ms. Exercise took 7–12 ms across the
two arrangements. Reset sits outside the phases, hence the pair comparison.
After **each** shared case select All, wait for the original reading and
cleared host error, blur the control and the focused iframe. Blurring the
control alone left the iframe focused.

Both cases passed alone and in both orders. In separate expected-failure
runs, choosing warning for Checkout or critical for Orders broke that
case's status text assertion. The other case passed after reset on the
same document in each direction. This checks recovery under a controlled
failure. An unexpected runner failure can replace the worker.

Each action saw exactly its own widget POST. Both approaches cost six such
POSTs per pair because resets replace two initial reads. No extra poll was
observed in these short windows. Top-level local storage stayed unchanged,
session storage empty, scroll at zero and focus returned to the body.
Time advanced normally. Longer polling, prior diagnostics and clock-sensitive
cases remain unproven. We discarded a longer run that stalled at start 61,
consistent with the [instance limit](../../packages/server/src/widget-exchange.ts#L24).
We did not capture a refusal to confirm the cause. Each accepted batch
used 50 starts including its seed.

## Can fresh get cheaper?

For replay, capture successful esm.sh script bodies once per batch and
fulfill the same URLs from memory with content type and permissive CORS.
Check all 42 hits per fresh page. Median last response moved from 192 to
70 ms, panel from 245 to 121 and ready from 322 to 196. The seed itself
took 420 ms to ready plus setup. Replay loses real delivery, header and
cache evidence. It isolates a cost and would be a poor default fixture.

A separate probe kept the real requests. After the import map appeared,
insert anonymous modulepreload links for either five observed direct imports
or all 42 URLs learned from a preceding load. Rotate with an unhinted control
over six rounds in fresh contexts. All 18 loads saw 42 distinct esm.sh
responses each, both frames and an enabled Checkout control.

| Hints        | Last esm.sh | Panel | Both frames visible | Ready |
| ------------ | ----------: | ----: | ------------------: | ----: |
| None         |         216 |   274 |                 329 |   407 |
| Direct       |         228 |   287 |                 337 |   397 |
| All observed |         154 |   220 |                 291 |   391 |

All observed hints advanced the panel in every round. Ready improved in
only four of six paired rounds under variable machine load. These probes
cannot establish a user-visible win. The full list required foreknowledge
of transitive imports. No hint list, replay cache, new suite or shared
fixture remains.

**Decision for review.** A cold wall display opening a hosted board is the
real caller. If pursuing startup work, compare first readable data on cold
and returning displays with the current [import map](../../packages/client/vite-cdn.ts#L90),
preserving singleton dependencies and immutable delivery. Keep this separate
from test consolidation. For the measured pair alone, saving 296 ms buys
two resets, focus repair and shared history. That trade does not justify
a suite-wide lifecycle or a new router.

## Follow-up on sharing assets

[DASH-91](../work/archived/DASH-91-dependency-cache.md) tested a narrower version
of replay. The first stubbed document in a worker collects real responses as
it loads. Later stubbed pages reuse decoded bytes for 40 public immutable
modules. The scheduler and jwt-decode range URLs allow only ten minutes of
freshness and stay live. No seed navigation, new browser suite or disk cache.

A temporary probe alternated 12 pairs of fresh contexts with distinct board
names in one Chromium worker. A lower-priority route counted requests that
went to the network. All 24 loads executed with 42 script responses. The
cold document and controls forwarded 42 each. Each warm treatment forwarded
only the two range URLs. Each page showed its own heading, found no marker
in local storage and wrote one for the next isolation check. Including cold
capture, median goto to heading fell from 308 to 183 ms. The last esm.sh
response moved from 251 to 124 ms. The extra observation route was common
to both arms.

Whole runs told a less clear story. On the same build, one worker ran
board-layout, remote-panel and github-checks (62 passes per run). In order,
Playwright reported 34.6 s uncached, 37.6 s cached with hit counts, 39.8 s
cached without counters and 35.7 s uncached. The instrumented run recorded
60 loads with 40 hits each. These runs show **no elapsed win**.

To reduce sensitivity to changing host load, run each actual test twice
back to back with its usual tracing, alternating which treatment goes first.
Keep the assertions and page fixtures identical. Temporary copies ran
through the same no-build runner with one worker. All 124 passed.

| Paired workload                 | Pairs faster with reuse | Plain sum | Reuse sum | Combined runner elapsed |
| ------------------------------- | ----------------------: | --------: | --------: | ----------------------: |
| Board layout                    |                   11/12 |    5.19 s |    4.13 s |                  10.1 s |
| GitHub checks and remote panels |                   44/50 |   28.17 s |   24.49 s |                  54.5 s |

Sums use rounded Playwright case durations including cold cases. Reuse cut
about 14% from the paired sum and eliminated repeated external requests.
That earns keeping it inside the existing stubbed fixture. The separate
runs and the cost of routing limit confidence about gate time. Neither
experiment measures production performance. Keep real HTTP delivery and
cache assertions outside this fixture.
