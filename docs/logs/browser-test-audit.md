# What Testmints revealed about browser setup

## December 22, 2026 baseline

For [DASH-70](../work/archived/DASH-70-browser-inventory.md) we revisited the
[first review](test-architecture-log.md#2026-12-22--test-cost-audit). Which faults require Chromium, and which of those require
the whole application? At `c2b1ee9` the local gate took 84.9s. Its browser stage
took 82.3s, including 24.5s installed and 42.4s main. The rest was unattributed.

The 239 main cases each left a Testmints event attachment. Summing durationMs
for phase.end by phase gave 82.3s setup, 53.2s exercise, 35.1s verification and
0.2s teardown. Setup was 48% of recorded phase time. Its numerical match with
the browser stage was coincidental. Workers overlap, preparation outside mint
is missing and several tests navigate during exercise. The 24 installed cases
have separate JUnit results. They are outside these phase totals.

## Case study notes

The most expensive setup belonged to a test about tapping a test count. In
the first run it spent 1,906ms arranging the board, 153ms resizing and tapping,
and 73ms verifying the result. The phase breakdown suggested inspecting what
happened before the tap. There was a wall-sized PNG written on every success
and a second screenshot after the tap. Neither fed an assertion. The modal
checks had a different problem. Opening two dialogs four times cost 5.19s of
setup, including an identity provider round trip even for a public control.

The obvious suspect was image capture. We kept the geometric assertions and
removed both success screenshots. The setup hardly moved. Then we followed the
chart wait. A trend needs two readings, so the board was waiting for its next
poll. We waited for the first visible count, advanced the browser clock one
refresh interval and waited for the chart. The actual resize, tap and tooltip
checks stayed intact. A deliberate failure still produced a trace and screenshot.

| One-worker comparison                                                  | Test-count setup, two samples | Update activity setup, four cases | Security setup, four cases |
| ---------------------------------------------------------------------- | ----------------------------: | --------------------------------: | -------------------------: |
| Original                                                               |           1,751ms and 1,713ms |                             2.20s |                      2.02s |
| No manual captures, public Update activity, consolidated GitHub checks |           1,777ms and 1,593ms |                             1.27s |                      2.17s |
| Same changes plus controlled poll                                      |               398ms and 516ms |                             1.24s |                      2.78s |

Mean setup for the touch case fell from 1,732ms to 457ms (74%). The two public
modal cases also avoided sign-in, while signed-in Security got slower across
runs. Each row used the same packaged Playwright filters for the touch case,
both modal behaviors per dialog, GitHub activity and focused Enter, repeated
twice. Elapsed time went from 13.6s for 14 cases to 12.0s and 10.3s for 12.
The first comparison includes one fewer GitHub navigation per repetition.
The second isolates the clock change. Two repetitions show where to look,
with too little data to predict an overall speedup.

The installed widget waits came from JUnit and source inspection. Three cases
took 6.7s together in a standalone run, then 2.7s and 3.6s with a running
browser clock advanced through a poll. Removing the interval left the old
reading on screen and broke all three. The whole installed run took 20.2s,
then 16.8s and 20.2s. Counting the case savings as gate savings would overstate
what we learned. Keep that distinction if these notes become a published story.

## Inventory at c2b1ee9

Numbers below are one-based positions in the original main JUnit report, ordered
by spec file then registration, including generated cases. Each row has a single
disposition unless it names an exception. The [installed review](../work/archived/DASH-71-installed-polling.md)
accounts for the other 24. Of the 263, 14 hosted and five installed checks already
run without a browser page. Moving those into another invocation would add plumbing.

### What the browser must establish

- **1, 17–18** — Keep the Auth0 startup, version-triggered navigation and CDN boot.
  The actual entry document, access token or asset origin is the subject.
- **2–4** — Keep attention rail and inspection geometry. Reduce successful-run
  capture for the touch and resize scenario under [DASH-73](../work/archived/DASH-73-browser-arrangement.md).
- **5–16** — Keep the layout file. Each viewport, typography or content combination
  measures a different rendered constraint, including build timing beside attribution.
- **19–24** — Keep contributor fit, no-contact and delivery. A DOM stub cannot observe
  a premature policy or module request when the board disables the slot.
- **25–34** — Keep sandbox violations, false claims, frame removal and diagnostic
  download. Throwing, overflowing and empty modules exercise different failure paths.
- **35–42** — Keep resizing, narrow and wall placement, scrolling, keyboard and
  motion. The showcase update proves that both rendered badges change in the frame.
- **43–49** — Keep publisher silence and the two distinct delivery paths at startup
  and revocation. Binding permutations already moved under DASH-66.
- **50** — Consolidate the GitHub activity case where existing tests prove source
  details and Enter separately. **51–65** retain compact and crowded layout, input,
  scroll and refresh coverage. **66** keeps omitted progress through the adapter
  and rendered board, including absence of browser requests from inert report text.
  **67–71** keep native focus, Enter and simultaneous visibility under changing data.
- **72–80, 82–86** — Keep hosted routing and grant checks as HTTP. **81** retains
  the browser witness for the upstream value reaching the configured board.
- **87–91** — Keep provider session navigation, recovery, diagnostic export and logout.
  **92–95** need real modal focus and scrolling. Removed authentication
  from Update activity under DASH-73. **96–100** keep signed-in disclosures alongside
  the active recipients, cross-origin traffic, package contents and layout.
- **101–134** — See [DASH-72](../work/archived/DASH-72-remote-test-owners.md) for the remote
  panel split. The important distinction is whether the browser enforces the refusal
  or simply displays a decision made elsewhere.
- **135–146** — Keep motion, real frame geometry, demo resizing and glide interruption.
  A final DOM snapshot misses restarts and incorrect intermediate positions.
- **147–153** — Keep motion during asynchronous startup, resource-only fallback,
  disabled frames and live preferences. Module and page use different handshakes.
- **154–164** — Keep the smaller session arrangement already in use. Real ports,
  cancellation, reverse order, nonce, sandbox, import and fetch restrictions need
  the browser. The tests mount a packaged frame without booting a board.
- **165–173** — Keep redirects, initiating route, input at two sizes, download
  sanitization, independent frames and transport versus domain failure. Keep module
  failure (167) and combine the age check (168) with the page reply (220) under
  [DASH-74](../work/archived/DASH-74-exchange-evidence.md).
- **174–180** — Keep deployment switches, live frame revocation and directory traffic.
  Approval, redirect and resource type change the requests a browser can make.
- **181–194** — Keep display geometry, contact after reload, actual cross-site POST,
  HTML pinning, deployment rollback and warm cache withdrawal.
- **195–204** — Keep browser import resolution, exact query identity, substituted
  assets and page history delivery. The working module beside the page is a control.
- **205–209** — Keep the approved board as a positive control for denied navigation,
  keyboard and touch warnings and restored approval with a separate overlap.
- **210–219** — Keep page and policy integrity, CORS, origin and sibling handshakes,
  post-navigation closure, keyboard details and space remaining after first failure.
- **221–239** — Keep cold and warm package transfers and deferred chart scenarios.
  They distinguish body transfer, 304 revalidation, evaluation, forbidden contact
  and late failure without losing the summary.

### Baseline variability

A second local run before test edits took 158.1s, with 38.9s installed and 101.6s
main. The same 239 main cases recorded 192.3s setup, 125.4s exercise and 110.9s
verification. The one-minute system load average exceeded 100 during this run.
Both baselines passed. Neither alone predicts savings.

## Integrated comparison

Five remote scenarios moved into the existing client Vitest project, with an
extra positive control at exactly 64 KiB. Two duplicate board launches went
away in the GitHub and age checks. That takes main Playwright from 239 to 232,
installed stays at 24 and Vitest goes from 1,282 to 1,288. No new runner or
invocation was added.

The first integrated run passed all test stages. A Markdown formatting
difference failed lint. The browser stage took 77.2s, including 20.9s installed
and 43.5s main. Setup, exercise and verification summed to 85.8s, 55.9s and
39.0s. The main run was slightly slower than the faster baseline despite
the focused gains. We have no comparable CI measurement. The useful result
for Testmints is how precisely it pointed to avoidable setup.

## December 22, 2026 follow-up

The passing check for `79be634` took 77.1s. The browser stage took 74.1s,
including 20.2s installed and 36.5s main. The [Testmints case study](../testmints-case-study.md)
uses the focused comparison to tell the story of the chart wait.

The five `widget-*.spec.ts` files accounted for 92 main cases and
`remote-panel.spec.ts` for another 29. Together that's 121 of 232 by filename.
Some use a packaged frame without a board. The count identifies a place to
investigate and says nothing by itself about redundancy. The open question
is which distinct faults require a real browser, which also require a full
deployment and which are already observable at a smaller interface.

The [next review](../work/archived/DASH-77-widget-review.md) will compare
independent maps of widget contracts and existing test evidence before
choosing which changes to pursue.

The [completed comparison](widget-test-review.md) traces 121 cases to 135
top-level board navigations on one shared dashboard server. It identifies
evidence gaps and a pilot for browser checks
that can run against a packaged frame without launching the dashboard.

## What changed on CI?

December 22, 2026 · Two consecutive push checks, before the motion and queue changes.
Read the `check-evidence` summaries, native JUnit and Testmints attachments from
[the earlier run](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51095287080)
and [the next push](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51147196128).
Both ran the packaged Auth0 case. Neither main suite skipped a case.

| Measure               |        b3bdce4 |        ab8889d |
| --------------------- | -------------: | -------------: |
| Full check            |         165.6s |         132.7s |
| Browser stage         |         161.8s |         128.5s |
| Main Playwright JUnit |   241 in 74.8s |   225 in 61.1s |
| Summed setup          |          48.5s |          45.3s |
| Summed exercise       |          33.4s |          28.1s |
| Summed verification   |          21.8s |          20.7s |
| Vitest stage          | 1,274 in 41.7s | 1,299 in 42.4s |

Every main case reported all four phases. Setup still took about 48% of
summed phase time on the second run. The biggest absolute drop was in exercise.
Main elapsed time explains about 14s of a 33s browser difference. The earlier
artifact lacks separate installed timing. These two runs cover many changes and
cannot assign the gain to dependency reuse or predict the next run.

The second report times 24 installed cases in 15.8s and the main process in
61.5s. Where did the other 51.3s go? The check step began at 19:19:37 UTC,
packages took 4.2s and the first installed suite started at 19:20:32.
That puts roughly 51s before the first installed test, including runner startup.
The first main suite began at 19:20:49. These timestamps locate the delay
approximately. [DASH-92](../work/archived/DASH-92-browser-preparation.md) will
distinguish the causes within the existing check.

## Which behavior needs which environment?

December 22, 2026 · Starting from the [release promises](../1.0-commitment.md),
I would keep one developer check and four places to run test cases. The
distinction that matters is what a failure looks like to a viewer, operator
or publisher.

| Failure                                               | First place to prove it                                                                                            | What still needs a larger example                                                               |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| A reading lies about success, freshness or provenance | Root Vitest with real provider payloads and controlled poll completion                                             | A representative board must keep the failure and source legible as data changes                 |
| An unapproved viewer or widget gets data              | Real server route, with an observable upstream and an otherwise accepted request                                   | Real identity redirects, browser cookies, frame boundaries and revoked access on an open board  |
| A display hides a warning or loses interaction        | Component for the choice of warning and state transitions                                                          | Main Playwright for clipping, pointer and keyboard behavior, browser animation and focus        |
| A replacement package or publisher changes what runs  | Real browser session for frame messages, policy enforcement and script loading                                     | A second navigation only for state that can survive the first, such as cached bytes or old tabs |
| A consumer cannot use what shipped                    | Installed Playwright for the copied starter and real TLS, staged Vitest for the published client, CLI and registry | Container, Lambda and deployment checks still own their distinct entry points                   |

The [existing graph](../../scripts/check.mjs) is close to that shape.
Node and DOM already share Vitest. The packaged frame, routed board and
full deployment already share main Playwright. Combining the installed
examples with checkout discovery could mask an undeclared dependency.
The [published run](../../scripts/test-published-packages.mjs) consumes
staged files unavailable to ordinary discovery. I would keep these isolation
boundaries. I found no need for a separate component browser run, a shared
mutable page or a new fast gate.

### Where the examples differ from that design

- **Before any example runs.** [DASH-92](../work/archived/DASH-92-browser-preparation.md)
  is first. The unexplained CI interval rivals the whole main Playwright run.
  The next measurement belongs in the existing browser runner.
- **One approval, then loss of access.** Contributors were the largest main file
  at 17.34s summed. A slot and a whole panel have different recipients. Both
  deserve a real frame. Both already show the approved value while arranging
  revocation. [DASH-93](../work/archived/DASH-93-contributor-revocation.md) moves
  the stronger landmark check into that journey while retaining startup denial.
- **One viewer following a report.** GitHub checks took 12.37s summed.
  [DASH-95](../work/archived/DASH-95-check-report-refresh.md) asks whether the
  long refresh and completion can share the focused element. An intermediate
  overflow or focus loss must remain observable even if completion repairs it.
- **One geometric transformation.** Even the cheapest environment can have
  expensive setup. [DASH-94](../work/archived/DASH-94-snowman-projection.md)
  starts with a known hat pose. The existing simulation still has to put the
  hat on the snowman. The rotation example can use numbers a reader can check
  by hand. Vitest finished well before the browser stage on this push.
- **One disclosure decision.** [DASH-96](../work/archived/DASH-96-disclosure-failures.md)
  covers the two confirmed Security choices at the component. Repeating the
  signed-in journey for every label would tell us little about authentication.

Times are summed JUnit case durations from the second push. They rank places
to read. They do not estimate the time recoverable by removing a case.

### A challenge to the chart case study

An independent pass started with the product and came back to the test
we had already sped up by 74%. Why should a phone layout test need a poll
at all? The chart needs movement between two readings. The renderer can
receive that direction directly. Chromium still owns resizing and touch.

There is a catch. The [polling and renderer examples](../../packages/client/test/test-direction-polling.test.tsx)
can both pass if [App](../../packages/client/src/App.tsx#L161) drops the prop
between them. The board also supplies the grid. [DASH-97](../work/archived/DASH-97-panel-browser-pilot.md)
makes those the controls for a panel-only experiment. I'd run it after
DASH-92 and before expanding layout work. A single fast panel demo cannot
justify a new setup path on its own.

## Where preparation time went locally

December 22, 2026 · [DASH-92](../work/archived/DASH-92-browser-preparation.md)
separated four intervals from the installed and main Playwright processes.
The first local check with those timers took 86.8s. Its browser stage took
84.2s. Auth0 setup took 5.0s, Compose startup 3.5s, consumer preparation
3.3s and dashboard fixture creation 1.7s. Installed Playwright took 20.0s
and main took 49.3s. The report left 1,533ms unattributed.
The 24 installed and 225 main case names, multiplicities and skip states
matched the previous gate. Vitest added one report failure case.

The dashboard fixture starts once per main run. Saving a board navigation
does not recover those 1.7s. Likewise a local Docker start says little about
a clean runner pulling an image. Compare the preparation rows on future
pushes before assigning the earlier 51s to any of these steps.

## What a standalone panel left out

December 22, 2026 · [DASH-97](../work/archived/DASH-97-panel-browser-pilot.md)
tried the chart and tooltip three ways. One Playwright worker interleaved
fresh pages at 1920 × 1080 and resized each to 360 × 900. The setup timer
ran through the wide text measurement. These are local observations in
milliseconds, including preparation paid by the first example of each kind.

| Input                                                  | First | Later samples |
| ------------------------------------------------------ | ----: | ------------- |
| Packaged board, two readings and a controlled clock    |   659 | 386, 335, 294 |
| Standalone panel with direction supplied               |   679 | 182, 161, 165 |
| Packaged board with previous reading in browser memory |   458 | 497, 286, 288 |

The standalone experiment built a temporary Vite entry in memory once per
worker (362ms). It rendered the real PanelRenderer with the envelope and
direction under the board and grid classes from App, using the production
styles. Every existing assertion passed. Yet at wall size the panel was
693px high instead of 586px. On the phone the tooltip started at y=64
instead of y=136. The surrounding header and footer participate in layout.
We had given the panel extra room to pass.

Seeding the previous observation through BrowserPanelMemory preserved the
geometry. The warm samples overlap the controlled poll, and the test would
now have to prepare storage before navigation. Kept the original test and
removed both experimental fixtures. For a question about fit inside a
known slot, a standalone panel can still be useful. For this question the
amount of space the board actually assigns is part of the evidence.

That comparison did change the test. Pushing the tooltip 200px upward
left 57% in view and still passed because we checked only left and right.
A full viewport assertion caught this and the old horizontal fault.
The board also caught a missing direction handoff after all 18 focused
client cases passed without it. The current total appeared, but no chart
did.

## When two observations belong together

December 22, 2026 · A contributor frame that disappears proves little unless
we know what it displayed first. [DASH-93](../work/archived/DASH-93-contributor-revocation.md)
uses the exact approved reading as the starting observation for revocation.
A stray word and a surviving frame failed different assertions. Two separate
approvals went away.

[The report checks](../work/archived/DASH-95-check-report-refresh.md) looked
similar. But moving both polls into one exercise would require saving focus,
text, overflow and the visibility of three warnings before completion
could erase them. The completion example can simply begin with a long task.
We retained both [crowded task endings](../work/archived/DASH-35-running-task-legibility.md)
at the original timing. The observed clipping report left the suffix unknown.

One worker ran the same selection before and after. Eleven cases took 6.1s
and nine took 6.0s. Two board starts and one poll disappeared. Elapsed
savings remain inconclusive. The retained contributor cases spent 409ms
and 341ms in setup. The report cases spent 229ms and 236ms there.

## A simpler starting state can catch more

[DASH-94](../work/archived/DASH-94-snowman-projection.md) removed a replay
of snowman assembly from a test about the position of a hat. The assembled
hat always started upright. A calculation that threw away its initial
angle would still give the expected answer. Starting with a 45° hat and
rotating it 90° made that mistake visible. The old setup took most of
the case’s 116ms. The new case rounded to 0ms in the focused run. The
real hop still has to put an upright hat on the snowman.

## Skip the wait before the glide

[DASH-99](../work/archived/DASH-99-build-glide-poll.md) started with an odd
pair of Testmints observations. Retargeting a build glide was expensive
in setup and exercise. Even an update with reduced motion already enabled
spent around half a second in exercise. Both were advancing the clock to
a one-second poll with `runFor`. The interruption example did it twice.

The tests already observe the DOM commit, pause the real browser animation
and measure its position. Switching four calls to `fastForward` reached
the same polls without stepping through the intervening callbacks.

| Clock    | Playwright elapsed | Summed setup | Summed exercise | Summed verify |
| -------- | -----------------: | -----------: | --------------: | ------------: |
| Original |              15.4s |        6.86s |           6.07s |         0.48s |
| Jump     |               7.1s |        3.51s |           1.19s |         0.24s |
| Original |              15.5s |        7.00s |           6.25s |         0.14s |
| Jump     |               6.9s |        3.42s |           1.22s |         0.14s |

Each row ran four cases three times in one worker. All 48 passed.
Elapsed includes the Playwright worker and excludes Docker and builds.
The paired reduction was about 55% for this selection. A normal gate
runs each case once and other files overlap. Four deliberate faults still
failed, including a lost interruption midpoint. The adjacent marker test
still samples real frames because the path through the turn is its subject.

## One authenticated board, two dialog sizes

[DASH-100](../work/archived/DASH-100-security-viewport-reuse.md) kept the
first keyboard opening at 1280 × 720, where Close originally fell below
the fold. Both long statements must be present before the dialog grows
to 3840 × 2160. At each size observe horizontal fit and full intersection
of Close. The browser still records both real receipts and policy request
headers, including the widget that crashes.

Three one-worker repetitions took 6.1s with separate signed-in boards
and 3.6s with one per repetition. The original layout fault and a wall-only
clipping fault still failed independently. The trade-off is losing a
separate first opening at wall size.

## The first CI preparation breakdown

December 22, 2026 · Compared the [previous push](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51147196128)
with [the first push with preparation timers](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51156221545).
The latter matched the local gate by JUnit name, multiplicity and skip status
for 1,302 Vitest, 24 installed and 222 main cases. The packaged Auth0 case ran.

| Elapsed                                  | ab8889d | 946f993 |
| ---------------------------------------- | ------: | ------: |
| Full check                               |  132.7s |  178.1s |
| Browser stage                            |  128.5s |  173.2s |
| Installed Playwright                     |   15.8s |   23.7s |
| Main Playwright                          |   61.5s |   80.5s |
| Browser time outside those two processes |   51.3s |   68.9s |

Of the new 68.9s, Compose took 51.2s, Auth0 setup 12.1s, consumer setup
2.9s and dashboard fixture creation 1.5s. Only 1.3s remained unattributed
(individual durations rounded). Compose includes startup through readiness
and endpoint discovery. It does not distinguish image transfer, extraction
or service startup. Its resemblance to the previous 51.3s residual is
coincidental. We lack that breakdown for the previous push.

The slowdown extended to 105 of 114 matched cases in the nine unchanged
main spec files. Their summed JUnit time rose from 47.61s to 63.18s.
This makes the overall difference hard to attribute to any one edit.
Across the four glide cases, summed Testmints exercise fell from 1.70s
to 0.45s and summed JUnit from 4.60s to 3.13s. The consolidated Security
example took 1.52s against 1.39s for its predecessors combined. Its local
elapsed gain did not repeat on this runner.

[DASH-92](../work/archived/DASH-92-browser-preparation.md) stays open for
a second clean-runner sample before choosing a preparation change.

## Local installed test plan

The local gate took 57.6s. After 1.9s of package builds, the browser stage
occupied the remaining 55.7s. Its installed child ran 24 cases serially in
16.3s before the parallel main child ran 222 in 24.2s. A second saved here
can come straight off the local wait.

| Installed group  | Cases | Summed JUnit seconds in that run |
| ---------------- | ----: | -------------------------------: |
| Browser delivery |    11 |                             9.39 |
| Preview          |     5 |                             3.35 |
| Starter          |     3 |                             1.74 |
| Without Chromium |     5 |                             0.93 |

Delivery alone ranged from 9.4s to 11.9s across three local samples.
The five cases already avoiding Chromium cost about a second combined.
Leave those alone. Installed JUnit points to Testmints events under the
deleted temporary consumer. The 0.89s difference between summed cases
and child elapsed time cannot explain where the cases spend their time.

Work sequentially in this order, revisiting priority after measurement.

1. [DASH-101](../work/archived/DASH-101-installed-timings.md) recovers phase
   timings and ranks the costs inside installed cases.
2. [DASH-102](../work/archived/DASH-102-preview-request.md) tries one preview
   round trip for resource selection and request fidelity.
3. [DASH-103](../work/archived/DASH-103-private-poll.md) tries one private
   delivery through refresh, checking bearer isolation throughout.
4. [DASH-104](../work/archived/DASH-104-installed-assets.md) tests immutable
   asset reuse only if repeated eligible requests explain appreciable time.
   Move it up if transfers dominate.

Use the existing installed command with current packages for focused comparisons.
Filtered main Playwright runs omit installed. Compare like workloads at the
same worker count and report both installed and full local gate elapsed time.
Keep fresh mutable state. No new suite, extra default run or CI tuning.

## Inside the installed run

The first instrumented local run used one native Chromium worker with
the packaged consumer. All 24 titles matched JUnit. Of 15.10s elapsed,
JUnit accounted for 14.06s. Testmints accounted for 13.15s of that
(4.45s setup, 7.34s exercise, 1.30s verify, 0.06s teardown). That leaves
0.91s inside the cases outside mint and 1.04s outside the cases.
Don't compare this directly with Docker timings from the full check.

Three refresh cases spent 718–858ms in setup and just 2ms each advancing
the clock. They loaded the initial page in setup. Other delivery cases
usually spent about 410ms navigating in exercise. A temporary listener
saw the same 42 esm.sh URLs complete on each of 11 delivery pages.
Those 462 requests moved the asset experiment ahead of consolidation.
Concurrent transfers overlap, so only a controlled comparison can tell
how much elapsed time they cost.

A second probe saw a median 368ms span from first esm.sh request to
last completion on those delivery pages. Removing the probes yielded
13.78s elapsed for the same 24 titles, including 12.96s in JUnit.
The new local phase file lets us repeat the breakdown after cleanup.

### Reusing immutable scripts in installed contracts

The full local check after restoring timings took 54.4s, including 17.24s
installed under Docker. All 24 titles and four phases survived the main
run. We then alternated the same 24 titles on one native worker with the
existing [module helper](../../e2e/dashboard-modules.ts) off and on.
Times below are seconds. Phase columns sum cases, elapsed includes startup.

| Native installed worker | Setup | Exercise | Verify | Teardown | Child elapsed |
| ----------------------- | ----: | -------: | -----: | -------: | ------------: |
| Live                    |  4.23 |     6.65 |   1.35 |     0.06 |         14.17 |
| Reuse                   |  3.88 |     4.14 |   1.15 |     0.05 |         10.81 |
| Live                    |  4.41 |     6.92 |   1.30 |     0.06 |         14.46 |
| Reuse                   |  3.80 |     4.06 |   1.32 |     0.05 |         11.14 |

The installed child saved 3.36s and 3.33s. Most of the difference was in
exercise. The three public starter examples still run without the helper.
The five cases without a page still avoid the page fixture.

A separate probe saw 16 distinct contract page contexts. The first page
loaded live. Each subsequent page reused 40 scripts and let two requests
through, for 600 hits and no reuse of rejected responses. The changed
publisher dependency still blocked delivery with zero upstream calls.
Consumer preparation separately took 2.15, 2.18, 2.28 and 3.18s. Including
that step, the two savings were 3.33s and 2.42s.

The next full local check with reuse took 50.2s versus 54.4s immediately
before. The installed child changed from 17.24s to 12.89s. Main Playwright
took 24.1s in both checks. This pair is consistent with the native experiment.
Gate variability makes it a poor prediction of the next commit.

### One preview request

The selected resource and raw body now come from the same preview call.
Forcing the default resource lost “Review orders”. Re-encoding the JSON
lost the space after the colon and failed the exact body assertion.
With reuse enabled, the two original native cases totaled 0.75s and
1.10s in the two samples. The combined cold case took 0.66s in a 10.62s
run of 23 cases. One fewer page is certain. The timing difference is small.

### One private refresh

The full check after the preview change took 51.2s (11.99s installed).
On the native worker the two private cases totaled 1.11s. Waiting for
the first reading and logo, then advancing one tick and checking both
requests in the same context took 0.64s. A stale reply and a synthetic
bearer disclosed only on refresh failed different assertions. The child
went from 10.62s for 23 cases to 10.56s for 22, too close to claim another
suite-level gain. Across both consolidations we removed two page launches
and one private service and host without sharing any mutable state.

## Local critical path review

At c3217fd the gate took 49.1s. Package builds occupied 2.0s before
browser work (47.1s). Published checks (22.0s), container checks (13.6s)
and Vitest (7.4s) already overlapped the browser path. Preparation was
10.1s on this run, including 3.4s each for Auth0 and Compose.

1. [DASH-105](../work/archived/DASH-105-browser-overlap.md) measures overlapping intervals once.
2. [DASH-106](../work/archived/DASH-106-browser-preparation.md) joins Auth0 and Compose before their consumers.
3. [DASH-107](../work/archived/DASH-107-browser-budget.md) tests sharing six workers across the existing runs.
4. [DASH-108](../work/archived/DASH-108-remaining-preparation.md) checks what still delays completion.

The dashboard needs the Compose network and authentication decision.
The installed consumer needs built packages and the browser endpoint.
It has its own temporary project and no use for dashboard credentials.
There is no output from its 12.0s suite that the 24.0s main suite reads.
Both suites must finish before Docker cleanup. Keep each failure visible.

The unchanged serial schedule at ed7aff4 ran the same 22 installed and
222 main titles and reported zero overlap. It took 73.9s overall with
19.4s installed and 38.1s main. Even published checks changed from 22.0s
to 33.4s. Compare overlapping intervals directly as well as repeating the
gate. Subtracting two gate totals alone confounds scheduling with load.

### Sharing six workers

The first Auth0 and Compose join overlapped 3.6s. A rejected authentication
attempt waited for Compose and cleaned up without starting tests. We then
alternated serial and concurrent suites with that same preparation.
Playwright's default on this machine is six workers. Serial uses one then
six. Concurrent uses one plus five. All six checks matched the baseline's
22 installed and 222 main identities, with no skips or failures.

| Schedule   | Installed |  Main | Overlap including preparation | Full gate |
| ---------- | --------: | ----: | ----------------------------: | --------: |
| Serial     |     12.4s | 30.2s |                          3.6s |     56.6s |
| Concurrent |     22.9s | 46.3s |                         34.7s |     59.1s |
| Serial     |     22.9s | 34.9s |                          3.4s |     72.9s |
| Concurrent |     25.2s | 46.5s |                         37.2s |     56.7s |
| Serial     |     11.6s | 24.0s |                          3.3s |     46.7s |
| Concurrent |     16.4s | 29.0s |                         24.5s |     37.2s |

Keep the local overlap. Two pairs improved by 16.2s and 9.5s. The first
regressed 2.5s as even the preceding package build rose from 2.2s to
3.9s. Load varied considerably. This demonstrates a sub-40s run without
establishing a reliable ceiling. On the last pair the individual browser
suites both took longer. Summing their times would reverse the conclusion.

### What still waits

The next check at 5f81d40 took 38.1s. Its 4.8s consumer preparation
and 16.5s installed suite fit inside dashboard startup and main execution.
Keep the offline install fresh. The dashboard's 1.6s setup needs the
network and authentication decision. Docker and Auth0 occupied the first
3.8s together. Keep the isolated network and upgrade certificate boundary.

The browser requested two real user tokens but consumed only the allowed
user's token. A temporary rejection before the unlisted grant broke the
old focused browser command. With the browser requesting only the allowed
user, the same guard permitted the real browser admission test. The
packaged endpoint check still used both credentials and passed its live
allow and deny cases. This removes one provider call per authenticated
gate. Compose can hide the entire timing difference.

At ab50c12 the local gate passed in 41.9s with the same 22 installed and
222 main cases. Auth0 took 3.4s alongside 3.7s of Compose startup. The
5.1s offline preparation and 18.2s installed run remained inside the
longer dashboard branch. The [case study](../testmints-case-study.md#why-did-the-browser-need-a-second-user)
connects these results to the [review questions](../agents/testing.md#verification-cost).

## Worker efficiency review

At d38a4f3 the 39.8s local check spent 31.3s in main Playwright. The
222 main cases used 13 worker indices across five slots. The last three
workers ran upgrade deployments, pages and packages. The contributor
file had the highest summed JUnit time but its last observed attempt
ended 9.46s before the last upgrade attempt.

1. [DASH-109](../work/archived/DASH-109-worker-turnover.md) explains worker turnover and cold starts.
2. [DASH-110](../work/archived/DASH-110-compatible-workers.md) reviews which settings could safely agree.
3. [DASH-111](../work/archived/DASH-111-browser-tail.md) tests whether the late work can finish sooner.
4. [DASH-112](../work/archived/DASH-112-remaining-browser-cost.md) revisits expensive scenarios.

### Five slots, thirteen processes

A temporary reporter on the same 222 cases with five main workers
matched the full run's 13 worker indices. It recorded the Playwright
fixture group, worker index, parallel slot and case timings. Every
replacement switched groups. No test failed.

| Worker indices | Distinguishing requirement                              | Files |
| -------------- | ------------------------------------------------------- | ----: |
| 0–3            | Default, no failure captures                            |     4 |
| 4–7            | Public screenshots and traces on failure                |     7 |
| 8              | Public captures plus GitHub scrollbar launch option     |     1 |
| 9              | OIDC packaged widget fixture                            |     1 |
| 10–12          | Separate upgrade browser with fixture certificate trust |     3 |

Between the last case in one worker and first in its successor we saw
280–482ms. These gaps include handoff and overlap activity on other slots.
They cannot be summed as recoverable time. A separate counter on the
module helper found eight cold starts in 106 calls, 4,000 hits and 200
live fallbacks. Workers 0, 1 and 10–12 never used it. Counting worker
indices alone would overstate the cold loads.

### The scrollbar option

The Docker client forwards launch options but the server filters
`ignoreDefaultArgs` under our [Compose settings](../../compose.playwright.yml).
The GitHub scrollbar option therefore changed worker grouping even though
it couldn't change the remote browser. Native Chromium uses the option.
The remote layout case reserves its own 15px strip.

Limiting the override to native runs kept all 222 focused titles and five
slots. The GitHub file shared a public worker. The same 106 helper calls
made seven cold loads instead of eight and served 4,040 hits instead of
4,000. The span from first test start to last finish fell from 25.30s
to 24.83s. A full comparison that failed audit formatting was discarded.

| Local check | Worker indices |    Main | Full gate |
| ----------- | -------------: | ------: | --------: |
| Original    |             13 | 31.331s |     39.8s |
| Native only |             12 | 30.632s |     38.7s |
| Original    |             13 | 29.893s |     37.7s |
| Native only |             12 | 29.878s |     37.5s |

All four gates passed with identical browser identities and skips. Keep
the native scope because it matches where the option works and removes
a cold load. The last main difference was only 15ms. We cannot assign
a reliable wall time saving to the change.

### Where the last workers finish

In both focused samples, all three upgrade files finished last. Even a
zero-cost pages file would buy at most 0.29s and 1.39s respectively if
the other files finished at the same times. In the four full checks the
gap between the last two observed attempts was under one second each.
Attempt timestamps exclude worker cleanup.

Splitting pinned imports from publisher pages would race the resets of
`pages-mode` and `pages-transfers`. Package and history cases likewise
share module faults and logs. Deployment cases share pipeline status or
release withdrawal state. Directory images have separate state but their
file already finished before both other upgrade files in the focused runs.
Leave these groups together. Revisit if a single file repeatedly holds
up the gate or fixture ownership changes.

### Fresh sessions with warm scripts

The OIDC worker was already loading the [module helper](../../e2e/dashboard-modules.ts)
for two public Update activity cases. The other eleven cases used a
[different dashboard setup](../../e2e/oidc-session.spec.ts#L56). They need
browser navigation, cookies, focus and frame behavior. They have no need
to fetch fresh copies of the same immutable public scripts on each redirect.

One-worker Docker runs with reuse off, on and off again took 13.6s, 9.3s
and 12.2s for the same 13 titles. Summed setup was 7.06s, 4.06s and
6.25s. The restored run passed in 21.3s under much higher machine load.
The elapsed benefit remains uncertain. A temporary probe verified 13
different contexts with no initial provider cookies, 40 retained scripts,
960 hits and 48 live fallbacks. Clearing the provider cookie on logout
failed only the sign-out cookie assertion. No provider traffic is cached.

Keep the two-line opt-in. The OIDC file finished before the upgrade files
in all four preceding checks, so even a faster focused run may leave the
developer waiting just as long for the full gate.

## Upgrade fixture review

The three late files exercise real publisher boundaries. Optimize the
setup within each boundary before changing the schedule. A Playwright
route disables normal browser HTTP caching, even if it matches only
dashboard scripts. Keep cache and revalidation journeys unmodified by
any replay helper.

1. [DASH-113](../work/archived/DASH-113-cold-upgrade.md) checks cold privacy across real upgrades.
2. [DASH-114](../work/archived/DASH-114-avatar-withdrawal.md) follows one avatar through withdrawal.
3. [DASH-115](../work/archived/DASH-115-routed-widget-assets.md) measures dashboard asset reuse in tests that already route requests.

### One cold load per upgrade

The second release already starts cold before upgrading to the third.
The two upgrade rows now seed a publisher cookie and verify the publisher
saw no cookie, authorization or referrer on either load. Each cold load
still needs four successful transfers. The upgraded reading still needs
the expected entry, runtime, policy and summary transfers, including
two zero-byte 304s. No routes were added.

A synthetic cookie on the cold second entry failed the cold assertion.
A synthetic referrer on a revalidated runtime failed the upgrade assertion.
The focused package file went from 18 passes in 8.7s to 17 in 8.0s.
That removes one launch. A single pair cannot establish the time saved.

### One avatar approval before withdrawal

The approval case loaded the same directory that withdrawal needed as
its starting state. The merged case waits for the directory reading and
visible avatar, then saves the request log before opening the board with
approval withdrawn. The snapshot must contain exactly one request for
`/avatar/7` with no private headers. The fallback must show Ada's initial
and leave that log unchanged.

A synthetic private-token header failed the snapshot assertion. One
attempt had a TLS error before Playwright started and was discarded.
The restored case took 593ms against 897ms combined. The file went from
21 passes in 8.9s to 20 in 8.5s. Redirect and image permission refusals
still start independently.

### The route that matched nothing

Seven examples already intercepted requests. Four serve the directory
module, three supply a specific history panel. We reused the existing
immutable module helper at these two setup points only. A separate probe
observed two cold loads, 40 retained modules per worker and 200 hits on
main-frame esm.sh scripts. Injecting Authorization into the redirected
avatar request still failed its private header assertion.

| Two workers, same seven cases | Live | Reuse | Sum of five warm cases, live → reuse |
| ----------------------------- | ---: | ----: | -----------------------------------: |
| Pair 1                        | 2.2s |  1.9s |                      2.156s → 1.580s |
| Pair 2                        | 2.5s |  2.5s |                      2.376s → 2.092s |
| Pair 3                        | 2.2s |  1.9s |                      2.080s → 1.552s |

The first two columns include both cold cases. Their variation erased
the warm benefit in one pair. Keep the narrow opt-ins for the consistent
reduction in repeated work. No claim about whole-gate savings.

As a control, registering a route for `https://unused.invalid/**` in the
two package upgrade examples broke both assertions for two zero-byte
304 responses. Removing it restored both upgrades and the neighboring
history revalidation. The scope of routing matters even when the URL
pattern matches nothing.

## Local verification architecture review

What would we run for a local commit if we started with the failures a
release must catch? Treat the scripts, process boundaries and lifetimes
as choices. Keep the complete gate and the evidence it owes developers.

Start with [DASH-116](../work/archived/DASH-116-verification-architecture.md).
Draw the proposed flow from the evidence first. Have a second reviewer
challenge it with failures the current gate catches. Compare both designs
against the existing flow and name the code that could go away.

At 0115acb the gate took 41.5s. The 2.1s package build preceded 39.4s
of browser work. Published checks took 29.1s and container checks took
14.1s concurrently. Within browser work, the 5.3s consumer setup and
17.8s installed run fit inside the longer dashboard branch. A shorter
install could save work without shortening the wait. These figures are
one observation, not a forecast.

### Candidate experiments

| First question                                                                                      | What we know                                                                                                | What could change the order                                                                                        |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [DASH-117 · Which artifacts are identical?](../work/archived/DASH-117-verification-packages.md)     | Three callers ask the same helper for client, AWS and tools archives. OIDC reads only the client.           | A common prerequisite could delay main Playwright more than it saves. Measure when each artifact is needed.        |
| [DASH-118 · What needs a fresh environment?](../work/archived/DASH-118-verification-environment.md) | Two image builds use different arguments. Docker can reuse layers. Authentication already overlaps Compose. | Move this first if fresh provisioning dominates the wait and a smaller owner can retain the same trust boundaries. |
| [DASH-119 · Who owns a scenario's state?](../work/archived/DASH-119-verification-fixtures.md)       | Shared publisher modes and logs constrain scheduling. The last two files often finish close together.       | Move this first if changing ownership can eliminate a launch or simplify the fixture itself.                       |

These are alternatives. Run one experiment at a time and revisit the
others after each result. Keep clean-runner timing on DASH-92 and the
panel layout decision on DASH-98.

### How to judge a pilot

- Capture the workload before editing. Include nested runs, identities and
  skips. For a moved check, demonstrate that its new owner catches the
  original fault. Preserve standalone focused commands and failure reports.
- Compare repeated local checks at the same worker ceiling and browser
  mode. Alternate versions. Separate warm edits, cold starts and machine
  load. Use isolated temporary inputs for cold trials. Keep user caches intact.
- Measure elapsed time, duplicated work and lifecycle complexity separately.
  Aim for repeatable checks below 40s, with 35s a stretch. Record regressions
  and the cost of setup, invalidation, interruption and cleanup.
- Prefer deletion. Keep a change only with equivalent evidence and a
  repeatable local gain or a concrete simplification worth its costs.
  Remove temporary probes and rejected pilots. Run `npm run check`
  on the retained tree. Record the decision here and update the case
  study when a result changes how we review tests.

### When sharing added a wait

The [failure map](../work/evidence/DASH-116-verification-architecture.md)
led two reviewers to the same pilot. The installed project and two OIDC
examples consume real release archives. Could we prepare them once while
authentication and Compose start?

A temporary probe in the second original run saw four calls to `pack`.
Each staged three packages and ran npm pack three times. Installation
spent 4.46s packing and 1.26s in npm install. The published checks spent
4.36s packing and another 2.37s on a distinct snapshot. The OIDC worker
started packing 36.4s after the installer did. It spent 2.08s packing
and 11ms extracting widgets. These calls sit outside the individual
Testmints scenarios.

The pilot gave the browser runner one disposable archive directory and
joined asynchronous packing with authentication and Compose. Installation
and OIDC kept private writable directories. Filtered runs still packed
lazily. Publication stayed independent. We simplified the startup branch
before the second pilot run without changing the full gate's dependencies.

| Local gate in order | Total  | Published | Main Playwright | Auth / Compose | Shared pack | Wait added before dashboard |
| ------------------- | ------ | --------- | --------------- | -------------- | ----------- | --------------------------- |
| Original            | 93.9s  | 58.3s     | 80.2s           | 6.0 / 5.4s     | —           | —                           |
| Pilot               | 45.6s  | 32.0s     | 36.6s           | 3.7 / 3.6s     | 4.1s        | 0.4s                        |
| Original with probe | 56.9s  | 35.9s     | 47.3s           | 4.3 / 3.7s     | —           | —                           |
| Pilot               | 139.5s | 117.8s    | 117.9s          | 9.4 / 4.4s     | 11.7s       | 2.3s                        |

The last column measures the gap from the later prerequisite finishing
to pack completion on the same clock. It does not estimate total time
saved or lost. All four used Docker and the same five plus one workers.
JUnit names and skips matched across 1,303 Vitest, 220 main and 22
installed cases. Both browser suites passed without skips. Separate
verbose published runs matched all 22 nested titles and passed packaged
configuration. Full gates retain only the published stage outcome.

An invalid version stopped the producer before either suite ran and
Compose removed both containers and the network. Producing 9.8.8 instead
of 9.8.7 failed the installed manifest assertion. A focused rebuild with
`npm run test:browser -- oidc-session -g "the packaged"` passed both cases.
Each trial started with fresh archive, extraction and offline cache
directories. The checkout and Docker caches stayed warm. These local
runs under varying load cannot establish cold-host performance.

**Remove the pilot.** Saving three npm invocations added a prerequisite
for every dashboard scenario and a second way to obtain the client.
Neither a repeatable local win nor simpler ownership emerged. Keep
Docker layer reuse and the current publisher groups for the reasons in
[the comparison](../work/evidence/DASH-116-verification-architecture.md#ranked-alternatives).
No new runner, persistent cache or service survives the experiment.

### Quiet local follow-up

[DASH-120](../work/archived/DASH-120-quiet-machine.md) reserves a quiet
session for five baseline checks, then worker allocation and script reuse
comparisons if the measurements are stable enough.

## What kept rendering after a build finished?

1. [DASH-121](../work/archived/DASH-121-load-sensitivity.md) ranks the saved cases.
2. [DASH-122](../work/archived/DASH-122-browser-work.md) measures selected browser work.
3. [DASH-123](../work/archived/DASH-123-work-ownership.md) separates the observation from the application.
4. [DASH-124](../work/archived/DASH-124-inactive-pipeline.md) tests the clock fix.

### Screening the four loaded runs

The [inventory](../work/evidence/DASH-121-browser-load.csv) matches all
220 main and 22 installed JUnit cases by suite, file and title. The
columns 116a, 117a, 116b and 117b follow the [archive trial](#when-sharing-added-a-wait)
in order. Main medians were 1315, 595, 769 and 1790ms. Installed medians
were 1801.5, 1043, 1050 and 2724.5ms. Divide each duration by its own
suite median, then take the first matching rule using unrounded values.

| Screen                   | Cases | Rule                                                                    |
| ------------------------ | ----: | ----------------------------------------------------------------------- |
| Load-sensitive candidate |     7 | Both 116a minus 116b and 117b minus 117a rose by at least half a median |
| Consistently expensive   |    41 | At least 1.5 medians in three or more runs                              |
| Erratic                  |    15 | Range of at least one median                                            |
| Consistently cheap       |    82 | Below the median every time                                             |
| Ordinary                 |    97 | Remaining cases                                                         |

Pairing the two original runs and the two pilots controls for archive
strategy. The larger median identifies the slower run in each pair.
Worker starts, scheduling and time-local pressure could explain some
differences. Four samples cannot establish sensitivity to CPU load.
Four of the seven leads shared one animation file. The installed bearer
removal case also stood out. Its saved setup took 1404, 299, 297 and
1779ms. Historical main phase files were unavailable.

### Counting work on the animation board

The next available main recording put 2197ms of the geometry case's
2723ms in verification. Two temporary one-worker Docker runs of five
[animation cases](../../e2e/running-animations.spec.ts) on the built
client measured Testmints phases, Playwright API and selected locator
assertion steps, page requests, Chromium layout and style recalculation
counts and React root commits through a temporary DevTools hook.

| Case                                 | Requests | Steps | Layouts | Style recalculations | React commits |
| ------------------------------------ | -------: | ----: | ------: | -------------------: | ------------: |
| Panel-scale geometry                 |       57 |    36 |     108 |              168–178 |       149–151 |
| Same board, resize and reduce motion |       57 |    19 |   37–53 |              126–136 |         70–82 |
| Medium signal demo                   |       47 |     7 |     5–6 |                  8–9 |             8 |
| Portrait demo                        |       47 |     7 |       5 |                 9–10 |           6–8 |
| Cancel glide                         |       49 | 16–17 |      10 |                19–29 |         15–23 |

The geometry case verified for 790 and 861ms. A 12-frame observation of
ground travel took 232ms in the first probe. The test genuinely needs
rendered movement. The steps include fixture activity and do not count
wire messages. Longer observations also allow more frames and commits.
Keep that test intact while testing the clock independently.

### One second without test actions

[GitHub Actions](../../packages/server/src/adapters/github-actions.ts),
GitLab and Azure use [disclosedRunStart](../../packages/server/src/adapters/run-precedence.ts).
A finished build can have a start time. The pipeline used that fact to
enable a 20ms progress clock even when it drew no progress.

A temporary spec used the ten-panel fixture at 1440 × 900 with controlled
readings. After each status appeared and eight frames elapsed, a page
callback counted React root commits over the next second, ending on a
frame (1000–1019ms). We used the same observer in each fresh context and
kept the built client, real CSS and browser clock. Each cell lists two
samples. React can batch multiple timer callbacks into one commit.

| Reading on all ten panels      | Original |    Fixed |
| ------------------------------ | -------: | -------: |
| Failed with start timestamp    | 152, 152 |     0, 0 |
| Running with animation off     | 150, 150 |     0, 0 |
| Failed without start timestamp |     0, 0 |     0, 0 |
| Running with animations        | 142, 163 | 185, 188 |

The higher active counts prompted four more active samples on the fixed
build (139, 178, 158, 141). Active rendering remains variable and costly.
These short samples establish neither an active improvement nor a stable
regression. They do show the idle work disappears without freezing the
active control. No CPU, battery or full-gate savings extrapolated.

Stopping the timer alone left relative ages stale. The new
[panel tests](../../packages/client/test/PipelinePanel.test.tsx#L334)
advance from two seconds before an age change to one second before,
then cross it. The original produced an unexpected React commit in the
first interval. The partial fix missed the second. The shared age label
and GitHub check events now schedule their own minute changes relative
to each timestamp. This also keeps other panels using the label current
between polls. The progress clock reads time on render so the first
visible update after idle cannot reuse a previous run's clock sample.
The 20ms cadence for active animations and upstream polling rules stay
unchanged. All temporary browser probes were removed.

## Who owns time on the dashboard?

1. [DASH-125 · Count active panel work](../work/archived/DASH-125-motion-cost.md)
2. [DASH-126 · Update capped and unknown progress at elapsed seconds](../work/archived/DASH-126-progress-cadence.md)
3. [DASH-127 · Keep animation ticks inside the running treatment](../work/archived/DASH-127-progress-ownership.md)
4. [DASH-128 · Try browser interpolation on a running field](../work/archived/DASH-128-native-progress.md)

### Which updates actually change a panel?

At 4a054eb, a temporary single-worker Playwright spec used the built client
with controlled readings, a common start 121 seconds earlier and estimates
of 300 seconds, 60 seconds or none. At 1440 × 900 our small panel showed
only icons. We discarded that comparison and checked visibility at 2560 ×
1440. The three-check panel showed all three reports beside the animation.
One and four panels used six columns each. Ten used two columns each.

After eight frames, a temporary React DevTools hook counted root commits,
a MutationObserver counted DOM deliveries and style attribute changes,
and Chromium counters supplied layout and style recalculation counts.
Samples ended on a frame after one second (1001–1023ms). Frames count
animation callbacks, with no claim about smoothness on a quiet machine.

| Panels and treatment                | Commits | DOM batches | Style writes | Layouts | Style recalculations | Frames |
| ----------------------------------- | ------: | ----------: | -----------: | ------: | -------------------: | -----: |
| 1 bloom                             |      51 |          51 |           51 |      52 |                  104 |     61 |
| 4 bloom                             |     116 |         116 |          196 |      53 |                  108 |     51 |
| 10 bloom                            |     184 |         184 |          501 |       2 |                   73 |     61 |
| 4 bloom, unknown estimate           |     100 |           2 |            0 |       1 |                   65 |     61 |
| 4 bloom, overdue                    |     125 |           2 |            0 |       1 |                   66 |     62 |
| 4 bloom, three checks each          |     101 |         101 |          204 |      36 |                   74 |     34 |
| 4 bloom, reduced motion             |     100 |         100 |          200 |      58 |                   62 |     59 |
| 4 flight                            |      50 |          50 |          800 |       1 |                   67 |     61 |
| 4 signal                            |     126 |         126 |          408 |      51 |                  109 |     50 |
| 4 weather                           |      78 |          78 |          204 |       2 |                   41 |     34 |
| 4 bloom, three checks each, unknown |     102 |           2 |            0 |       2 |                   38 |     36 |

In a separate component probe we advanced 50 individual 20ms ticks.
Status and age each rendered 50 times on one bloom panel even when its
markup changed once. Animation off gave zero. The visual clock was
running at the same rate whether progress was fixed or advancing.

With [adaptive timing](../../packages/client/src/running-timing.ts),
the four-panel unknown, overdue and unknown-with-checks samples dropped
to 2, 1 and 1 root commits. Each still changed eight text nodes, the
compact and full readout on every panel. Advancing progress with checks
still made 202 style writes. The focused test started at 2250ms elapsed.
The old clock reported 2999ms both before and at the next second. The
new clock held 2250ms then reported 3000ms. Disabling the cadence switch
on an extended estimate left progress at 75% instead of 76%.

### How much work hides inside a commit?

A [component test](../../packages/client/test/PipelinePanel.test.tsx#L176)
advanced 100ms with a real Gradle report on screen. In both Bloom and
Signal Field, React batched the ticks and rendered the report twice
including mount. After moving the clock to the
[running treatment](../../packages/client/src/RunningTreatment.tsx),
progress advanced with one report render total. The panel and demo pass
the run timestamps down. Field text wakes at elapsed seconds and when
the estimate is exceeded. Removing that second condition left a 1550ms
estimate looking current at 1551ms.

Four unknown, overdue or unknown-with-checks Bloom panels each cost one
root commit per sample with eight text changes. Four advancing panels
with checks still produced 211 style writes in 1054ms. We reduced the
work inside a commit. Counting root commits alone would miss that change.

### Can the browser own progress?

A disposable Bloom prototype animated a registered percentage with the
Web Animations API. Its delay came from the run start. Changing the
estimate recreated the animation. We repeated the same Chromium probe
against the isolated React implementation, measuring frontier width to
rule out a stationary bar. Both screenshots showed the branch, elapsed
time and all three reports. These are single loaded-machine samples.

| Four Bloom panels | React commits / style writes / layouts | Native commits / style writes / layouts |
| ----------------- | -------------------------------------: | --------------------------------------: |
| Regular           |                          88 / 205 / 57 |                              1 / 0 / 45 |
| Three checks each |                         118 / 200 / 35 |                              2 / 0 / 30 |
| Reduced motion    |                         150 / 201 / 64 |                              2 / 0 / 60 |

All six windows lasted 1003–1027ms and changed eight text nodes each.
Zero inline writes still left layout work. Reduced motion removed the
marker animation while the frontier kept advancing. In a separate
one-panel run, doubling the estimate from five to ten minutes moved
both frontiers from roughly 41% to 21%. Pausing froze the marker while
elapsed progress continued.

Then we advanced only the page wall clock by 60 seconds. Both readouts
said 3:06 of 10:00. The React frontier showed 31.01%, the native one
21.01%. The same estimate kept arriving every second. The animation
timeline had no reason to correct itself. This simulates clock divergence,
not a physical sleep or background-tab test.

We removed the prototype and probes. A future trial should resynchronize
with the run timestamp on drift and resume, preserve marker phase, and
check the overdue transition. This trial measured estimated progress
only. It establishes neither equivalent behavior nor a local speedup.

### Next phase for Bloom

Run these sequentially. Each can finish with a useful negative result.

1. [DASH-129 · Reconcile progress with elapsed time](../work/archived/DASH-129-bloom-reconciliation.md).
   Reproduce the ten-point error first. Decide whether browser interpolation
   can preserve the timestamp contract without constant correction.
2. [DASH-130 · Reduce layout work](../work/archived/DASH-130-bloom-layout.md).
   Investigate the width and position updates independently of clock choice.

For both trials use the existing single-worker browser run and the
[original fixture](#which-updates-actually-change-a-panel). Alternate
baseline and candidate on the same machine. Start with four advancing
Bloom panels showing three checks each. Repeat with plain panels and
reduced motion separately. Confirm visible movement, elapsed text changes
and the intended reports before comparing work over equal windows.
Record window duration, frames, commits, style writes, style recalculations
and layouts. Compare repeated samples and explain variation. Keep temporary
instrumentation out of normal runs. Reserve local wall-time claims for
[quiet measurements](../work/archived/DASH-120-quiet-machine.md).

Stop at Bloom. Before extending either change, identify another treatment
with the same measured cost and compatible timing and geometry.

### What happens when the clocks disagree?

We repeated the trial on 0085786. The disposable version let a browser
animation run freely. A simulated wall-clock change put the elapsed text
at 3:06 of 10:00 while the frontier was at 21.33%. With reconciliation
the same trial reached 31.00%. Reversing the jump and dispatching a
visibility change returned it to 21.01%. This exercised the event handler.
Physical suspension and actual tab throttling remain unverified.

The field and readout independently use the existing seconds schedule.
On each field update the client compares animation time with elapsed
wall time. Observed frame offsets reached 62ms, so the trial allowed
100ms before seeking. No corrective seeks occurred during the second
set of ordinary four-panel samples. This tolerance is a rendering choice,
not a guarantee about the machine clock.

Two alternating rounds on Chromium, about one second per cell, gave
these ranges. Each sample updated eight text nodes and advanced the
frontier. The second round also observed writes to animation time.

| Four panels       | React commits before → after | Inline writes before → after | Layouts before → after |
| ----------------- | ---------------------------- | ---------------------------- | ---------------------- |
| Plain             | 98–101 → 3                   | 201–203 → 0                  | 60–62 → 61–62          |
| Three checks each | 134–136 → 2                  | 202–204 → 0                  | 37–43 → 42–43          |
| Reduced motion    | 102–103 → 2                  | 201–202 → 0                  | 60–63 → 60–62          |

Identical polls preserved the same animation. Doubling the estimate put
the frontier at 20.69% and canceled the previous interpolation while
retaining the marker phase. Live reduced motion stopped that marker.
The field capped at the estimate, restarted for a replacement run and
dropped interpolation when the estimate disappeared. A paused marker still
allowed elapsed progress to advance. Layout remained a separate cost.

### Which part of Bloom forces layout?

At 9875382 we held the frontier width fixed and observed 62 layouts.
Holding only marker positions fixed also gave 62. Holding both fixed
gave one. These stationary controls identify the cause. We excluded them
from the moving comparisons.

The fill now scales from the left. The one-pixel edge translates
separately to keep its weight. Each anchor translates across its own
inset lane while the marker body continues its independent reversal.
Only Bloom changed. The existing narrow treatment retains its fixed strip.

With native timing held constant, two alternating Chromium rounds gave
the following before → after counts over 1001–1019ms. Paint counts are
trace events, which can include several events per frame.

| Four panels       | Layouts   | Paint events       | Style recalculations | Frame callbacks |
| ----------------- | --------- | ------------------ | -------------------- | --------------- |
| Plain             | 63–64 → 1 | 1306–1310 → 96–101 | 62 → 65–66           | 61 → 61         |
| Three checks each | 43–44 → 1 | 886–907 → 89–94    | 42–43 → 37–44        | 42–43 → 33–40   |
| Reduced motion    | 62 → 1    | 1285 → 97–98       | 61 → 62–65           | 61 → 58–61      |

All moving samples advanced progress with zero inline writes and eight
text changes. In round two, drawing layers stayed at 34, 38 and 22
respectively. Summed layer area increased by at most 0.2%. That is a
geometry check, not a GPU memory measurement. Style updates still ran
roughly once per frame. The loaded machine delivered fewer frames in
some samples. The evidence supports less layout and paint work. Overall
frame rate, CPU and local check time remain open questions.

We pinned only the visual animation at 5%, 50% and 100% for matched
screenshots. The 1038px field and its 892.69px lane matched the original
positions within 0.01px. The 510px field kept its 7.16px strip. We also
reviewed the moving field with three reports. Offsetting an anchor by
50px made the clock regression report 35.72% against 31.05%.

One temporary replacement-run check raced the five-second completion
poll with a five-second assertion timeout. We set the fixture's completion
poll to one second like its running poll and awaited the replacement
estimate before measuring. The run restarted near 10%, resizing kept the
same marker animation and removing the estimate returned the field to
indeterminate. Production polling was unchanged. All probes were removed.

## Which preparation cost repeated on CI?

December 22, 2026 · Compose took most of the preparation time on both
clean runners. The [first timed check](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51156221545)
and the [dependency update](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51179683034)
matched by JUnit class, name, multiplicity and outcome across 1,302 Vitest,
24 installed and 222 main cases. Both exercised packaged Auth0 admission.
We excluded the [intervening push](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51179104290)
because that case skipped despite a successful setup step.

| Elapsed              | 946f993 | d42245d |
| -------------------- | ------: | ------: |
| Auth0                |   12.1s |    2.6s |
| Compose              |   51.2s |   67.9s |
| Consumer setup       |    2.9s |    3.7s |
| Installed Playwright |   23.7s |   25.4s |
| Dashboard setup      |    1.5s |    1.6s |
| Main Playwright      |   80.5s |   94.9s |
| Unattributed         |    1.3s |    1.3s |
| Browser stage        |  173.2s |  197.3s |
| Full check           |  178.1s |  204.8s |

The [later check](https://github.com/robertfmurdock/ze-great-dashboard/actions/runs/51190750322)
ran the token case and overlapped all 1.8s of Auth0 setup with 47.3s of
Compose. Only 0.9s of its 127.8s browser stage remained unattributed.
Its 1,316 Vitest, 22 installed and 221 main cases differ from the pair
above, so the elapsed change cannot establish savings from overlap.

Leave caching and admission alone. The Compose timer covers image retrieval
when needed, startup, readiness and endpoint discovery together. If the wait
warrants further investigation, distinguish those costs on clean runners
before choosing a remedy. Dependency and runner differences prevent attributing
the slowdown to a specific change.

## 2026-12-22 — DASH-120 warm-up under load

Exclude the 44.2s warm-up at `169cfb96` from both target counts. On a
12-core M2 Pro (Mac14,10, AC, low power off), IDEA, Codex, Spotlight
and the VM together used about four cores before the run and 4.5 afterward.
Four one-second CPU samples after the gate showed 48–63% idle. With no
quiet samples, the frequency below 40s or 35s remains unknown.

The unchanged local `npm run check` passed. Package build took 2.1s,
then browsers finished last at 42.1s against 28.2s for published packages.
Docker and retain-on-failure tracing stayed enabled. Headless Playwright
ran five main workers plus one installed. Main took 35.1s and finished
14.9s after installed (17.4s). Within main, Testmints recorded 12 distinct
worker indices across 230 attempts. The last two workers' final attempt
ends were 3.0s apart. These events bound test activity, not process startup
or exit. Summed setup was 55.0s main and 5.6s installed, overlapping
across workers.

Saved the summary, JUnit and phase reports privately. All 1,334 Vitest,
230 main and 22 installed cases passed without skips. The summary lacks
nested identities. Before cleanup, a hard link to the runner's temporary
`8-published-packages.log` preserved all 22 passing nested titles and the
packaged configuration success. Repeat that capture for each comparison.
The documentation check (42.7s) matched all three JUnit case lists and
skips plus the nested titles. Neither run qualifies for the quiet series.
Without evidence of repeated packing delays or a stable baseline, leave
archive sharing and worker defaults unchanged.

## 2026-12-22 — Five warm checks and a worker comparison

On `833acb76` the default missed both targets in all five baseline runs.
After applications closed, CPU idle sampled 65%, then 79% three times
before warm-up. Codex and Spotlight remained active. Treat this as a
quieter developer session, not an idle host. Same 12-core M2 Pro, AC,
low power off, warm caches, Docker, headless Chromium, integrations,
isolation and retain-on-failure tracing. One full check at a time.
Exclude the separate 41.736s warm-up.

| Baseline (seconds) |   Gate | Browser stage |   Main | Installed | Published |
| ------------------ | -----: | ------------: | -----: | --------: | --------: |
| 1                  | 41.137 |        39.374 | 31.659 |    16.214 |    26.639 |
| 2                  | 40.912 |        39.084 | 32.373 |    16.296 |    26.349 |
| 3                  | 41.315 |        39.506 | 33.097 |    16.217 |    26.733 |
| 4                  | 41.029 |        39.149 | 32.738 |    16.243 |    26.582 |
| 5                  | 41.266 |        39.416 | 33.014 |    16.997 |    27.276 |

Median 41.137s, range 40.912–41.315s. Browsers always finished last.
Main finished 12.87–13.68s after installed. Five concurrent main slots
used 12 worker indices per run. The last two workers' final Testmints
attempts ended 2.37–3.39s apart. Setup summed to 50.58–51.24s main and
5.21–5.41s installed. These sums include concurrent work.

Changed only the runner's local worker budget, reserving one installed
slot. In order, 5, 8, 3, 6 and 4 total workers took 41.591, 38.386,
58.532, 41.529 and 48.501s. Exclude an earlier 46.339s four-worker
attempt because a log discovery race restored the source mid-run.

| Pair in order | Eight first | Six second |  Saved |
| ------------- | ----------: | ---------: | -----: |
| 1             |     38.842s |    39.786s | 0.944s |
| 2             |     37.133s |    40.209s | 3.076s |
| 3             |     37.094s |    39.897s | 2.803s |

Eight beat 40s in 3/3 pairs (median 37.133s), six in 2/3 (median
39.897s). Neither beat 35s. Every paired saving exceeded the 0.403s
baseline spread, though later controls also ran faster and eight always
went first. Eight shortened the main tail to 1.01–1.20s from 2.62–3.04s
and left 6.82–7.33s after installed. It cost another main worker start
(13 vs 12), more summed main setup (62–63s vs 49–50s), slower installed
checks (18.2–18.7s vs 15.9–16.2s) and slower publishing checks
(27.5–29.1s vs 25.7s). A repeatable local gain here gives no basis
for changing defaults across machines or CI.

Compared each run to warm-up using private summaries, phase reports,
JUnit names and skips, plus browser and nested published logs. All passed
with the same 1,334 Vitest, 230 main, 22 installed and 22 nested cases,
zero skips and packaged configuration success. Browser logs confirmed
the allocation. Real cache and revalidation tests stayed in place.
Published checks always finished before browsers. The ledger cannot
isolate packing stalls inside workers, and there was no evidence of
repeated packing delays to justify reopening archive sharing.

### Local default after review

RoB approved eight total workers for local full checks on machines with
12 logical CPUs. This extends the M2 Pro result to other machines with
that CPU count. Their performance under normal development load remains
unmeasured. Keep one installed worker, leaving seven for main. Other CPU
counts, CI and standalone commands retain their previous behavior.

## December 26 verification review

The [initial CI audit](test-architecture-log.md#2026-12-22--test-cost-audit)
found that only 35.5s of an 81.2s increase was in main Playwright.
That led to separate preparation and installed timings. The
[boundary review](#integrated-comparison) moved five remote cases to Vitest
and kept a positive control at exactly 64 KiB. The
[touch example](../testmints-case-study.md) saved 74% of focused setup by
advancing a poll after the first reading. The screenshots explained little.
The same investigation exposed rendering work after a build finished.
[Sharing archives](#when-sharing-added-a-wait) made unrelated tests wait,
so keep preparation close to its first use. In the
[warm local comparison](#2026-12-22--five-warm-checks-and-a-worker-comparison)
eight workers beat six in three pairs despite higher summed setup.
That result belongs to the tested machine and workload.

The saved December 26 local check ending around 20:49 UTC took 65.1s.
The browser stage took 63.0s, with 230 main cases in 52.9s overlapping
23 installed in 36.1s. This is a different sample from
[DASH-137](../work/archived/DASH-137-test-setup-reuse.md). Neither the
difference nor comparison with the warm runs establishes a regression.

I used the local Testmints JS checkout at f680416 to summarize the pinned
0.0.13 producer's main Playwright attachments. Decode each NDJSON line
under `check-results/playwright-artifacts` and pass the combined events to
[summarizeRun](https://github.com/robertfmurdock/testmints-js/blob/f680416/src/run-summary.ts).
All 230 unique passed attempts matched JUnit by file and full title after
normalizing separators. Each had four phases and there were no reader
diagnostics. Across workers setup summed to 120.3s, exercise 71.1s,
verification 57.3s and teardown 0.3s. Old streams lack
resource acquisition and shared preparation breakdown.

1. [DASH-138](../work/archived/DASH-138-running-field-order.md) addresses
   the clearest gap first. The longest verification (3.14s) checks many
   fields but never compares paint order. That duration covers the whole
   scenario's verification. It cannot price the two layering assertions.
2. [DASH-139](../work/archived/DASH-139-checks-fit.md) tests whether the
   three-row checks can prove simultaneous fit. Verification took 2.08s
   at 2560px and 1.65s at 1366px. Separate browser calls are a candidate
   cost. The phase includes waiting for rendering too.

These are test hypotheses, with no observed product failure. Keep setup
reuse on DASH-137. Security isolation and focus restoration were already
on its list and took 2.21s and 2.00s of setup here. No new runner or
worker change follows from this sample.

## Which setup earned its cost?

December 26, 2026 · [DASH-137](../work/archived/DASH-137-test-setup-reuse.md)
at d533e65. The best return was a stronger example on an existing board.
The most promising repeated preparation outside the timed phases proved
dispensable, but removing it did not reliably shorten the gate.

### Ranked decisions

1. **Fix the starting state for keyboard detail.**
   [DASH-140](../work/archived/DASH-140-keyboard-after-resize.md) follows
   [DASH-14's independent plain text](../work/archived/DASH-14-contributors-showcase.md#test-walkthrough).
   The existing test passed, yet a temporary check in verify saw a viewport
   height of 720 before and after resizing and one frame still present.
   Desktop Chrome already starts at 1280×720. A 4×4 panel at that size,
   shrinking to 1280×480 and awaiting detachment before Enter, gave
   720 → 480 and zero frames. The complete 90-character co-author and
   failed-run checks passed. Keep the independent resize action in its
   own scenario. This is a gap in the test, with no observed product failure.
2. **Keep the release archive local to its consumer.** Three identical
   [pack calls](../../scripts/published/fixtures.mjs#L15) each produce
   client, AWS and tools together. The installed project uses client and
   tools. The OIDC worker extracts client widgets for two examples.
   Published checks use the release set plus a separate snapshot pack.
   The publisher requires all three outputs, so a selective mode would
   add a release interface. The trial below removed three npm invocations
   without making the last browser work reliably finish earlier.
3. **Keep fresh modal and contributor pages.** In the first control,
   [four dialog tests](../../e2e/oidc-session.spec.ts#L338) summed to
   2.49s of setup. Narrow focus and scroll attempts change the preconditions
   for Escape on a newly opened desktop dialog. Sharing would drop a
   viewport or introduce a resize between actions. In a focused 8.5s
   one-worker OIDC run, 11 fresh authenticated-fixture contexts started
   without provider cookies. Their 26 document reads summed to 55ms and
   52 local JS/CSS fetches to 102ms at the request helper. Keep live
   responses. These sums exclude browser parsing and rendering.

   [Contributors](../../e2e/contributors.spec.ts#L22) used 29 boards in
   29 cases (6.82s setup, 4.85s exercise, 4.48s verify summed in the first
   control). Each builds an in-process app for a real projection and
   reading binding, then loads one page. Denial, withdrawal and isolation
   need uncontaminated request logs and origins. Refresh examples need
   their own previous reading. Fit, scrolling, keyboard and reduced motion
   primarily need real layout and input, but also depend on the slot
   receiving space from its parent. Reuse the same fixture code and
   packaged server. Sharing the live page could carry scroll, media or
   focus state forward. No timing here isolates app construction.
4. **Keep grid checks out of the published starter.** The [eight previews](../../examples/widget-test/dashboard.mjs#L33)
   each start an in-process host. Four are starter examples and four are
   contract tests. The two [grid cases](../../scripts/widget-install/contracts.spec.mjs#L73)
   use the same sizes as compact and wide and totaled 1.26s across
   phases in the first control. Both readings could fit at the wrong
   width. Moving viewport ratios into the copied example would make
   publishers maintain dashboard geometry to demonstrate queue text.
5. **Keep service and issuer identities independent.** The remaining
   15 installed cases each attempt a [child launch](../../examples/widget-test/dashboard.mjs#L7).
   Three cover disposal or startup refusal. Twelve create a fresh
   [HTTPS fixture](../../scripts/widget-install/contracts.spec.mjs#L96),
   including two signed viewers. The key signs both the certificate and
   viewer tokens. Sharing it could let a stale verification key appear
   correct. Removing the CA must still prevent delivery before any
   request. No measurement isolated generation as a bottleneck and
   installed finished before main in every comparison.
6. **Keep CLI process evidence.** [Four AWS examples](../../packages/aws/test/cli-format.test.ts)
   invoked tsx five times (3.56s summed cases in the first control).
   The two guide formats share inputs but each owns its argument list
   and stdout. Shell-only handoff excludes extra output. Upgrade reads
   the file after exit. The template command overlaps the [packaged
template check](../../scripts/published/aws-cli.test.mjs#L46), which
   proves the shipped path. The source example additionally parses the
   remediation and safety note. Moving it would remove that evidence
   from the unit run for one process off the critical path.

### A late reader for the installed client

Unlike the [earlier trial](#when-sharing-added-a-wait), the temporary
browser runner created an empty private directory. After packing, the
installer copied the client there under a temporary name and renamed
it atomically. At first use the OIDC worker extracted an available
archive into its own directory or packed independently. No waiting.
The runner disposed of the directory after both children. Filtered runs
kept the independent path. The installed consumer still used a fresh
offline cache, install, three validator calls and one Playwright worker.

Local Docker checks alternated original and trial at seven main workers
plus one installed. Seconds below. Gap measures time from the previous
OIDC attempt ending to the first packaged example starting, including
other fixture work. Remaining measures from the final OIDC attempt to
the final main attempt. Neither includes worker shutdown.

| Run        |   Gate | Browser |   Main | Installed | Published | OIDC gap | Remaining |
| ---------- | -----: | ------: | -----: | --------: | --------: | -------: | --------: |
| Original 1 | 37.599 |  35.790 | 28.971 |    19.524 |    28.203 |    2.075 |     6.360 |
| Trial 1    | 36.202 |  34.425 | 27.626 |    19.125 |    25.850 |    0.062 |     6.735 |
| Original 2 | 43.079 |  41.316 | 33.809 |    23.807 |    30.539 |    2.273 |     5.722 |
| Trial 2    | 44.233 |  42.377 | 35.643 |    23.385 |    31.240 |    0.080 |     7.499 |

Both trials logged one handoff and one reuse. The gate finished 1.397s
earlier then 1.154s later. Load rose between pairs. Even published
checks varied more than the first saving. Exclude a formatting failure
and the separate fault run. No CI extrapolation. The two production
build modes, endpoint container (13.5–14.5s), Vitest (7.3–9.5s) and
packaged checks stayed independent. The [packaged runtime](../../scripts/test-packaged-configuration.mjs#L414)
already shares one extraction while starting separate processes for
12 malformed inputs, preview, stable and recovery. Only recovery needs
the same instance for both requests. A shared warm module could hide
a broken cold start.

Compared JUnit names and skips across 1,334 Vitest, 230 main and 23
installed cases. Matched all installed timing titles and 22 nested
published titles from temporary verbose logs, plus packaged configuration
success. No skips or changed assertions. The newer Testmints reader
found 230 distinct successful attempts with four phases from 13 producers
each time. Summed main setup was 63.1, 61.9, 78.7 and 79.3s respectively.
The avoided packing sits outside those phases. The first control's last
attempt was in [publisher pages](../../e2e/widget-upgrades-pages.spec.ts),
where fresh first requests distinguish success from refusal and a
pending resize cannot establish a cold laptop load.

Appending a space to the extracted release module without changing the
pin failed the TypeScript heading assertion in verify. Seven other main
browser cases and one installed case failed under heavy load. A focused
independent extraction reproduced the same heading failure alone while
the packaged head commit case passed. Restoring the bytes passed both.
The fault checks the consumed bytes, not handoff timing. No early-reader
race was forced. Keep the existing independent path and remove the
trial. Another process boundary and fallback are hard to justify for
work that already finished several seconds early.

## Which layer covers the status?

December 26, 2026 · [DASH-138](../work/archived/DASH-138-running-field-order.md).
A temporary opaque field background made the result visible. Raising
the field above the content hid the status in both large Bloom and
medium Weather. The old checks still passed with both fields raised
after removing the background. Neither the viewport intersection nor
the numeric content z-index changed.

The [new observation](../../e2e/running-animations.spec.ts#L333)
includes the normally click-through field in Chromium's hit stack.
Raising Bloom alone and Weather alone each returned field before status.
Forcing Weather to remain outside hit testing returned only status.
All three failed in verification. Changing the field and content indices
from 0 and 1 to 4 and 5 preserved order and passed.

Three alternating pairs of the focused example ran with one Docker
Chromium worker at 1440×900. Testmints verification took 572/565,
525/596 and 563/570ms (old/new). The temporary comparison kept the
old style read on both paths. These are whole verification times,
including animation sampling. The differences varied in direction.
The two extra browser calls buy a distinct failure check. No speedup
or precise overhead follows from this sample.

## Can all three check rows fit at once?

December 26, 2026 · [DASH-139](../work/archived/DASH-139-checks-fit.md).
At 1366px a temporary fault shifted either Gradle or Security scan
30px left into a clipping parent, swapping them every 360ms. One was
always clipped. Sequential viewport assertions passed. The
[grouped observation](../../e2e/github-checks.spec.ts#L752) failed in
verify with Security scan clipped on the left (ratio 0.769). At 2560px
moving only the browser report 12px up inside a clipping parent failed
both versions (ratio 0.718). The new failure named the report and its
top edge. Scaling Security scan to zero and duplicating the Gradle
identity independently failed the area and unique-match checks.

A temporary focused run used one Docker Chromium worker and a fresh
page per example. The original warmed both viewports. Then each version
ran at 1366 and 2560px in the order below. The runner took 25.0s.
Testmints recorded four phases for all 14 passing cases, no skips.
Each row sums the two widths in milliseconds, rounding after addition.

| Pair | Version  | Setup | Exercise | Verify | Teardown | Phase sum |
| ---- | -------- | ----: | -------: | -----: | -------: | --------: |
| 1    | Original |    54 |      628 |   1553 |        2 |      2237 |
| 1    | Grouped  |   238 |     1393 |   2432 |        7 |      4069 |
| 2    | Grouped  |    77 |      669 |    988 |        2 |      1736 |
| 2    | Original |    59 |      677 |   1415 |        1 |      2153 |
| 3    | Original |    65 |      681 |   1662 |        3 |      2410 |
| 3    | Grouped  |    85 |      762 |   1189 |        3 |      2039 |

Load changed sharply even within this run. The first grouped pair spent
more than twice as long navigating before any assertion changed. Treat
the timings as observations only. A full baseline passed all 230 main
cases but the installed anonymous-frame refusal timed out during
exercise. We discarded that run and stopped full timing comparisons
under load. Keep the grouped check for the fault it exposed. The final
review simplified the unique-match loop after timing.

## Keyboard detail after frame withdrawal

December 26, 2026 · [DASH-140](../work/archived/DASH-140-keyboard-after-resize.md).
Without shrinking the 4×4 panel's viewport, Enter still revealed the full
credit and the failed run remained visible. A temporary assertion in
verification caught one frame at Enter instead of zero. Shrinking to
1280×480 and awaiting detachment gave zero. The [keyboard example](../../e2e/contributors.spec.ts#L430)
keeps the wait and leaves the frame count to the adjacent resize test.

Omitting Enter left the exact paragraph hidden. Truncating only the
popover lines to 50 characters let Enter open the details with the
complete name still on the button. Verification failed because the
paragraph with the full 90-character name was missing. Both controls
reached verification with the full frame credit observed before resize.

## Installed resource measurements

December 26, 2026 · [DASH-141](../work/archived/DASH-141-resource-cost.md).
Testmints JS 0.0.13 lacked resource operations. The 0.0.20 Playwright
reporter needs its ES module export resolved before passing it to the
CLI. The existing launcher now reads one run per disposable project.
All 23 installed titles matched JUnit in the first local trial. The 12
scoped dashboards reported startup and shutdown. The 12 service rows
contained only cleanup because the fixture registered disposal after
creating the stack. That observation prompted including service creation
in the measured scope. Preview and explicit lifecycle tests stay separate.

Removing a dashboard release end from a copy of five real attempts made
the upstream reader report incomplete data. Removing just a setup phase
end left no reader diagnostic. The projection independently checks for all
four successful phases and refuses that sample. Recording failures have
no authority over test outcomes. The [comparison card](../work/archived/DASH-142-comparable-runs.md)
extends those checks to repeated runs.

A subsequent run passed all 23 installed cases and reported 12 acquired
and released dashboards and 12 acquired and released HTTPS services.
Dashboard startup summed to 20.11s and service preparation to 5.63s.
Shutdown summed to 0.18s and 0.12s respectively. These are measured
operations under heavy load. The whole gate failed a Bloom timing check
and an AWS CLI timeout. Exclude this run from performance comparisons.

## Comparing the same code with itself

December 26, 2026 · [DASH-142](../work/archived/DASH-142-comparable-runs.md).
One Docker Chromium worker ran the contributor keyboard example on
unchanged code in A, B, B, A order. All four attempts passed. Elapsed
milliseconds were 7716, 6541, 5728 and 4879. Testmints phase totals were
1683, 1865, 1664 and 1410. The comparison gave B minus A as −163ms
elapsed and +218ms summed work. The spread dwarfed the elapsed delta.
One-minute host load exceeded 320 throughout the sampled endpoints.
This validates the comparison arithmetic and demonstrates why matching
titles cannot establish a speedup.

Selecting frame withdrawal instead preserved the count but reported the
added and missing titles. A two-worker limit failed the conditions check
even though the single test still used one worker. A filter selecting
nothing failed Playwright and left an incomplete sample, preventing
comparison. Ordinary main runs retain their existing reporter selection.

## What does one refresh cost?

December 26, 2026. Start with [one poll on a mixed board](../work/archived/DASH-143-poll-cost.md)
to see how much work reaches unchanged neighbors. Then follow
[an unchanged credit list](../work/archived/DASH-144-credit-refresh.md)
through its own refresh. The widget preserves its DOM, but the host controls
when those names are visible. Both are open questions.

Use temporary activity measurements where they can explain what the browser
did. [The setup review](#which-setup-earned-its-cost) found concrete
isolation costs to sharing live fixtures. Keep fresh boards and independent
service identities for these comparisons.

## How one poll reached every finished build

December 26, 2026 · [DASH-143](../work/archived/DASH-143-poll-cost.md).
In packaged Docker Chromium, one worker opened a fresh dashboard per
case at 1920 × 1080. Two or nine passed pipelines occupied equal 4 × 4
slots (619 × 285 CSS pixels, fully visible). Each made one initial
request. The temporary fixture held age constant within a minute and
invoked the actual scheduled callback for the first build seven times,
once per completed refresh. Each controlled response advanced only the
observation minute, from 12:00 through 12:07. The second build polled
twice separately, failing then recovering. No other panel polled again.
This isolates rendering from timer cadence, concurrent responses and
history repair.

The temporary Testmints activity wrapper paired exercise and verify
request deltas with Playwright test ID and retry. The successful attempts
ended in seven requests for the first panel and two for the second
respectively. A paused browser clock stalled setup and a fixed clock
lost trace marks. Discarded both runs. Controlling Date.now and only
the two relevant poll timers left Chromium timing intact.

With a 65ms response hold, each 300ms observation followed a quiet
window with the same wait. In the first trace all 14 quiet windows had
zero panel calls, layout effects, layouts or paints. Each poll showed:

1. The in-flight schedule change reached every PanelRenderer before
   response headers. All props still matched the previous commit.
2. Publication changed only the first envelope. Every neighbor ran again.
3. The next schedule reached the grid with no further panel prop changes.

A layout effect without dependencies confirmed all six or 27 component
calls committed across the three passes. These counts say nothing about
DOM changes. Both sizes showed two layouts and five paints per poll.
The failure control changed the second envelope and attentionActive
together and showed Failed and the matching alert. The rail cleared
on recovery. Diagnostic event counts would have missed the repeated
work. Median summed FunctionCall time grew from 1.73 to 4.04ms, but
the per-panel marks and prop comparisons themselves scale with panel
count. We removed them before judging the cost.

### Skipping unchanged panel props

We temporarily wrapped PanelRenderer in React memo with its default
comparison. With component probes removed, Chromium traces in original,
trial, trial, original order gave these median milliseconds per poll.
Each cell covers seven refreshes. We summed main-thread FunctionCall
events in each window using thread duration where present and duration
otherwise. This includes shared work and excludes time outside those
callbacks. Layout and paint can overlap callbacks, so don't add them.

| Visible pipelines | Original first | Trial first | Trial second | Original second |
| ----------------- | -------------: | ----------: | -----------: | --------------: |
| 2                 |           2.82 |        1.71 |         1.78 |            2.76 |
| 9                 |           3.36 |        1.84 |         1.58 |            2.99 |

The first avoidable work starts with the in-flight schedule traversing
unchanged renderers. The combined saving includes skipping the polling
panel itself during schedule changes. Seven extra neighbors added
0.54 and 0.23ms to the original medians. Their individual cost is hard
to resolve against the spread (2.35–9.44ms across original nine-panel
polls). The trial kept the same two layouts and five paints. These
traces support a small reduction in callback work across the poll.
They don't establish a frame rate improvement or isolate a particular
child component.

A deliberately faulty comparison accepted initial data then ignored
changes for the same panel configuration. The first refresh failed
on the actual Observed title, still 12:00 PM when 12:01 was due.
Default comparison passed all seven timestamps, the failure and
recovery control and the downloaded diagnostics checks for the final
timestamp and passed → failed → passed responses. The existing
[page and module motion scenario](../../e2e/widget-motion.spec.ts#L157)
also passed with memo. Pause reached moving widgets while their readings
were pending, and each resumed at its next step with one request.

With tracing, observation waits and response holds off, the
[focused comparison](../test-architecture.md#compare-focused-browser-runs)
ran both titles per launch on one Docker worker (Playwright 1.64.1).
Order was trial/original/original/trial and then the reverse.
Original elapsed times were 1846, 1922, 2478 and 2166ms. Trial times
were 2173, 2447, 1985 and 2077ms. The median trial took 81ms longer
and summed Testmints phases grew 95.5ms. The difference changed sign
between groups and the nine-panel exercise median rose 148.5ms.
These intervals include assertion waits. We can't attribute the delay
to rendering or claim a faster test.

Pursue the small renderer change on
[DASH-145](../work/archived/DASH-145-panel-refresh.md) because the browser
saving repeated in both orders. Check the elapsed uncertainty there.
This sample used only finished pipelines. It says little about busy
widgets, simultaneous polls or visible latency on a wall display.

### Time until the observation changed

December 26, 2026 · [DASH-145](../work/archived/DASH-145-panel-refresh.md).
Repeated the seven-poll trace on each board before and after memoizing
PanelRenderer. A temporary MutationObserver measured from invoking
the scheduled callback to the Observed title changing, inside Chromium.
This includes the same 65ms response hold and excludes Playwright's
assertion waits. Each poll produced one new timestamp. Only the second
panel polled during the separate failure and recovery control.

| Panels | Median callback work before → after | Median time to DOM change before → after |
| ------ | ----------------------------------- | ---------------------------------------- |
| 2      | 1.98 → 1.51ms                       | 75 → 74ms                                |
| 9      | 4.78 → 1.28ms                       | 81 → 75ms                                |

The nine-panel DOM times overlapped (73–90ms before, 70–84ms after).
The earlier elapsed penalty didn't recur at the DOM update. Its cause
remains unknown. This measures neither presentation to the screen nor
overall gate speed. The repeatable reduction in browser work justified
the default comparison without introducing custom equality rules.

## What the React Compiler missed

December 27, 2026 · [DASH-146](../work/archived/DASH-146-react-compiler.md).
A packaged build using [React's Vite integration](https://react.dev/learn/react-compiler/installation#vite)
loaded and refreshed the board. The Diagnostics button stayed at **1**
on both boards. The downloaded logs contained 32 and 53 events.
Opening the details showed the right eight requests for the first build.
Checking only the download or the expanded details would have passed.

This happened with and without the manual PanelRenderer wrapper.
[Diagnostics](../../packages/client/src/Diagnostics.tsx#L15) subscribes
to a revision, discards it and asks the same log object for its count.
Vite's transformed module still subscribed but reused the count while
the log reference stayed the same. A temporary `'use no memo'` on that
function alone restored agreement. Exclude both broken builds from
timing comparisons. A future compiler trial should read immutable
evidence from a stable snapshot that changes on each store revision.
Exercise the visible count and details against the export through the
packaged client, including a change that keeps the total count stable.

### Which code compiled?

The trial added development dependencies @rolldown/plugin-babel 0.3.2,
@babel/core 8.1.9 and babel-plugin-react-compiler 1.0.0. On Vite 8.4.6
with @vitejs/plugin-react 6.4.0, the only plugin change was
`babel({ presets: [reactCompilerPreset()] })` after `react()`.
A cold Chromium document fetched the pinned React 19.3.1
`compiler-runtime` entry and its `es2022/compiler-runtime.mjs` module
from esm.sh, both HTTP 200 through the existing import map.

On a separate unwrapped build with default compilation, the compiler
logger reported 70 successful compilations. Its 70 diagnostic messages
concerned 16 distinct function locations. We checked Vite's transformed
output against those reports.

- Dashboard and PipelinePanel stayed uncompiled after ref diagnostics.
  The compiled PanelRenderer reused the selected element only with the
  same props object. A fresh props object from the grid can contain
  identical values. The explicit React memo comparison checks each value.
- TimeAge and useAge compiled. The current time was still read on each
  hook execution. Two controlled minute callbacks advanced a passed
  panel from “just now” to one and two minutes with one initial request.
- The compiler also skipped some input syntax and could not preserve
  manual memoization in ContributorSlot. Vitest's happy-dom project
  [runs source](../../vitest.config.ts), outside this client transform.
  Production browser scenarios are the meaningful check for these risks.

### A moving clock and a frozen result

The first full compiled gate, excluding only Diagnostics and keeping
the wrapper, failed two existing Chromium scenarios. After a one-minute
jump the [Bloom readout](../../e2e/running-animations.spec.ts#L425)
still said “Elapsed 2m 6s” even as “Started 3m ago” advanced. The
[signal marker](../../e2e/running-animations.spec.ts#L473) stayed at
583.984375px. The emitted [timing hook](../../packages/client/src/running-timing.ts#L13)
read Date.now on each invocation but cached elapsed milliseconds on
runStartedAt alone. No start time change meant no progress.

Excluding only useRunningTiming in addition to Diagnostics made both
tests and the whole gate pass. That run included [Pause and resume](../../e2e/widget-motion.spec.ts#L157)
and [grant withdrawal](../../e2e/widget-upgrades-deployments.spec.ts#L12).
We discarded the earlier timing series and repeated all four arms.
A durable solution would make time a reactive input, then repeat the
progress tests with compilation enabled and the exclusions removed.

### Does automatic memoization replace PanelRenderer's wrapper?

Both compiled rows excluded Diagnostics and useRunningTiming. We ran
the rows in order then reversed them on one Docker Chromium worker
(Playwright 1.64.1, Node 26.15.1, Apple M2 Pro). Each build ran the
same two test IDs from the [seven-poll workload](#how-one-poll-reached-every-finished-build).
Pairs show the first and second run. Browser columns give per-run
medians in milliseconds. Elapsed covers both titles in the
[focused runner](../test-architecture.md#compare-focused-browser-runs).

| Compiler | Wrapper | Callback, 2 panels | Callback, 9 panels | Layout, 9   | Paint, 9    | DOM change, 9 | Runner (s)    |
| -------- | ------- | ------------------ | ------------------ | ----------- | ----------- | ------------- | ------------- |
| Off      | Kept    | 2.35 / 2.31        | 2.49 / 2.88        | 0.74 / 0.94 | 0.33 / 0.37 | 77 / 78       | 11.89 / 11.93 |
| Off      | Removed | 3.40 / 3.07        | 6.43 / 6.58        | 0.81 / 0.76 | 0.31 / 0.31 | 86 / 82       | 12.03 / 12.17 |
| On       | Removed | 2.36 / 2.66        | 3.71 / 3.50        | 0.98 / 0.90 | 0.33 / 0.31 | 82 / 83       | 11.94 / 12.15 |
| On       | Kept    | 2.73 / 2.76        | 2.26 / 3.15        | 0.71 / 0.87 | 0.31 / 0.32 | 76 / 77       | 11.89 / 11.92 |

All 112 quiet windows had zero FunctionCall, layout and paint events.
Each corresponding poll had eight callbacks including the timestamp
observer, two layouts and five paints. Every observation advanced.
Only the second panel polled during its failure and recovery check.
The alert appeared and cleared. All eight launches matched visible
counts and request summaries to the download. In a separate control
with Diagnostics excluded, dropping only the first refreshed publication
left 12:00 PM where the assertion required 12:01. Restoring publication
passed the same check.

Compilation saved 2.72 and 3.08ms per nine-panel poll without the
wrapper. That recurring benefit could matter on a busy board. The
shipped wrapper alone saved more. With it, compilation saved 0.24ms
in one order and cost 0.27ms in the other. Individual polls ranged
from 1.12–3.85ms before and 1.17–4.16ms after. Runner medians differed
by only 1.5ms, including fixed observation waits. Host one-minute
load fell from 18.8 to 4.9. Small differences are inconclusive.

| Compiler | Wrapper | Vite build (ms) | Client JS gzip (kB) |
| -------- | ------- | --------------- | ------------------- |
| Off      | Kept    | 159 / 134       | 47.67               |
| Off      | Removed | 130 / 131       | 47.66               |
| On       | Removed | 1180 / 1180     | 58.04               |
| On       | Kept    | 1260 / 1210     | 58.07               |

With the wrapper, Vite reported 10.40 kB more compressed application
JavaScript (22%). This cold-load cost excludes CSS, third-party modules
and the two additional runtime requests. The build column measures the
Vite client step alone with dependencies already installed.

Without the probes, the full gate with both exclusions and the wrapper
took 37.4s (2.9s package build). After restoring the original toolchain
it took 35.8s (1.7s package build). Test identities and skips matched
across 1,347 Vitest, 230 main browser and 23 installed cases. Both
skipped the live Auth0 token case because credentials were unavailable.
One pair cannot establish a gate slowdown.

### Decision on React Compiler

Defer adoption and retain the explicit wrapper. Keeping up with React
would break a tie. Here, matching the current poll cost still requires
the manual optimization and two extra exceptions to protect evidence,
plus three build dependencies. The application loads more code without
a demonstrated recurring gain over what we ship. This workload cannot
predict the benefit on other interactions.

Revisit when a compiler release handles the clock and store correctly,
a change makes those inputs explicitly reactive, or a different measured
hotspot justifies the added cost. Start with the recommended integration
at that time and rerun the two failing behaviors before benchmarking.
We removed the temporary directives, compiler wiring, dependencies and
probes and rebuilt the original client. No deployed assets changed.

## Keeping time and evidence current when React reuses work

December 27, 2026 · [DASH-147](../work/archived/DASH-147-react-inputs.md).
Re-enabled the [same Babel integration](#which-code-compiled) without
opt-outs. The packaged Diagnostics button showed 1 for 32 retained
events. In the [stalled widget scenario](../../e2e/remote-panel.spec.ts#L429),
opening details before the timeout left the button at 1 for 10 exported
events. Bloom stayed at 2m 6s after the wall clock jumped a minute.
The signal marker did not advance.

A clock that only forces renders leaves React free to reuse a result
that depends on the run's start. The [clock](../../packages/client/src/useElapsedTime.ts)
now exposes a cached elapsed sample through [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore).
Changing the timestamp, cadence or estimate gives the first render a
fresh sample, including after an idle period. Resetting time in an
effect alone could let another layout effect see the previous run's
progress. Subscribing starts the timer. Active fields use 20ms steps,
readouts align to elapsed seconds and the overdue boundary, and age
aligns to elapsed minutes. Idle fields have no periodic timer.

The first full trial showed a separate problem with two clock owners.
The [request widget test](../../e2e/widget-upgrades-pages.spec.ts#L477)
moved wall time ahead by 110 seconds but advanced timers only ten.
The warning check woke and the response age still read “just now”.
One sample now drives both on ten-second boundaries from the reply.
The original test passed unchanged. A temporary browser case verified
a fresh reply cleared both the stale warning and age. No response
timer runs before a reply.

The [diagnostic store](../../packages/client/src/diagnostics.ts)
replaces the retained data as one snapshot. Open views read it directly.
A log-only request 500ms after opening the timeline used to be absent
until another tick. The timeline samples its window on notification
as well. Closed views skip the expensive projections.

Vite output keyed elapsed calculations on the returned sample and
diagnostics on the actual events and retention. The compiler reported
success for useElapsedTime, useRunningTiming, useAge, TimeAge, AgeLabel,
Diagnostics and UpdateActivity. Existing unsupported syntax still
skipped the ObservedAt wrapper and RequestSession, outside those
calculations. The two- and nine-panel probes matched 32 and 53 exported
events. At the 2,000-event cap, open details moved from one request to
two and showed the new failure while the count stayed fixed. Two
minute ticks advanced age with one initial request. The compiled
checks address correctness only. The [adoption decision](#decision-on-react-compiler)
still needs separate workload and cost evidence.

## React Compiler after the clock and snapshot fixes

December 27, 2026 · [DASH-148](../work/archived/DASH-148-compiler-retest.md).
On e400240 we repeated [the previous comparison](#does-automatic-memoization-replace-panelrenderers-wrapper)
using the same [Vite and Babel setup](#which-code-compiled). This time
there were **no compiler exclusions**. [The clock and store changes](#keeping-time-and-evidence-current-when-react-reuses-work)
let us test the documented integration directly. We kept all other
manual memoization in place.

[React's stated objective](https://react.dev/learn/react-compiler/introduction)
is to reduce cascading renders and repeated calculations in components
and hooks. The no-wrapper comparison tests how much the compiler can do
by itself at this boundary. The wrapper comparison measures what adding
it would buy on our current board.

One Docker Chromium worker ran two and nine finished pipelines at the
[same sizes and cadence](#how-one-poll-reached-every-finished-build).
The first eight launches followed the table down and then up. Each
entry gives the median of seven polls in each launch, in milliseconds.
Callback work includes the DOM observer. The time to change the
observation title includes a deliberate 65ms response hold.

| Compiler | PanelRenderer memo | Callback, 2 | Callback, 9 | Layout, 9   | Paint, 9    | DOM change, 9 |
| -------- | ------------------ | ----------- | ----------- | ----------- | ----------- | ------------- |
| Off      | Kept               | 2.84 / 3.00 | 2.75 / 2.89 | 0.94 / 0.89 | 0.33 / 0.32 | 80 / 82       |
| Off      | Removed            | 2.86 / 4.23 | 5.19 / 7.33 | 0.80 / 0.83 | 0.29 / 0.36 | 82 / 83       |
| On       | Removed            | 2.74 / 2.52 | 3.32 / 3.04 | 0.84 / 0.78 | 0.34 / 0.35 | 78 / 81       |
| On       | Kept               | 2.22 / 3.20 | 1.80 / 2.95 | 0.79 / 0.90 | 0.31 / 0.37 | 78 / 82       |

Removing the wrapper on the ordinary build exposed the extra work in
both orders. Compiling without the wrapper recovered part of it. The
existing wrapper alone still beat the compiler alone on nine panels
both times. There is no evidence here to justify removing it.

### What would change for a board using memo today?

We added four launches with the wrapper kept, switching compilation
on, off, off and on. Nine-panel callback medians were 1.85, 2.31,
1.92 and 1.90ms respectively. Pooling individual polls across all
launches gives these medians. Each row without the wrapper has 14
polls per size. Each row with it has 28.

| Compiler | Wrapper | Callback, 2 panels | Callback, 9 panels | DOM change, 9 panels |
| -------- | ------- | ------------------ | ------------------ | -------------------- |
| Off      | Kept    | 2.852ms            | 2.230ms            | 79.5ms               |
| Off      | Removed | 4.000ms            | 5.348ms            | 82ms                 |
| On       | Removed | 2.632ms            | 3.180ms            | 78ms                 |
| On       | Kept    | 2.157ms            | 2.228ms            | 77ms                 |

The nine-panel comparison is sensitive to aggregation. Taking the
median of the four run medians gives 2.53ms before and 1.87ms after.
Pooling weights each poll the same and gives effectively a tie. The
two-panel medians favor compilation in three of four pairings. These
short runs don't establish a visible speedup or predict mixed boards.

All 168 quiet windows had zero traced FunctionCall, layout and paint
events. Every poll window had eight calls including the observer, two
layouts and five paints. Each refresh advanced the displayed minute.
The second build alone failed and recovered with matching attention.
The open details reported eight first-panel requests and the buttons
matched the downloads at 32 and 53 events.

With the wrapper kept, one-worker Docker Playwright elapsed medians
were 12.023s before and 12.038s after, dominated by deliberate waits.
The client Vite build went from 125–154ms to 1.06–1.36s. Application
JavaScript grew from 47.73 to 58.27 kB gzip (+10.54 kB, 22%). This
excludes the two additional cold esm.sh requests for the React 19.3.1
compiler runtime. Both returned HTTP 200.

The full gate passed in 48.3s compiled and 34.6s restored. One-minute
host load reached 65.8 during the compiled gate. The browser and
published-package stages varied by much more than the package build
(2.7s vs 1.8s). A single pair under varying load cannot isolate a gate
penalty. JUnit identities matched for 1,352 Vitest, 230 main browser and
23 installed cases. The only skip in both runs was the live Auth0 token.

### Recommendation after the retest

Adopt the [recommended Vite integration](https://react.dev/learn/react-compiler/installation#vite)
in a [separate change](../work/archived/DASH-149-react-compiler.md).
Keep PanelRenderer memoized. The earlier exceptions are gone and the
incremental costs are essentially those in the first trial. The compiler
showed it can recover substantial work when manual memoization is absent.
That makes it useful for new code, even though it buys little on the
optimized nine-panel board. Our [React tooling preference](../agents/delivery.md#dependencies)
tips this close decision. The experiment leaves the shipped build alone.

### Enabling React Compiler

December 27, 2026 · [DASH-149](../work/archived/DASH-149-react-compiler.md).
Adopted the [tested preset](#which-code-compiled) for new component and
hook work. Kept manual memoization throughout. Vite built the client
in 1.11s against 167ms before. Vite's gzip estimate for application
JavaScript rose from 47.73 to 58.27 kB, matching the retest. That excludes the React 19.3.1
runtime entry and its implementation. Both returned HTTP 200 in cold
Chromium. Only the entry belongs in the [startup check](../../e2e/client-startup.spec.ts#L7).
The CDN owns how it serves that module.

The production entry imported the compiler cache helper from
`react/compiler-runtime` and contained 70 static call sites for it.
Source maps located calls in useElapsedTime, running-timing, TimeAge,
Diagnostics and UpdateActivity. A successful page load alone would
miss a dropped transform. The previous build rendered the board
without errors and failed the added runtime assertion.

With `npm run dev`, Vite served a transformed Diagnostics module that
allocated a compiler cache. A temporary Docker Chromium probe forwarded
localhost HTTP through the test host and supplied a demo board response.
It rendered the example heading and footer and loaded Vite's local
compiler runtime (HTTP 200). This checked startup only, without HMR edits.

### When React diagnostics help

December 27, 2026 · [DASH-150](../work/archived/DASH-150-compiler-diagnostics.md).
Keep Biome and use React's rules selectively during review. The strongest
reason to consult them came from replaying the client sources immediately
before [DASH-147](../work/archived/DASH-147-react-inputs.md) with the
adopted tools. Only React lint flagged `Date.now()` in useRunningTiming
and TimeAge. The compiler reported success for both useRunningTiming
and Diagnostics before and after the repair. Neither linter caught the
stale Diagnostics count. This was a source comparison against the
[earlier runtime evidence](#what-the-react-compiler-missed).

**What skipped at 1f7671a?** The production Vite build succeeded.
Grouping React Compiler 1.0.0's 70 CompileError events by file and
function start gave 16 skipped functions.

- Twelve hit unsupported transforms such as destructuring defaults,
  throws inside try blocks and finally clauses. Keep the cleanup and
  failure paths intact.
- ContributorSlot retained its manual memoization. The compiler could
  not guarantee the stability of `grant`. This says nothing about
  whether the grant actually changed.
- Dashboard's diagnostics store initialization and reads, the OIDC
  restoration decision and PipelineSignalPanel's previous-status
  comparison all involved refs. PipelinePanel itself compiled. Prioritize
  reviewing reads that choose visible output and writes during render
  over one-time initialization. No new viewer failure was demonstrated.

**What a contributor sees.** In a temporary exported component in App.tsx,
we copied a numeric prop into a ref in an effect and rendered
`<span>{last.current}</span>`. React lint identified the expression
with one extra `refs` error. The logger reported one extra compile
error there. Rendering the prop directly removed both and produced a
CompileSuccess. Both builds passed and Biome accepted both sources.

Across the same 83 client TypeScript files, Biome 2.6.12 reported
nothing. React's recommended rules produced 59 reports at 24 distinct
file, line, column and rule combinations. Of 52 ref reports, 19 shared
one OIDC location. Four effect state updates warrant checking render
cost before changing resets. Three purity reports concerned clocks
in FallingShapesField and [SnowmanField](../work/archived/DASH-154-snowman-clock.md).
These initialize animation state, unlike the previously frozen readout.

**Cost.** Four alternating fresh CLI runs on Node 26.15.1 took 85–93 ms
for Biome check and 1.47–1.86 s for ESLint with JSON output. Purity
alone still took 1.41–1.48 s. These are standalone elapsed times.
The isolated lint install added 133 packages including TypeScript
6.0.3. The parser's peer range ends below 6.1 while the project uses
7.1.2. That friction and the repeated reports outweigh the benefit
of a standing editor setup or gate even with our React tooling preference.

**Repeat a targeted review.** From a disposable checkout with the normal
dependencies installed, keep the parser isolated. Substitute the files
under review in the final command. ESLint exits 1 on findings.

```sh
mkdir audit
npm install --prefix audit --ignore-scripts --no-audit --no-fund \
  eslint@10.17.0 eslint-plugin-react-hooks@7.1.1 @typescript-eslint/parser@8.77.0
cat > audit/eslint.config.mjs <<'CONFIG'
import hooks from 'eslint-plugin-react-hooks'
import parser from '@typescript-eslint/parser'
export default [{
  ...hooks.configs.flat.recommended,
  files: ['**/*.ts', '**/*.tsx'],
  languageOptions: { parser },
}]
CONFIG
audit/node_modules/.bin/eslint -c audit/eslint.config.mjs packages/client/src
```

For a transform question, temporarily replace `reactCompilerPreset()`
in [Vite](../../packages/client/vite.config.ts) with the following
expression and run `npm run build`. Match `fnLoc` to source before
interpreting repeated events. Discard the checkout after review.

```ts
reactCompilerPreset({
  logger: {
    logEvent(file, event) {
      console.log(JSON.stringify({ file, event }))
    },
  },
})
```

## Render recovery and Pause

December 27, 2026 · [DASH-151](../work/archived/DASH-151-render-failures.md).

A panel exception after a successful poll could unmount the whole board.
Polling now outlives the failed view. Explicit retry uses the current reading
and permission decision, avoiding a fresh exception on every poll. Board
recovery discards readings and starts over under the authentication gate.
The initial remount also discarded Pause, so the viewer's choice now lives
above that boundary.

## Native TypeScript for React lint

December 27, 2026 · [DASH-155](../work/archived/DASH-155-native-react-lint.md).

The [experimental native backend](https://github.com/typescript-eslint/typescript-eslint/pull/12803)
ran TypeScript 7.1.2, while parser 8.77.0 still required TypeScript 6 at
import. Native project analysis saved about half a second against classic
project analysis. Leaving project analysis off was faster still and gave
the same React diagnostics. Keep the targeted audit unchanged.

## Focused React lint

December 27, 2026 · [DASH-156](../work/archived/DASH-156-react-lint.md).

RoB chose to enforce the rules with demonstrated findings. Babel's ESLint
parser reproduced the historical clock errors and the memo callback skip
without adding a TypeScript 6 dependency. The gate now includes purity and
use-memo. The broader React rule set remains available for targeted review.

## Unchanged credits can disappear for a frame

December 29, 2026 · [DASH-144](../work/archived/DASH-144-credit-refresh.md).
On `2c84fa9`, the [crew example](../../examples/widgets/contributors.mjs)
kept the last badge mounted while the host briefly hid the entire iframe.
This can interrupt a reader even when the widget preserves scroll position.

The disposable Playwright probe used one Docker Chromium worker with the
packaged client. Open the [scrolling board](../../e2e/contributors.spec.ts#L503)
at 1280×720, 4×4 panel, and scroll to Pat after the long Sam and two Jos.
Set a three-second refresh. On each scheduled request advance only the
controlled observation time, starting ten minutes behind. Wait for the
new minute on the host. Check the same badge and scroll position after
each response. Use a fresh page for each five-poll sample.

Chromium's PNG screencast captured the 82×28 pixel patch at the final
badge. Quiet frames had 2,172 pixels with blue more than ten above red,
and 39 bright pixels with red above 215 and blue above 225. In a gap both
counts fell to zero. The same badge remained connected and the scroll
offset stayed at 1,010 CSS pixels.

- With port and visibility observations, each of ten unchanged polls
  sent a fresh object, hid the frame and received one acknowledgment.
  Send to ready took about 0.8–3.8 ms. Two polls in the first sample
  and one in the second captured a blank patch. Without either observer,
  four more samples captured 0, 1, 0 and 1 gaps respectively. These
  samples demonstrate a timing-dependent interruption. They cannot
  predict its frequency on a wall display or establish a CPU bottleneck.
- Separately holding the same-list acknowledgment for about 79 ms
  reproduced the empty patch and then restored both pixel counts.
  Changing only co-author order reset the scroll to zero after acknowledgment.
  Removing one duplicate and withholding that acknowledgment through
  source failure left the frame detached even after releasing it. Recovery
  with the same approved names loaded the module a second time.
- A reversible session comparison skipped equal consecutive ordered
  credits for the contributor projection. Each of two five-poll trials
  advanced the host age with zero update messages or hidden transitions
  after mount. A further five polls without observers kept both pixel
  counts stable. The order and withdrawal controls still passed.
  When the original list returned during a held change, both changes
  were delivered and only the final acknowledgment revealed the frame.

The [follow-up](../work/archived/DASH-172-steady-credits.md) can protect
the behavior deterministically. A callback recorder saw Alex and the same
three co-authors twice before Pat arrived alone. The trial delivered the
initial list and Pat once each. Keep that check instead of a timing
threshold or permanent screen recorder.

## Keeping unchanged credits visible

December 29, 2026 · [DASH-172](../work/archived/DASH-172-steady-credits.md).
Both packaged callback examples repeated the unchanged credits on
`6af689f`. With the session comparison, the next callback contained the
changed list in each case. Repeating the 1280×720 trial above, five
scheduled polls advanced the host observation without another message
or a hidden frame. The last badge stayed mounted at offset 1,010.
Another five polls without the port or visibility observers retained
badge and text pixels in every captured frame.

Holding the reordered list's acknowledgment still hid the frame and
reset scroll to the author on completion. Returning to the original list
during a held change delivered both changes and revealed only the last.
Withdrawing the source during duplicate removal defeated the late reply.
Recovery mounted the module again with the same names.
