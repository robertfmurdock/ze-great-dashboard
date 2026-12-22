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
