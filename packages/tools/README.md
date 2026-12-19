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

Run the compact, wide and service unavailable cases. Inspect the dashboard
snapshot at the last assertion in each. Try shrinking the compact panel to
`[3, 2]` at the default laptop viewport. The header can leave the reading
out of view even when the text matches. For CI omit `--ui`.

### Use your own build

Change `widget` in the spec to your built ES module, return your service's
JSON from `respond` and check the text and visibility of your own reading.
The example uses Testmints. In an existing Playwright suite you only need
to register the fixture once.

```js
import { test as base, expect } from '@playwright/test'
import { showWidget } from '@continuous-excellence/ze-great-dashboard-tools'

const test = base.extend({ showWidget })
```

Inside a test that receives `{ showWidget }`, the entire setup is

```js
const panel = await showWidget({
  widget: './dist/index.js',
  resource: 'orders',
  size: [4, 5],
  respond: () => ({ count: 42 }),
})
await expect(panel.getByRole('status')).toBeInViewport({ ratio: 1 })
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
