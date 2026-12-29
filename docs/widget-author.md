# Write a remote panel

**Incubating API** — The module contract, frame and example can change or disappear
without a major release. Dashboard operators must [enable all prerelease features](board-configuration.md#enable-or-roll-back-widgets)
and review your exact module before deploying it. The standalone preview below runs
outside the dashboard and cannot demonstrate its isolation guarantees.

Start from the [release display](../examples/widgets/release.mjs) and its
[source board](../boards/remote.yaml), which uses a placeholder host. To use a published
copy, follow [Use the release widget](board-configuration.md#use-the-release-widget).

For request modules, [test a built widget in Chromium](../packages/tools/README.md#test-a-request-module-in-chromium)
with the packaged dashboard and sample replies. Try different panel sizes and a service outage.

## Publish a display

For a self-contained application, start with the [sample forecast](../examples/widgets/pages/weather.html)
and [author statement](../examples/widgets/pages/weather.txt). Give the operator
the two public HTTPS URLs for [display approval](board-configuration.md#approve-a-display-only-page).
Allow Dashboard to frame the page on your dedicated origin. The sandbox allows
scripts and same-origin access. Explain storage and data sharing in your policy.
Viewers can follow the policy link in Security details. No policy download,
manifest or message channel is required. Show failures and data age inside
your application. Keep interactions within one document.

If the administrator wants an HTML check, serve stable HTML with credential-free
CORS GETs from Dashboard and no redirects. Calculate the pin over the exact
HTML bytes. For the sample from the repository root, run

```sh
printf 'sha256-'
openssl dgst -sha256 -binary examples/widgets/pages/weather.html | openssl base64 -A
printf '\n'
```

The administrator adds the result as `integrity` in the display grant.
Coordinate pin updates with deployments. The protocol below applies to
request pages only.

## Publish a page

For a preview request panel with its own build and dependencies, compare
[the inline application](../examples/widgets/pages/v1.html) with
[the second release](../examples/widgets/pages/v2.html). It imports
[the chart](../examples/widgets/pages/chart.js) on demand. Serve each
release in a fresh immutable HTTPS directory on a dedicated origin.
Include the [policy](../examples/widgets/pages/policy.txt) and allow
the dashboard origin to frame the HTML. Serve identical static HTML
for navigation and verification. Allow credential-free CORS GETs for
HTML and policy without redirects. The iframe suppresses the referrer
and allows scripts and same-origin access. You own storage, CSP,
dependencies and any onward sharing. Disclose these in the policy.

Use the browser's MessageChannel as in the example.

1. Transfer one port to the parent with the string `widget-page-v1`.
   The example sends only this greeting and an unused port to any parent.
   Specify your dashboard origin as the target if known. Treat parent
   messages as untrusted input. Only the expected window and exact page
   origin can connect to the dashboard.
2. Receive `{ resource }` on your retained port. Send the string `ready`
   there when the interface can be used. Verification of the policy has
   eight seconds, then HTML verification and startup share eight seconds.
3. Send `{ type: "request", id: 1, body: "{}" }` on that port. Choose a
   distinct safe integer for each request and build the complete body
   string yourself. Match `{ reply: 1, result }` or
   `{ reply: 1, failed: true }` by ID. Handle application errors inside
   successful JSON too. Keep interactions within the document. Navigation
   ends the session.

Use the [page board](../boards/publisher-page.yaml) as a template. Compute
SHA-256 pins over the published HTML and policy bytes, then over the exact
UTF-8 JSON manifest string. For example, from the repository root, with
your single-line JSON saved as `manifest.json` without a trailing newline,

```sh
for file in examples/widgets/pages/v2.html examples/widgets/pages/policy.txt manifest.json
do
  printf '%s sha256-' "$file"
  openssl dgst -sha256 -binary "$file" | openssl base64 -A
  printf '\n'
done
```

Give the operator the files and manifest for [independent approval](board-configuration.md#approve-a-publisher-page).
A digest checks one download. It cannot guarantee what executes during
navigation or what a later import returns.

## Match the dashboard palette

Pages and modules can keep their own design. To echo the dark dashboard,
copy this CSS into your frame. It needs no downloads. The frame inherits
no dashboard styles, so the colors are a snapshot. Future theme changes
and the viewer’s board density won’t update them. A visual match conveys
no approval. Leave host status and security details to Dashboard.

```css
.reading {
  box-sizing: border-box;
  min-height: 100vh;
  color-scheme: dark;
  color: white;
  background: var(--reading-surface, #1a1a19);
  font:
    clamp(1rem, 1.1vw + 0.5rem, 1.75rem) / 1.4 ui-sans-serif,
    system-ui,
    sans-serif;
  padding: 0.5rem;
  overflow-wrap: anywhere;
}
.reading .warning {
  background: #fab219;
  color: #12140f;
  padding: 0.06em 0.32em;
  border-radius: 0.2em;
  font-weight: bold;
}
.reading button {
  margin: 0.35em;
}
.reading :focus-visible {
  outline: 2px solid white;
  outline-offset: 2px;
}
```

In a standalone display page, put the CSS in the style block if your
page policy permits inline styles. Otherwise use your own stylesheet.

```html
<!doctype html>
<meta charset="utf-8">
<title>Dispatch</title>
<style>
  body { margin: 0; }
  /* Paste CSS here */
</style>
<main class="reading">
  <span class="warning">⚠ Delayed</span> Northbound train
</main>
```

In a module, include the CSS in the pinned entry.

```js
export function render({ container }) {
  const style = document.createElement('style')
  style.textContent = `/* Paste CSS here */`
  const reading = document.createElement('div')
  reading.className = 'reading'
  reading.textContent = 'Next train in 5 minutes'
  container.replaceChildren(style, reading)
}
```

Here `vw` measures the frame width. Two panels on one wall can have
different type sizes. Try long names at the smallest size you support.
Reserve status colors for meaning and pair each with a symbol and words.
To change the surface, add `.reading { --reading-surface: #12140f; }`
and recheck text and focus contrast. Remove the copied CSS to opt out.

## Follow Pause motion

Preview request widgets can share the board's **Pause motion** control.
Start still. Run animation only while both the viewer's pause and the live
`prefers-reduced-motion: reduce` media query are false. Listen for changes
to both, preserve position and keep showing new readings and errors while
paused. Dashboard sends the viewer's choice. Only your code can stop motion.

Modules receive `onMotionPaused` in `render`. Pages can copy the
[page helper](../examples/widgets/page-motion.mjs) and call
`const onMotionPaused = pageMotion(port, initial)` once in the initial
resource handler. Pass the retained port and the message's `data`.
Keep matching request replies by ID in your own handler.

When available, call `onMotionPaused(callback)` before starting animation.
It calls back immediately with the current boolean, then on changes for
the life of the frame. If the function is absent, supply a local control.
Display-only pages have no channel.

Try the [module](../examples/widgets/motion.mjs) alone or serve it and
the helper beside [the page](../examples/widgets/motion.html). Both examples
send `{}` once and expect a reading such as `{"count":4}`. Use the corresponding
entry point and your own policy when preparing pins and requesting approval.

If you implement the page protocol directly, check for a boolean
`motionPaused` in the initial resource message. Even `false` means Dashboard
supplies the control. Apply it immediately, listen for `{ motionPaused }`
and send the string `watch-motion` on the same port. The host replays the
latest state, then sends changes. Ignore repeated values. Skip the
subscription when the initial field is absent.

## Request data on demand

For an incubating `widget-request` panel, publish a module and statement as
below. Give the operator [one manifest](../examples/widgets/incidents.json)
to [review and grant](board-configuration.md#approve-a-widget-request).
The [incident module](../examples/widgets/incidents.mjs) uses only the frame API.
It builds the GraphQL document and variables in JavaScript and calls
`await request(JSON.stringify({ query, variables }))` on mount and selection.
Only request modules receive this function. Independent requests receive `data: null`,
`config.resource` (the public label, here `checkout`) and no pushed updates.
For one-shot requests, own refresh and show failures. For repeated reads,
consider [the dashboard schedule](#follow-one-dashboard-schedule).
The host allows eight seconds for module
download and mount together.

Use the same module for a whole panel and an
[independent block in a build](board-configuration.md#show-an-independent-request-inside-a-build).
The administrator [approves each build separately](board-configuration.md#approve-an-embedded-widget).
You can reuse the same files and manifest.
The host preserves your frame on ordinary polls and run changes while
space allows. It never sends build data or requests a refresh for a new
run. Test a compact iframe with keyboard controls. Losing room closes the
session and cancels pending work in the browser. It cannot undo a POST
already received upstream. Keep startup requests safe to repeat.
Use the [installed build starter](../packages/tools/README.md#test-a-widget-inside-a-build)
to test your module with local service replies while the build is unavailable.

The UTF-8 JSON manifest (64 KiB maximum) pins the module and policy and declares
`disclosure: "full-json"`. Keep request text in the module. Pass one string to
`request(body)`. The server forwards the text unchanged as an `application/json`
POST to the granted destination. The administrator chooses bearer or
[anonymous access](board-configuration.md#approve-a-widget-request). The 8 KiB browser limit
includes the escaped body and binding fields. Any viewer can submit a different
body. Filters and resource labels provide no access control. The service or
gateway must enforce API permissions.

The promise resolves to the complete parsed JSON from a successful HTTP response.
Handle application errors, including GraphQL errors, even when the promise
resolves. Transport failures, invalid JSON, denial and limits reject the promise
with a generic error. Replies belong to the live session that requested them.
A replacement loses pending replies. Use local styles and assets. The dashboard checks the
author statement before starting the frame. The browser loads modules
directly from the listed publishers and checks their hashes. The frame
blocks direct API connections, including to the module origin.

### Look up artwork for the current crew

The [crew artwork module](../examples/widgets/crew-art.mjs) uses a
[single transfer grant](board-configuration.md#approve-contributor-names-for-a-service).
Its `render({ container, data, config, request })` receives
`data: { author, coAuthors }` alongside the usual request API. Preserve
order and duplicates. Names cannot reliably identify accounts. The
dashboard keeps the run ID and commit outside the frame.

Render the names first. The example sends
`JSON.stringify({ theme: config.resource, names: [data.author, ...data.coAuthors] })`
to the service and renders the returned badges as text. Describe this
transfer in your [policy](../examples/widgets/crew-art.txt). Keep the
names legible if the service fails or returns incomplete data.

Fetch on mount and offer a refresh control for changes to the artwork.
Repeated build polls with the same run, commit and ordered names keep
the frame. A change to any of them starts a fresh session, even if a
previous lookup is pending. Do not wait for an `onData` update in this
mode. A loss of space or source evidence can end the session. Use
repeatable requests and [test the transition locally](../packages/tools/README.md#test-a-widget-inside-a-build).

### Look up the displayed commit

Choose [head commit fields](board-configuration.md#choose-head-commit-fields)
with your board owner. A reading module receives the selection in `data`
and later `onData` callbacks. A service module receives it on mount
alongside `request`. A different run, commit or selected value replaces
the service frame. Do not send a request from a reading-only module.

For `transfer: [headSha, author, coAuthors]`, the
[commit example](../examples/widget-test/commit.mjs) displays available
names and sends `JSON.stringify({ commit: data.headSha })` once when a
SHA is present. It uses the service label if available. A failed lookup
leaves the names intact.

With [sharing approval](board-configuration.md#share-scheduled-reads)
the same module can also receive `watch`. Start both operations without
waiting for the lookup. The example watches
`JSON.stringify({ roster: config.resource })` and displays the returned
`members` separately. Omitting the SHA from this read lets builds with
different commits share a schedule. Return the unsubscribe function.
If `watch` is absent, keep the lookup and omit the roster.

Describe all received data and the destination
in your policy. Keep the host's native status and request failure visible.

Each field may be absent. Never carry an old value into a new update
or look up a moving branch tip. The SHA identifies the displayed run's
commit. It cannot prove a name belongs to an account. Try the
[installed example](../packages/tools/README.md#test-a-widget-inside-a-build)
before publishing.

### Follow one dashboard schedule

Use `watch(body, receive)` when several copies of a request module ask
the same read-only question. The [queue example](../examples/widget-test/watch.mjs)
renders a waiting message, subscribes once and returns the stop function
as its cleanup. Request [approval for each placement](board-configuration.md#share-scheduled-reads).
Older hosts and grants without this option omit `watch`. Show an explicit
fallback or use your existing one-shot flow when the function is absent.

Pass the same string on each instance, including whitespace. The first
subscriber starts a read. A second subscriber can join while it runs.
If the reply has already arrived, the next subscriber waits for the
next board refresh. Render immediately so waiting for that refresh
cannot exhaust the eight-second startup budget.

- On `{ state: 'received', result }`, inspect the full JSON for application
  errors before drawing. On `{ state: 'error' }`, show the outage. The
  schedule continues after a service failure. Skip your own retry timer.
- Use one active watch per frame. Call the returned function before
  switching filters. Clear the previous result, then subscribe with the
  new body. Keep the callback short and handle failures in your own code.
  A slow asynchronous paint can outlive its selection.
- Keep actions and one-off queries on `request(body)`. Each call remains
  independent. Never use a watch for a write. When both APIs are in use,
  Dashboard shows separate failure and age indicators for **Request**
  (one-shot calls) and **Shared** (the subscription). Each age starts at
  its last successful response. An application error in a JSON reply still
  counts as a response. Show each result's meaning in the widget.
  Stopping the watch clears only the subscription's age and failure.

Try the [installed fixture](../packages/tools/README.md#test-a-scheduled-read)
with and without approval. To verify sharing, load two approved instances
on one board and count requests at a test service over multiple refreshes.
Switch one filter to see the two schedules separate.

### Display optional avatars

In a request manifest, add an optional top-level `images` object alongside
`widget` and `disclosure`. For example, this is the value of `images` for
a directory that sends member IDs to one provider.

```json
{
  "origins": ["https://avatars.example.org"],
  "reason": "Show team avatars. Each image path contains a member ID."
}
```

List 1–16 exact canonical HTTPS origins without paths, trailing slashes or
wildcards. Describe the purpose and expected URL contents in 1–512 characters.
Include shared hosting and possible redirect recipients in the author statement.
Regenerate the manifest pin and request [administrator approval](board-configuration.md#approve-external-images).
All images start blocked. Every approved origin can receive private data in
URLs, even when decoding fails. This permission adds no fetch or script access.

For [build transfers](#look-up-the-displayed-commit), include the selected
commit fields and service replies in that review. Two instances sharing a
roster can have different image permissions. Handle a blocked portrait in
each frame and keep the name visible. Your module chooses how to match
artwork to people.

Keep names and status visible independently of images. The
[directory example](../examples/widgets/directory.mjs) posts `{"directory":true}`
and expects a JSON response with `name`, `status` and an HTTPS `avatar` URL.
It replaces the initial only after the image loads.

### Reuse code across request panel releases

Give stable modules their own content-addressed URLs. From a source checkout
with Node 26, build two versions of the [incident example](../examples/widgets/build-incidents.mjs).
Replace the example HTTPS directory with your own, keeping the trailing slash.

```sh
node examples/widgets/build-incidents.mjs https://widgets.example.org/incidents/ out/a First v1
node examples/widgets/build-incidents.mjs https://widgets.example.org/incidents/ out/b Second v1
```

Each command prints the SHA-256 pin for its exact `manifest.json`. Publish
the first directory's three modules and policy under the given URL. For the
second release upload only the new entry. Give the operator the new manifest
and pin. Changing the last argument to `v2` builds a new runtime instead.

For your own build, hash the final bytes. List every dependency, including
static and dynamic imports, in the manifest's `widget.imports` array.
Give each file a distinct canonical HTTPS `url` and SHA-256 `integrity`.
For request widgets, the entry and dependencies can include fixed public
queries. For example, pin `https://widgets.example.org/variant.js?k=b&k=a%2Fb`
for `import './variant.js?k=b&k=a%2Fb'` from the same directory. Preserve
parameter order, repeated keys and encoding. List each variant separately
with the digest of its bytes. Keep secrets out of URLs. A query change
requires a new manifest pin and administrator approval even if the bytes
stay the same. Leave queries off policy URLs, API endpoints and push modules.

Use relative imports as usual. For a bare import, set the file's optional
`name` to the exact string your module imports. For example, give the
reviewed JSX runtime file `"name": "react/jsx-runtime"` for
`import { jsx } from 'react/jsx-runtime'`. Static and dynamic imports also
accept simple names like `runtime`, scoped names like `@emotion/css` and
scoped subpaths like `@team/ui/client`. List each dependency separately.
Mapping `@team/ui/client` leaves `@team/ui/server` unresolved.

Keep names unique and at most 64 characters including separators. After
an optional `@scope/`, use one or more slash-separated segments. Each
segment and the scope must start with a lowercase ASCII letter and contain
only lowercase ASCII letters, digits or hyphens. Omit trailing slashes.
Changing a name requires a new manifest pin and administrator approval.

Use at most 17 distinct HTTPS origins across the entry and all dependencies,
including deferred imports. Files on the same origin count once. Policy and
image URLs do not count toward this limit. There is no separate file limit
within the 64 KiB manifest. Review request counts, download and decoded
sizes and time to first render on your target displays. Budget for a full
download even when only the entry changes.

The browser must support import map integrity
and CSP hashes for external modules. Test the actual target browsers.
A rejected entry or static dependency shows “Widget module unavailable”.
Serve JavaScript with a module MIME type such as `text/javascript` and
`Referrer-Policy: no-referrer` on all code responses.

### Cache and withdraw a request module

Keep each version URL bound to the reviewed bytes. Publish changes at new URLs.
Allow credential-free CORS on all responses, including 304. Serve code
with a strong ETag for each representation and `Cache-Control: no-cache`.
Honor `If-None-Match` only while the file is available. A retained browser
copy can then pass validation without another body transfer. Eviction or a
missing validator can cause a full download. Serve the policy with
`Cache-Control: no-store`. Purge intermediary caches on withdrawal and
return 404 or 410 for the removed URL, even on conditional requests.

On a new load the dashboard fetches the statement first. If it fails, the
widget cannot start. The browser then checks the entry and static imports.
A missing required helper also blocks startup. Deferred imports are checked
when requested. Earlier long-lived responses can remain fresh in browser
caches even after you change headers. Open frames can keep running loaded
code. Only the [administrator](board-configuration.md#approve-a-widget-request)
can remove the dashboard grant and replace all serving instances to stop
new API calls. Neither step recalls data already delivered.

### Measure an entry-only update

Budget for another full download until you measure reuse on the target display.
Even with identical files, a fresh browser profile or cache eviction can cost
the full amount. Use the display's normal HTTPS trust settings. Ignoring
certificate errors in a Chromium test [changed the result](logs/remote-panels.md#2026-12-18--entry-only-updates).

1. Publish two approved versions of the [chart example](#load-a-chart-on-demand)
   with different labels and entry URLs. Compare both manifests and published
   files. Keep the runtime and chart URLs, bytes and integrity pins identical.
2. Start with a fresh profile and caching enabled. Record the browser version,
   board and publisher origins. Open the first board, check its label and open
   the chart. In the same tab navigate to the replacement, confirm the new
   label and open the chart again. Check that the data appears both times.
3. Match browser network records to publisher or CDN edge logs. Separate
   policy, entry and runtime at startup from chart on expansion. Record each
   URL, Cache-Control, ETag, If-None-Match, response status and body bytes.
   A matching validator and 304 save the body but still cost a round trip.
   A 200 with bytes at the edge means another download, even if the origin
   saw nothing. Count local reuse only with browser cache evidence and a
   working display. A missing request alone could mean the chart failed.

### Load a chart on demand

From a checkout with Node 26, build the [history example](../examples/widgets/history/summary.js).
Replace the HTTPS directory and keep the trailing slash.

```sh
node examples/widgets/build-incidents.mjs https://widgets.example.org/incidents/ out/history History --history
```

Publish the three modules and policy as above. Give the operator the printed
pin and exact manifest for [approval](board-configuration.md#approve-a-widget-request).
This example expects a GraphQL `incidentDays(service: $service)` query returning
`date` and nonnegative integer `count` rows in chronological order. It shows
the last row and charts the same snapshot without another API request.

The [summary](../examples/widgets/history/summary.js) and
[chart](../examples/widgets/history/chart.js) both import `./runtime.js`.
Keep these relative filenames together. Use a new release directory if
their contents change so older manifests can still resolve their pins.
The browser loads the chart on expansion and shares the same runtime.

```js
const { chart } = await import('./chart.js')
```

Catch failures and display an unavailable state. Explain when the chart
loads in your author statement. Publishers can observe selection, timing
and request URLs.

**Migrating the deferred preview** — Replace `importModule('chart')`
with the native import above, remove `lazy` from each manifest entry,
rebuild the pins and submit the updated manifest for a new grant.
Existing named static imports continue to work.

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
Use the supplied frame-local element. On the dashboard, the frame starts only after
the host confirms delivery for the first reading. Credentialed sources require
[administrator approval](board-configuration.md#approve-a-widget-reading) of
your module, policy and reading scope. For a contributor slot or selected
check counts, the administrator also [names each approved board and panel](board-configuration.md#approve-an-embedded-widget),
even for public sources.
Render may return a promise. Resolve after mounting content, optionally returning a cleanup
function. Cleanup runs on page hide when the browser delivers it. Never depend on cleanup
for durable work.

- `config` is the public map from the board, empty by default.
- `data` is the approved source envelope. Duration estimates derived from the
  browser's previous observations stay in the built-in display.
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

## Test inside a build panel

Use the [installed Playwright starter](../packages/tools/README.md#test-a-widget-inside-a-build)
to inspect your module beside native build details in Chromium. Supply
sample contributors, change check results or answer a service request.
Check the host warning and keyboard access when the frame no longer fits.
Try your published module on a board with
[adaptive placement](board-configuration.md#place-a-build-detail-beside-status).
Respond to changes in the frame's own viewport. Moving below the status
can make the same frame wider and shorter without calling `render` again.
For a compact build transfer, design for a frame as small as 96×44 CSS
pixels at the default text size. For example, use two 30 px portraits
with accessible names and omit repeated captions in a short frame.
Check the actual viewport inside the module. Dashboard measures host
space and cannot tell whether cross-origin content clips.

## Display selected checks

Try [the module](../examples/widgets/check-progress.mjs) and
[policy](../examples/widgets/check-progress.txt) with the
[check preview](../examples/widgets/check-progress-preview.html).
Serve these files like the standalone preview above. Open
[the progress example](http://127.0.0.1:8080/check-progress-preview.html)
in a short, wide window. Click or press Right Arrow to change the count.
This local preview runs your code directly with invented counts.

Choose [check-progress](board-configuration.md#show-a-selected-build-reading).
`data` and each `onData` update contain just `{"completed":2,"total":3}`
for two finished and one running check. Failure counts as completion.
Render the initial data, register a subscriber and finish painting before
its promise settles. The dashboard hides the frame until it acknowledges
the latest reading. The host provides empty config and no request API.
The module can still contact its own origin. Keep the text readable
beside the graphic in a compact row and leave outcomes to the host.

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

For both `contributors_widget` and `reading: contributors`, the host skips
consecutive identical credits within a mounted session. Changing the author,
reordering co-authors or adding or removing a repeated name changes the
reading. While a callback runs, the host keeps only the newest pending
reading. Use `onData` to update the credits. It cannot tell you when a poll
finished or a new build started. A fresh mount always gets initial data.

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
