# Ze Great Dashboard tools

Check a board before deployment or see your built widget on a local dashboard.
Use Node 26 and npm 11. In your project, set `DASHBOARD_VERSION` to the exact
dashboard release you target. For a new directory run `npm init -y` first.

```sh
npm install --save-dev --save-exact "@continuous-excellence/ze-great-dashboard-tools@${DASHBOARD_VERSION:?set a release version}"
```

This installs the matching browser assets automatically. You can validate
boards without Playwright, AWS credentials or a running dashboard.

## Validate a board

Save your [board configuration](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/docs/board-configuration.md)
as `board.yaml`, including its first-line schema modeline. Run

```sh
npx ze-great-dashboard-tools validate --board-config board.yaml
```

A valid board prints JSON with `valid: true` and `viewerPolicy.approval`.
Invalid input exits with an error. This checks the board schema and supported
proxy operations locally. You still need to verify deployment settings,
credentials and upstream access at startup.

For a preview board, match the server's prerelease setting. To inspect
the viewer policy, run this in a private terminal. The report can include
subject IDs and claim values. The administrator decides which policy to approve.

```sh
ENABLE_PRERELEASE_FEATURES=true npx ze-great-dashboard-tools validate --board-config board.yaml --viewer-policy
```

## Test a request module in Chromium

See how your built widget fits a real dashboard and what happens when its
service fails. The Playwright fixture starts the matching dashboard,
pins your files and cleans up after the test. You supply the replies in
JavaScript. No API server, certificates or OpenSSL setup is needed.

### Try the example

The example uses Playwright and Testmints. After installing tools, run
these commands from your project root.

```sh
npm install --save-dev --save-exact @playwright/test @continuous-excellence/testmints-js
npx playwright install chromium
cp node_modules/@continuous-excellence/ze-great-dashboard-tools/testing/queue*.mjs .
npx playwright test queue.spec.mjs --ui
```

Run **two rows on a laptop without scrolling**. At 1366 × 768 the panel
spans five columns and two rows (`size: [5, 2]`). Inspect the snapshot at the
last assertion. You should see all of “42 open” before scrolling. Compare
the compact, wide and service unavailable cases. For CI omit `--ui`.

In `queue.spec.mjs`, `expectReading` checks the text first. A matching
reading can still sit below the frame. `toBeInViewport({ ratio: 1 })`
checks that the entire output box fits through the frame and the surrounding
panel. Inspect the snapshot for overlapping content and readable type.

### Use your own build

In the laptop test, point `widget` at your built ES module and return a
representative service reply from `respond`. Replace `'42 open'` with your
expected text. If your reading uses a different role, change the locator
in `expectReading` to target the element containing just that reading.

In an existing Playwright suite, register the fixture once.

```js
import { test as base, expect } from '@playwright/test'
import { showWidget } from '@continuous-excellence/ze-great-dashboard-tools'

const test = base.extend({ showWidget })
```

Inside a test that receives `{ page, showWidget }`, set the viewport before loading the widget.

```js
await page.setViewportSize({ width: 1366, height: 768 })
const panel = await showWidget({
  widget: './dist/index.js',
  resource: 'orders',
  size: [5, 2],
  respond: () => ({ count: 42 }),
})
const reading = panel.getByRole('status')
await expect(reading).toHaveText('42 open')
await expect(reading).toBeInViewport({ ratio: 1 })
```

- Use a file path relative to the test process. For relative module imports,
  list their paths from the entry directory in `imports`, e.g. `['format.js']`.
- `resource` sets the public label in `config.resource` and the matching test
  grant. It defaults to `queue`. Try `orders` in the example to see “Review orders”.
- `size` defaults to six columns by four rows on the desktop 12×12 grid.
  Change the Playwright viewport to exercise responsive layouts.
- `respond` receives the original request body as text on every call.
  Return JSON data for success. Use `respond: () => Response.error()` to
  simulate an outage. If the callback throws or rejects, Playwright reports
  the original error at teardown, even if your widget shows its fallback.

Use synthetic data only. The fixture enables prerelease features on a public
loopback board. Other local processes can trigger your reply function through
the proxy. The dashboard checks the grant before calling your function in
the test process. Playwright supplies the module files. This checks the frame
and proxy without testing upstream TLS, login or hosting. External images are blocked.
Keep this package in your test project. Deploy the widget separately.

For an existing HTTPS test service, the same module also exports
`startDashboard({ board, grants, bearers, viewerApproval, prerelease: true, caFile })`.
Supply the parsed board, exact grants, disposable token map, approved viewer
policy string and optional CA path. Use `await using host = await startDashboard(settings)`
and navigate to `host.url`. In this mode you supply the publisher, test data
and service cleanup. Only the dashboard child trusts the additional CA.

## Test a widget inside a build

Install tools, Playwright, Testmints and Chromium as above. In a clean project
copy the starter and its five modules. Omit `--ui` in CI.

```sh
testing=node_modules/@continuous-excellence/ze-great-dashboard-tools/testing
for file in build.spec.mjs check-progress.mjs contributors.mjs queue.mjs crew-art.mjs commit.mjs
do
  cp "$testing/$file" .
done
npx playwright test build.spec.mjs --ui
```

Open the check example. Step from two finished checks to three. The failed
check should stay readable beside the count. Replace `widget` with the path
to your built module and change the assertions to match its output.

Register `showBuildWidget` with `base.extend({ showBuildWidget })` in place
of `showWidget` for these tests. Inside a test receiving `{ showBuildWidget }`,
try a missing check.

```js
const { panel, frame, update } = await showBuildWidget({
  widget: './check-progress.mjs',
  reading: 'check-progress',
})
await expect(frame.getByText('2 of 3 checks finished')).toBeVisible()
await update({ checks: { Build: 'failure', Tests: 'success' } })
await expect(panel.getByText(/Check not found: Analysis/)).toBeVisible()
await expect(frame.owner()).toHaveCount(0)
```

Choose one mode for the widget.

- `reading: 'check-progress'` starts with Build failed, Tests passed and
  Analysis running. Set `build.checks` to select your own names and states
  (`running`, `success`, `failure` or `missing`). The initial names stay
  fixed. Omitting one on update also marks it missing.
- `reading: 'contributors'` starts with Alex and Sam. Set
  `build.contributors` to `{ author: 'Lee', coAuthors: ['Pat'] }` or `null`.
- Use `reading: ['headSha']` for a reading module or
  `transfer: ['headSha', 'author', 'coAuthors']` with `respond` for a lookup.
  Choose any nonempty subset. The commit example tests names after a failed
  lookup. Set `build.headSha` to a full 40-digit hexadecimal SHA or `null`
  for missing evidence. Omit it to generate a different SHA on every run.
- For a service, omit `reading` and use `respond`, `resource` and `imports`
  as in the queue example. The module receives no build data. A build
  update alone won't refresh the service.
- To let a module send names to a service, use `transfer: 'contributors-v1'`
  with `respond`. Omit `reading`. This supplies one local
  grant and starts a fresh frame on each new run. Try the artwork example
  with your own response. The `showBuildWidget` preview blocks external
  images, so check that names remain readable without them. To test actual
  portraits, use a local preview board with
  [image approval](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/docs/board-configuration.md#approve-external-images)
  on the matching transfer grant.

```js
const { frame } = await showBuildWidget({
  widget: './crew-art.mjs',
  transfer: 'contributors-v1',
  resource: 'night',
  respond: () => ({ badges: ['🌙', '⭐'] }),
})
await expect(frame.getByRole('listitem').first()).toContainText('🌙')
```

Use one preview per test. Set `build.branch` (default `main`) and `build.status`
(`running` by default, `success`, `failure` or `unavailable`). Wait for the
visible result or fallback before calling `update(change)`. Each change
creates a new run and replaces only the supplied fields, including the
whole checks map or contributor record. The fixture advances Playwright's
page clock to poll the build. Wait for the new output with locator assertions.

Change `size` (default `[6, 10]`) or the page viewport to test fit. When
space runs out the native `panel` remains available to inspect. Check the
board warnings and try the failed check with Enter. As above, use only
synthetic data. The public loopback board runs the real preview checks
with disposable grants and local workflow replies. No GitHub account is needed.

## Test a scheduled read

For a request module, set `shareReads: true` in `showWidget` or
`showBuildWidget` to supply a local grant for `watch`. Omit the option
to test the module's fallback. With `transfer` and `shareReads: true`,
`commit.mjs` starts a lookup and watches a roster on the same service.
Have `respond` return `{ label: 'Reviewed' }` for a commit and
`{ members: ['Pat'] }` for a roster. The installed `build.spec.mjs`
shows a failed lookup alongside a working roster.

For a watch alone, copy the sample module into your test project.

```sh
cp node_modules/@continuous-excellence/ze-great-dashboard-tools/testing/watch.mjs .
```

In a test receiving `{ page, showBuildWidget }`, advance the page clock
after the first result to check the next scheduled read.

```js
let count = 0
const { frame } = await showBuildWidget({
  widget: './watch.mjs',
  shareReads: true,
  respond: () => ({ count: ++count }),
})
const output = frame.getByRole('status')
await expect(output).toHaveText('1 open')
await page.clock.fastForward(60_000)
await expect(output).toHaveText('2 open')
```

The build fixture installs the clock. For a standalone module, call
`await page.clock.install()` before `showWidget`. These starters exercise
one instance. Use a board with two approved copies and count upstream
calls to confirm sharing between panels.
