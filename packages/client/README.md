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

Widget authors can run a real dashboard on loopback in CI. The optional
Node helper and the browser assets come from the same npm release. Serve
only `client/` in production. Keep `testing/` in your test project.

Use Node 26, npm 11 and OpenSSL on PATH. In a new directory set
`DASHBOARD_VERSION` to the exact release you want to test, then run

```sh
npm init -y
npm install --save-dev --save-exact "@continuous-excellence/ze-great-dashboard-client@${DASHBOARD_VERSION:?set a release version}" @playwright/test @continuous-excellence/testmints-js
npx playwright install chromium
cp node_modules/@continuous-excellence/ze-great-dashboard-client/testing/queue.spec.mjs .
npx playwright test queue.spec.mjs
```

The queue example serves a disposable HTTPS API and supplies pinned module,
dependency and policy responses through Playwright. It checks the frame,
the request body and bearer, and what viewers see when the credential is
revoked. Signed viewer cases call the proxy directly. No live account is required.

To adapt it, copy `testing/fixture.mjs` beside the spec, change its import
in the spec to `./fixture.mjs` and put your built files beside it. Update
the file names, manifest, policy, routes and assertions. Pin reviewed bytes
before serving them so a changed dependency still fails its original pin.

In an async test with a Playwright page, use the helper like this

```js
import { startDashboard } from '@continuous-excellence/ze-great-dashboard-client/testing/dashboard.mjs'

export async function inspectPanel(page, settings, inspect) {
  await using dashboard = await startDashboard(settings)
  await page.goto(dashboard.url)
  await inspect(page.frameLocator('iframe'))
}
```

Pass the parsed board as `settings.board`, the administrator's grants array
as `grants`, the credential name to disposable token map as `bearers` and
the reviewed viewer approval string as `viewerApproval`. Use `public` only
for a board accessible to anyone on the test machine. Set `prerelease: true`
to enable `ENABLE_PRERELEASE_FEATURES=true` in the child. It defaults off,
which rejects widget grants.

For your own HTTPS API, set the same exact endpoint on the request panel
and its grant. Supply the API's test token under the grant's credential name.
For a private CA, pass its absolute PEM path as `caFile`. Only the child
trusts that additional CA. Browser trust is unchanged. Keep tokens out of
board data, browser fixtures and logs. Use an isolated machine and disposable
data. Authorized viewers can submit arbitrary bodies to the granted endpoint.

`await using` stops the dashboard and its asset server even when the test
throws. Alternatively await `dashboard.close()` in a finally block. You own
the API, test data, publisher routes and their cleanup.
