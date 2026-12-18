# Write a remote panel

**Incubating API** — The module contract, frame and example can change or disappear
without a major release. Dashboard operators must [enable all prerelease features](board-configuration.md#enable-or-roll-back-widgets)
and review your exact module before deploying it. The standalone preview below runs
outside the dashboard and cannot demonstrate its isolation guarantees.

Start from the [release display](../examples/widgets/release.mjs) and its
[source board](../boards/remote.yaml), which uses a placeholder host. To use a published
copy, follow [Use the release widget](board-configuration.md#use-the-release-widget).

## Request data on demand

For an incubating `widget-request` panel, publish a module and statement as
below. Give the operator [one manifest](../examples/widgets/incidents.json)
to [review and grant](board-configuration.md#approve-a-widget-request).
The [incident module](../examples/widgets/incidents.mjs) uses only the frame API.
It calls `await request('incidents', { severity: 'all' })` during render and
again on selection. Only request panels receive this function. They receive
`data: null`, empty public config and no pushed updates. Own refresh and show
failures. The host allows eight seconds for module download and mount together.

The UTF-8 JSON manifest (64 KiB maximum) pins the module and policy and names
one to sixteen distinct operations. Each uses `method: "POST"` and
`disclosure: "full-json"`. Put literal string fields in `body`. Set
`parameters` to the name of a new nested object and `resource` to the field
inside it that holds the operator's fixed value. List every runtime field in
`inputs` with its allowed nonempty strings. Use ASCII letters followed by
letters, digits or underscores for names (64 characters maximum). Supply all
and only those inputs on every call. For example, the incident request sends
the literal query alongside `"variables":{"service":"checkout","severity":"all"}`.
There is no interpolation, header control or destination argument.

The promise resolves to the complete parsed JSON from a successful HTTP response.
Handle application errors, including GraphQL errors, even when the promise
resolves. Transport failures, invalid JSON, denial and limits reject the promise
with a generic error. Replies belong to the live session that requested them.
A replacement loses pending replies. Use local styles and assets. The host
downloads the module and the frame verifies it before execution. Direct external
fetches are blocked, including to the module origin.

## Preview a release change

Save [preview.html](../examples/widgets/preview.html) and [release.mjs](../examples/widgets/release.mjs)
in an empty directory. From that directory, run the following command with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:8080/preview.html). Click the display or press Right Arrow to step through
a first reading, a changed version, an unchanged poll and an offline source. Click again to
recover. The first successful reading after the error has no comparison. Resize the window
to check the space your module needs. Stop the server with Ctrl+C.

To try your own HTTP value module, change the import in the preview and adapt the sample
values. Use only code you trust here. This local page runs it directly. Check the pinned
module on a [real board](board-configuration.md#remote-panels) for sandbox, network and
timeout behavior.

## Build a push widget

Export `render({ container, config, data, onData })` from one self-contained ES module.
Use the supplied frame-local element. Show something even if the first poll hasn't arrived.
Render may return a promise. Resolve after mounting content, optionally returning a cleanup
function. Cleanup runs on page hide when the browser delivers it. Never depend on cleanup
for durable work.

- `config` is the public map from the board, empty by default.
- `data` is the latest envelope or `null` while awaiting the first reading.
- Call `onData(callback)` during mount for subsequent envelopes. The host waits for async
  callbacks and keeps the newest pending reading while busy. A poll without new data may
  produce no callback. The host owns polling and retains the last confirmed source reading
  if updates fail.

Every envelope contains `panelId`, an ISO UTC `observedAt`, a nullable source `link` and
`state`. For `ok`, read `signal`. HTTP values have `type: "http-value"` and a string, number
or boolean `value`. Pipelines have `type: "pipeline-status"`, `name`, `status`, `rawStatus`
and [optional details](../packages/shared/src/envelope.ts). For `error`, read `error.kind`
and `error.message` instead. Treat all strings as text. Show failure explicitly. Use a
glyph and label for status, size to the frame viewport and respect reduced motion.

The dashboard keeps its own signal status outside your frame. It removes the frame on a
download failure, pin mismatch, uncaught exception, empty container or navigation. Startup
and each update have eight seconds to finish. Check the host notice and download Diagnostics
for the failure category. Reload the board after correcting the cause.

## Display head commit contributors

For the [contributors slot](board-configuration.md#share-head-commit-names-with-a-widget),
start with [the crew example](../examples/widgets/contributors.mjs). Use the same
`render` and `onData` functions. Here `config` is always empty. Both initial data
and each callback receive exactly this shape.

```json
{ "author": "Alex", "coAuthors": ["Sam", "Jo"] }
```

An author alone has an empty array. Preserve order and repeated names. Render
each role and name as untrusted text with an accessible label. The host supplies
no identifier, email, run details or extra network origins. Pin the module and
statement under `contributors_widget` using the procedure below.

Fit the frame viewport in a two-em row. Handle long lists within your container,
honor live reduced motion and avoid status colors. Document overflow can trigger
a host warning. Register an update callback during mount or the first update will close the frame. Finish drawing before resolving each callback. The frame stays
hidden until the latest update completes and can disappear on resize, source
failure or delayed updates. The pipeline and plain detail belong to the host.

## Choose a host

Prefer a dedicated HTTPS origin you control, especially for private readings or
authenticated services. Even with an empty `connect` list, the module can make requests
to its hosting origin. Pinning verifies the entry file. It leaves the rest of that
origin reachable, including other publishers' paths on a shared CDN.

We distribute the public showcase in the client npm package for convenience. The
packaged board uses jsDelivr. If you serve the dashboard client from jsDelivr too,
you can use UNPKG for the widget to keep the two origins separate. Replace just the
`https://cdn.jsdelivr.net/npm/` prefix with `https://unpkg.com/`. Keep the scoped
package name, exact version and `/widgets/release.mjs` path. Both are shared origins.

You can also serve the reviewed file yourself. Keep its pin across hosts and verify
the new URL delivers the same bytes. Avoid CDN transforms and moving version tags.

## Write a security and privacy statement

Publish nonempty UTF-8 text up to 64 KiB. The dashboard displays markup literally.
Use this template or the [release statement](../examples/widgets/release.txt).
Keep a version history and review the statement whenever code or data handling changes.

```text
Widget and version
Inputs and purpose
Data sent, recipients and reasons (including hosting requests)
Storage locations, retention and deletion
Private security reporting contact
```

## Publish and pin

Serve the exact reviewed bytes at a stable HTTPS path without redirects. Set
`Access-Control-Allow-Origin: *` on both public files. The download uses no credentials.
Compute the pin from the file you publish.

```sh
for file in release.mjs release.txt; do
  printf '%s sha256-' "$file"
  openssl dgst -sha256 -binary "$file" | openssl base64 -A
  printf '\n'
done
```

Use the two `sha256-` values for `widget.integrity` and `widget.security_policy.integrity`, respectively. Set `widget.security_policy.url` to the statement URL. Change the board URL and pin together on
upgrade. The browser imports verified bytes from a temporary blob URL. Bundle dependencies,
use absolute HTTPS URLs for reads and avoid relying on `import.meta.url` for the hosting origin.
Use inline styles and local DOM or SVG. External scripts, images, workers and nested frames
are blocked.

## Network and identity

For push widgets the frame has an opaque origin. Its requests carry an origin of `null`. Fetch can reach
the module origin and explicitly configured `connect` origins. Each service must permit CORS.
Do not treat a null origin as authentication. The dashboard supplies no login, access
token, proxy helper, host storage or popup flow. You own authentication to your service.
Credentialed requests can carry ambient cookies when policy permits. Browser privacy settings
may also block them. Provide a visible unavailable state.

A digest identifies the entry file. Review all its behavior, including what it does with
network responses. The sandbox cannot certify the reading, stop a CPU-bound script or
prevent all data transfers such as self-navigation.
