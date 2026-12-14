# Write a remote panel

Start from the [release display](../examples/widgets/release.mjs) and its
[board](../boards/remote.yaml). Host the file yourself. The example URL is a placeholder.

## Build one module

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

## Publish and pin

Serve the exact reviewed bytes at a stable HTTPS path without redirects. Set
`Access-Control-Allow-Origin: *` on the public module. The download uses no credentials.
Compute the pin from the file you publish.

```sh
printf 'sha256-'
openssl dgst -sha256 -binary release.mjs | openssl base64 -A
printf '\n'
```

Use the resulting line for `widget.integrity`. Change the board URL and pin together on
upgrade. The browser imports verified bytes from a temporary blob URL. Bundle dependencies,
use absolute HTTPS URLs for reads and avoid relying on `import.meta.url` for the hosting origin.
Use inline styles and local DOM or SVG. External scripts, images, workers and nested frames
are blocked.

## Network and identity

The frame has an opaque origin. Its requests carry an origin of `null`. Fetch can reach
the module origin and explicitly configured `connect` origins. Each service must permit CORS.
Do not treat a null origin as authentication. The dashboard supplies no login, access
token, proxy helper, host storage or popup flow. You own authentication to your service.
Credentialed requests can carry ambient cookies when policy permits. Browser privacy settings
may also block them. Provide a visible unavailable state.

A digest identifies the entry file. Review all its behavior, including what it does with
network responses. The sandbox cannot certify the reading, stop a CPU-bound script or
prevent all data transfers such as self-navigation.
