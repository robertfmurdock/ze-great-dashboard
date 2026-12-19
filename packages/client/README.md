# Ze Great Dashboard client

`@continuous-excellence/ze-great-dashboard-client` is the immutable browser artifact for Ze Great
Dashboard. The browser artifact is not an importable library. Widget authors can
[run the matching test dashboard](#test-a-request-module-in-chromium) from Node.

Use an exact version and serve the files in its `client/` directory from any static host. jsDelivr
is a known alternative CDN for this package; for example, it exposes version `0.21.0` at:

```text
https://cdn.jsdelivr.net/npm/@continuous-excellence/ze-great-dashboard-client@0.21.0/client
```

That directory contains `index.html`, hashed assets, source maps, Vite's manifest, and
`board-config.schema.json`. It has no environment values or credentials. Point the dashboard
server's `ASSET_PATH` (or the AWS package's `--asset-path`) at the directory; the server fetches
and configures `index.html` at runtime.

The server must be able to reach `index.html` and `board-config.schema.json`. Browsers load the
hashed assets directly, so a non-jsDelivr host must serve them over HTTPS with CORS that permits the
dashboard origin; `Access-Control-Allow-Origin: *` is suitable because the files are public and
environment-free. Do not replace files at a published version path.

The normal AWS deployment uses its versioned S3/CloudFront asset path. This package is the
portable alternative for jsDelivr, other npm CDNs, internal CDNs, and other static hosts. Select a
reviewed exact version, never a moving tag.

## Incubating remote widget

Serve `board-config.prerelease.schema.json` alongside the standard schema.
Boards with widgets require `ENABLE_PRERELEASE_FEATURES=true` during packaging and
on the server. This enables all incubating features, which may change or disappear.
[Approve viewers for credentialed boards](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/docs/board-configuration.md#approve-viewers-for-credentialed-access).
[Remove widgets before disabling the switch](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/docs/board-configuration.md#enable-or-roll-back-widgets).

The sibling `widgets/` directory contains `release.mjs`, its author policy `release.txt` and an example board,
`release.yaml`. For GitHub Actions, `contributors.yaml` pins `contributors.mjs` and
`contributors.txt`. This shares head commit names with external code. Both boards
pin their files to this package version on jsDelivr.
Review both files before using it. The widget can make requests across the entire
hosting origin, including unrelated packages on a shared CDN.

For private readings, prefer a dedicated HTTPS origin you control. Serve the same
files with public CORS and change both URLs. Keep both SHA-256 pins. If the
client uses jsDelivr, UNPKG is another shared origin for the widget.
See the [widget guide](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/docs/widget-author.md#choose-a-host).

## Test a request module in Chromium

See how your built widget fits a real dashboard and what happens when its
service fails. The Playwright fixture starts the matching dashboard,
pins your files and cleans up after the test. You supply the replies in
JavaScript. No API server, certificates or OpenSSL setup is needed.

### Try the example

Use Node 26 and npm 11. In an empty directory set
`DASHBOARD_VERSION` to the exact release to test, then run

```sh
npm init -y
npm install --save-dev --save-exact "@continuous-excellence/ze-great-dashboard-client@${DASHBOARD_VERSION:?set a release version}" @playwright/test @continuous-excellence/testmints-js
npx playwright install chromium
cp node_modules/@continuous-excellence/ze-great-dashboard-client/testing/queue*.mjs .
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
to register the fixture once with `const test = base.extend({ showWidget })`,
where `base` is Playwright's test and `showWidget` comes from
`@continuous-excellence/ze-great-dashboard-client/testing/dashboard.mjs`.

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
Deploy only `client/`. Keep `testing/` in your test project.

For an existing HTTPS test service, the same module also exports
`startDashboard({ board, grants, bearers, viewerApproval, prerelease: true, caFile })`.
Supply the parsed board, exact grants, disposable token map, approved viewer
policy string and optional CA path. Use `await using host = await startDashboard(settings)`
and navigate to `host.url`. In this mode you supply the publisher, test data
and service cleanup. Only the dashboard child trusts the additional CA.
