# Ze Great Dashboard client

`@continuous-excellence/ze-great-dashboard-client` is the immutable browser artifact for Ze Great
Dashboard. The browser artifact is not an importable library. For board validation and
Playwright previews, install [Dashboard tools](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/packages/tools/README.md).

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

For a standalone display, `widgets/weather.yaml` pairs with `weather.html`,
`weather.txt` and `weather-grants.json` in that directory. Host the HTML and
policy on a dedicated HTTPS origin. Replace the placeholder URLs and pins
using the [display guide](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/docs/board-configuration.md#approve-a-display-only-page).
The sample forecast uses no Dashboard data.

For private readings, prefer a dedicated HTTPS origin you control. Serve the same
files with public CORS and change both URLs. Keep both SHA-256 pins. If the
client uses jsDelivr, UNPKG is another shared origin for the widget.
See the [widget guide](https://github.com/robertfmurdock/ze-great-dashboard/blob/main/docs/widget-author.md#choose-a-host).
