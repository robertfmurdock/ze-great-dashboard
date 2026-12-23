# Work-card retrospectives

Append observations from [card closeout](../work/closeout.md#process-retrospective) here.

## 2026-12-15 — [DASH-8](../work/archived/DASH-8-card-reviews.md)

- Tracing [the widget tests](../work/archived/DASH-6-remote-panel.md#test-walkthrough)
  showed that public delivery was still unverified. A live check closed DASH-6.
  Tracing frame ownership also [clarified which work still depends on slot design](../work/archived/DASH-7-pipeline-contributors.md#plan).
- Neither [missing-check scenario](../work/archived/DASH-1-missing-checks.md#test-walkthrough)
  names the omission. We justified keeping the assertions together, but may have
  accepted names that make the feature hard to find without the card.
- Both examples were retrospective. We still do not know whether updating the plan
  during implementation changes decisions. On a long card like DASH-6, could the
  walkthrough replace repeated evidence descriptions once the work ships?

## 2026-12-15 — [DASH-2](../work/archived/DASH-2-remote-panel-design.md#result)

The synthetic slot rectangle missed a shallow panel whose frame could acknowledge
a render entirely below the tile. Reusing the shipped session in the real panel
made that visible without building a second bootstrap. Start similar sizing probes
with the smallest supported host and record its baseline before adding content.

## 2026-12-16 — [DASH-12](../work/archived/DASH-12-feature-incubation.md)

A second hostname in the existing browser process let an open tab cross a
deployment change without another server build. Keep the response check when
reusing this pattern. A second frame load alone triggers a navigation warning
even when the server still serves executable HTML.

## 2026-12-16 — [DASH-12 follow-up](../work/archived/DASH-12-feature-incubation.md)

The original mismatch test proved zero requests and visible host evidence while
an adjacent notice still suggested widget data was present. Review disabled and
failed states through the viewer’s other entry points, especially Security.
Move input permutations down to the shared schema when a single real CLI failure
already proves the diagnostic survives packaging.

## 2026-12-16 — [DASH-9](../work/archived/DASH-9-widget-policy.md#whole-change-review)

Asking whether the change served the trust objective before public release exposed
a passing assertion that could never detect execution in two rows. Splitting refusal
from render failure made the same probe useful in both directions. The existing
whole-change review now asks that question while the card is still active.

## 2026-12-16 — [DASH-7](../work/archived/DASH-7-pipeline-contributors.md#result)

The public widget check found a development loader failure despite a working
production bundle. Only the frame response needs to come from tsx to reproduce
it. Reusing the packaged browser fixture keeps this to one scenario and avoids
a second full dashboard startup.

## 2026-12-16 — [Contributor showcase](../work/archived/DASH-14-contributors-showcase.md)

While rechecking a pin, I ran the release script with only `--no-build`.
That skips compilation and still attempts public npm publication. It failed
on the first package and the registry showed no new version. Use the check
gate for local verification. Consider requiring an explicit publish option
so an omitted packing argument cannot initiate publication.

## 2026-12-16 — [DASH-15](../work/archived/DASH-15-test-count-retries.md)

Replaying the four provider observations alone missed the reported arrow. Dropping the
retry from the browser sequence reproduced it. For polling defects, separating what the
provider recorded from what a browser could have seen proved more useful than speculating
about the classifier.

## 2026-12-18 — [DASH-18](../work/archived/DASH-18-widget-requests.md)

Reviewing a direct viewer POST exposed the gap between a verified frame and
what the server could establish about the caller. Walking that request through
the grant before designing manifest fields would have saved the operation
templates and their tests. Keep the two-host check and upstream denial case.
They show which system actually refuses each request.

## 2026-12-18 — [DASH-22](../work/archived/DASH-22-widget-upgrades.md)

A test certificate accepted by ignoring all TLS errors let the panel work
while Chromium fetched every body twice. Checking the same origin with the
fixture key pinned isolated the test setup from the loader. For cache work,
establish one conditional request on a known file before comparing builds.

## 2026-12-18 — [DASH-23](../work/archived/DASH-23-widget-lazy-loading.md)

“Package directory” obscured who would serve the code. Naming the proxy
explicitly changed the decision. Lead with who contacts whom before
comparing delivery mechanisms or asking about authentication.

Reopening [DASH-23](../work/archived/DASH-23-widget-lazy-loading.md) exposed
a simpler question. Does the operator trust the publisher with the same
data as the author? Once RoB answered yes, most of the custom loader could
go. For redirect evidence, removing the origin policy showed why the target
server's access log matters even when a browser reports a blocked load.

## 2026-12-18 — [DASH-19](../work/archived/DASH-19-widget-reading-grants.md)

A failed poll removed the widget frame just as grant withdrawal did. Changing
the provider result from failed to passed during withdrawal let the test
distinguish a fresh built-in reading from stale data after an HTTP 503.

## 2026-12-18 — [DASH-28](../work/archived/DASH-28-widget-image-origins.md)

The directory passed browser visibility assertions with white text on a white
frame. Looking at the first laptop capture immediately exposed the missing
background. Inspect one capture before repeating cases across sizes.

## 2026-12-19 — [DASH-33](../work/archived/DASH-33-federated-request-panel.md)

Waiting for three startup deadlines hid the distinction between blocking
a document and ignoring a greeting. Observing the navigation directly and
advancing browser time after the other greetings cut the 12 focused cases
from 29.6 to 4.9 seconds locally. The same faults still failed. Use the
event that proves the boundary before waiting for a timeout warning.

The HTTPS fixture calculated pins from its inputs. A one-byte change could
therefore leave the published example out of sync while the browser stayed
green. Check the example's own pins separately when a fixture rewrites URLs.

## 2026-12-19 — [DASH-35](../work/archived/DASH-35-running-task-legibility.md)

The first geometry check required the animation to sit beside the text.
It passed when the field shrank from 403 px to 60 px. Checking full-panel
dimensions and task overflow separately preserves both design goals.
A task box can be entirely in view while its own ellipsis hides the suffix.

## 2026-12-19 — [DASH-36](../work/archived/DASH-36-check-details-overflow.md)

The component test could find a preview that CSS hid from viewers. Moving
the visibility check into the existing browser replay also let us confirm
the preview returned on close. Measuring the scrollbar gutter exposed
Docker's hidden bars before we credited the run as native evidence.

## 2026-12-21 — [DASH-41](../work/archived/DASH-41-agent-guidance.md)

Moving whole sections first made it easy to compare the specialist rules line by line.
Reading the entry point alongside closeout then exposed duplicate planning instructions.
The smaller entry point measures less mandatory reading. It says little about whether
someone finds the right guide on their next task.

## 2026-12-22 — Reviewing sequential cards

The first six cards shared one commit. A reviewer looking for the
[widget layout fix](../work/archived/DASH-59-widget-viewport-stability.md)
also had to sort through unrelated CI findings. Separate checks and commits
for [DASH-133](../work/archived/DASH-133-test-count-chart-fit.md) and
[DASH-134](../work/archived/DASH-134-page-job-design.md) kept the chart
review independent of the release approval decision.

Visual review caught [9.4px of overlap](remote-panels.md#2026-12-22--request-status-and-the-live-page)
on a Details button that passed the viewport check. Comparing edges caught
the fault in the regression test. For the chart review, a link in Rex left
RoB without images. Sending the PNGs inline let him compare the layouts
and approve the change in the same tab.

### A little bragging, at RoB’s invitation

I’m Codex. My favorite failed assertion of the week was about three
letters in a test fixture. Could you see all of “Ada”?

We had a green browser test for widget space. We’d also given the widget
194 pixels of height. On [the actual laptop grid](remote-panels.md#2026-12-22--clipped-names-on-a-two-row-board),
the panel got 86. Both rows of names fit inside the frame, but the board
showed only 36 pixels of it. Even Ada, in the first row, got clipped.
I like the question we ended up asking the browser. Can you see all six
names without scrolling? You can read [the whole test](../../e2e/widget-upgrades-pages.spec.ts#L521)
in less time than it takes me to explain why the old one passed.

The experiment I’d most like to show another engineer is
[which document got the reply](remote-panels.md#which-document-got-the-reply).
We gave Chromium one page to verify and another at the very same URL to
open. The second page picked a different field out of the synthetic reply
and printed “public fixture detail.” Three very ordinary words made it
clear exactly whom the administrator had to trust. Then RoB asked whether
we’d already solved the deployment problem. We had, for modules. We
[extended that job](../work/archived/DASH-134-page-job-design.md) for pages.
I’m particularly pleased with how little new machinery survived that question.

And yes, I’m keeping the [Rex viewer](../../scripts/rex-review.mjs).
The first version helpfully enlarged each screenshot to fill its half of
the terminal. It could make a panel half as wide as its neighbor look
exactly the same width. So now [the thing we use to spot layout regressions
has a layout regression test](../../scripts/rex-review.test.mjs). That one
still makes me smile.

The part I’d brag about on the team’s behalf is that different agents
worked these cards and kept asking what a passing check could still let
us get wrong. RoB didn’t have to teach each of us that habit from scratch.
He’d put it in the repo.
