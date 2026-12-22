# Why did a tap take two seconds?

A dashboard shows a test count and a tiny chart of how it changed. On a phone
the chart disappears to make room for the number. You can tap the count to
get the explanation.

Our Playwright test for that interaction spent **1,906ms getting ready**.
Resizing the window and tapping took 153ms. Checking the result took 73ms.

We knew where to look because the test already used Testmints. It separates
the work of arranging a scenario, exercising it and verifying the outcome.
Each phase leaves a timing in the test result. We had collected those timings
for all 239 scenarios in the main Playwright run without needing a profiling
run.

Setup accounted for 48% of the recorded phase time. Sorting by setup put
this little chart first.

## Our first guess was expensive screenshots

The test wrote a 1920 × 1080 screenshot before resizing and a phone screenshot
after the tap. Neither image fed an assertion. We removed both, kept the
measurements of what actually fit on screen and deliberately broke a check
to confirm we still got a failure screenshot and trace.

Then we looked at the setup timings again. We'd saved about 47ms on average.
One of the two samples was slower than either original.

## What does it take to draw a trend?

The test waited for a chart. The first response gave the dashboard a count of
100. It took a second response, with a count of 120, to give it a line to draw.
The dashboard polled once a second. There was no explicit sleep to find in
the test.

We installed Playwright's clock before navigation. The key part of the
[revised setup](../e2e/board-interactions.spec.ts#L174) is three lines.

```ts
await direction.firstTotal.waitFor()
await page.clock.fastForward(1000)
await direction.chart.waitFor()
```

The first wait establishes that the dashboard has rendered the starting
value. Advancing time lets the application's own timer request the next
reading. The last wait still requires the chart to appear. A broken refresh
would leave the test waiting for a chart that never arrives.

| Setup for the same touch test |   Run 1 |   Run 2 |    Mean |
| ----------------------------- | ------: | ------: | ------: |
| Original                      | 1,751ms | 1,713ms | 1,732ms |
| Without routine screenshots   | 1,777ms | 1,593ms | 1,685ms |
| Also advancing the poll clock |   398ms |   516ms |   457ms |

That's **74% less setup time** in this focused comparison. We used one
Playwright worker and ran each version twice. The original 1,906ms observation
came from the full parallel run. We left it out of the comparison.

The test still resizes a real browser, measures the text at both sizes, taps
the count and checks that the explanation stays inside the phone viewport.
What we gave up was waiting a real second for a poll whose cadence the test
never measured.

## Where else does setup tell us something?

Two tests for the public Update activity dialog went through an identity
provider just to open it. Starting from a public board cut their combined
setup across two repetitions from 2.20s to 1.24s. The neighboring Security
dialog needs a signed-in viewer. Its setup stayed in place and got slower
across those runs.

That gives us a useful question for the next review. **What could break
only when this test runs in a browser?** In the touch case the answer was
easy. A chart could crowd out the number or a tooltip could open off screen.
For a widget comparing two version strings, we could hand the real widget
both readings directly. We kept [a browser check for delivery](../e2e/remote-panel.spec.ts#L284)
and tested [clearing the previous comparison](../packages/client/test/release-widget.test.mjs#L10)
in Vitest.

The [audit](logs/browser-test-audit.md#case-study-notes) records the other
changes and the limits of the experiment. Local gate times varied from
84.9s to 158.1s before the changes. The final check took 77.1s. With that
much variation and a changed workload, we can't assign the improvement to
Testmints or predict a CI saving. What the phase timings gave us was a way
to spot a one-second wait hidden inside a perfectly reasonable request to
see a chart.

## What happened on CI?

The next [pair of push checks](logs/browser-test-audit.md#what-changed-on-ci)
gave us a second surprise. The whole check fell from 166 to 133 seconds.
The main Playwright run accounted for about 14 seconds of that difference.
Even after the changes, roughly 51 seconds passed between building the
packages and starting the first installed browser test.

No scenario’s setup could explain that wait. It happened before Testmints
started timing the first scenario. The stage report showed us where to
look next. The two runs covered several changes, so we still can’t put a
CI savings figure on the chart fix.

## Could we skip the board entirely?

We tried it. We handed the real panel a count and its direction, used the
same grid styles and ran the same resize and tap. Once warm, setup took
about half as long. Every assertion passed.

Then we measured the panel. It was 107 pixels taller on the wall. The
phone tooltip opened 72 pixels higher. Leaving out the dashboard header
and footer had given the panel more space. We could answer “does it fit
in this box?” but the viewer needs to know whether it fits in the space
the dashboard gives it.

We [kept the board](logs/browser-test-audit.md#what-a-standalone-panel-left-out).
The earlier clock change removed a wait while preserving the conditions
that could make the test fail. This change altered those conditions.

## What if the clock is already controlled?

A build can fail while its status is still moving into place. To test that,
we start a build, catch the glide halfway and deliver a failure. Testmints
showed the cost twice, once in setup to start the build and again in exercise
to interrupt it. The clue was a neighboring case. With motion disabled,
delivering a reading still took 535–643ms.

We were stepping through a second of callbacks to reach each poll. We could
jump to the poll because a separate observer already caught the animation
at the exact moment the reading changed. We kept the real motion and measured
the same midpoint. Cancelling the glide too early still broke the test.
The motion-disabled exercise now took 18–43ms. The actual glides still
needed time to finish.

We [alternated both versions twice](logs/browser-test-audit.md#skip-the-wait-before-the-glide).
The same twelve executions took 15.4, 7.1, 15.5 and 6.9 seconds. Four clock
calls changed. The most useful clue came from the test where nothing moved.

## When the same cost changes phase

Three installed widget tests spent about 2ms each advancing the clock.
Getting ready to do that took 718–858ms. Their neighbors spent much less
in setup but about 410ms navigating in exercise. Both groups loaded a
dashboard. The refresh tests needed the first reading before the tick.

Counting requests exposed the common cost. Eleven delivery pages fetched
the same 42 script URLs apiece. We let the first page load normally and
reused only eligible public, immutable scripts in the worker. Each test
kept its own browser context and service state.

We [alternated live loads and reuse](logs/browser-test-audit.md#reusing-immutable-scripts-in-installed-contracts)
on the same 24 installed cases. The runs took 14.17, 10.81, 14.46 and
11.14 seconds. Sorting by either setup or exercise alone would have split
one opportunity into two piles.

We also found two ways to tell the same story with fewer launches. One
preview showed the selected resource and captured the exact request that
produced the reply. One private widget stayed open through its first
refresh. We watched browser traffic from before navigation through the
second reading. A deliberately stale reply failed the reading check.
Leaking the bearer only on refresh passed that check and failed the
traffic check. We went from [24 installed cases to 22](logs/browser-test-audit.md#one-private-refresh)
and learned something new about the second request.

## When both suites got slower

Once the installed examples were cheaper, we asked why the main suite
waited for them. Both needed a working browser. Neither consumed the
other's results. We gave the installed suite one of the six available
workers and the main suite the other five.

In [one comparison](logs/browser-test-audit.md#sharing-six-workers), the
installed tests slowed from 11.6s to 16.4s and the main tests from 24.0s
to 29.0s. The developer's wait fell from 46.7s to 37.2s.

Phase timings told us where a scenario spent time. The process start and
finish times told us which work kept someone waiting. We needed both.
One of three comparisons got worse under changing load, so we kept the
individual results alongside the elapsed times. The next two local checks
took 38.1s and 41.9s. We could get below 40 seconds, but we couldn't
count on it.

## Why did the browser need a second user?

The packaged server checks need two real users. One can read the board.
The other must get a 403 without causing a single upstream read. The
browser test starts with a token for the first user. Both callers used the same
helper, so both requested two tokens.

We [made the second request throw](logs/browser-test-audit.md#what-still-waits)
before it could reach Auth0. The browser command failed before a test
started. We gave it a way to request just the allowed user's token and
left the fault in place. This time the browser rendered the board and
both protected requests returned 200. After removing the fault we ran
the packaged server checks with both users. The denials still held.

That saved one provider call. How many seconds did it save? On the last
run, authentication finished in 3.4s while Docker took 3.7s to start.
Making authentication instantaneous would still have left us waiting
for Docker.

We started with a tap that seemed to take two seconds. We ended up asking
the same question about a whole build. **What has to be true before this
can happen?** The chart needed a second reading. The browser needed one
user. The main suite never needed the installed suite to finish.
Those answers became our [four questions for test review](agents/testing.md#verification-cost).

## Can a route change a test it never matches?

We tried one more experiment before sharing the script cache across the
upgrade tests. The browser loads a release, then upgrades it. Two files
are unchanged. We expect the publisher to confirm that with two HTTP
304 responses and send no body for either file.

We added a Playwright route for `https://unused.invalid/**`. No request
went there. Both upgrade examples failed the check for those 304s.
Registering the route disabled the browser's HTTP cache. Removing it
brought the 304s back.

We [limited script reuse](logs/browser-test-audit.md#the-route-that-matched-nothing)
to seven examples that already intercepted requests. They avoided 200
downloads in a focused run. The upgrade examples kept their real browser
cache. The URL pattern told us what the helper could intercept. We had
to run the experiment to find out what else it changed.

## Who had to wait for the archive?

Two browser examples needed widgets from a real npm package. We found
another test packing the same files 36 seconds earlier. Sharing those
files saved three npm calls.

The first full check went from 94 seconds to 46. We switched back and
got 57 seconds. We switched to sharing again and got 140. Even a separate
package check swung from 32 to 118 seconds across the two trials with
sharing enabled.

One thing happened both times. Authentication and the browsers were
ready, and the dashboard had to wait for the archive. We had turned
setup for two late examples into a prerequisite for all 220.
We [removed the experiment](logs/browser-test-audit.md#when-sharing-added-a-wait).
Now when we find duplicated setup we ask when each caller needs it.

## Why was a finished build still animating?

A browser test of ten running pipelines spent 2.2 seconds checking the
result. We counted React commits during a focused repeat and saw 149
while the browser drew 65 frames. On a board full of motion, how many
of those updates did we need?

We gave the same ten panels finished builds. Then we left the page
alone and counted for one second. **152 commits.** We repeated it. 152
again. We took the start timestamps out of the finished readings. Zero.

The dashboard knew when each run started. That was enough to keep a
progress clock ticking every 20 milliseconds. Even turning the animation
off left the clock running.

Stopping it exposed something else. The “Last update” label had depended
on those renders to keep time. We gave age labels their own wake-up at
the minute when the text changes. The [finished board](logs/browser-test-audit.md#one-second-without-test-actions)
then recorded zero commits in both one-second samples. We kept the
browser test that led us there. The improvement runs on the wallboard.
