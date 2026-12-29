# Let a widget follow production

By default an administrator approves each [request package](board-configuration.md#approve-a-widget-request)
or [embedded reading](board-configuration.md#approve-a-widget-reading).
Keep doing that if you need to review every change. A protected deployment
job can issue each exact approval if you trust everyone who can promote
code for that widget with the **entire API reply** or **selected build data**.
Even a change described as a UI fix can read that data. A digest proves
which bytes you got. It cannot establish what those bytes will do.

The preview [job example](../examples/widgets/production-release.mjs) can
generate a standalone checkout panel and its grant, or
[update one embedded module](#update-one-embedded-module) in a reviewed
board configuration. It runs from a built Dashboard checkout and uses
the workspace's shared schema. It is an example for the administrator
to adapt. There is no background updater or new server setting.
Display-only pages and releases with image permissions are outside this example.

## Choose which releases to trust

Omit `trustedPageOrigin` from the administrator policy to accept only modules.
For a [request page](board-configuration.md#approve-a-publisher-page), first
review **everyone who can deploy to its dedicated HTTPS origin**. Any of
them could receive the full reply. The job and browser each check an HTML
download. Navigation can return different HTML, and the publisher controls
scripts, storage and onward sharing. Use a pinned module if Dashboard must
enforce executable integrity.

For page-only releases, include both `origin` and `trustedPageOrigin`
in the [protected settings](#configure-a-protected-job) returned by
`administrator()`. For example, if your publisher serves pages from
`https://pages.example.org`, set both fields to that string.

Use the exact same origin without a trailing slash. The job refuses a
mismatch or an API endpoint on that origin. You must verify that the
origin is dedicated and separate from Dashboard and signed-in applications.
Keep this approval independent of the board and publisher. The job adds
`page_origin` to each exact grant. No extra server setting is needed.

## Try the workflow locally

Use a disposable checkout with Node.js 26+, npm 11+, OpenSSL and Docker
Compose. From the root run these steps in order. The first test builds the
workspace packages the walkthrough imports. The second starts a packaged
Dashboard and Chromium, then removes the local candidates. It skips unrelated
Auth0 credential lookup. No cloud account, token or grant editing is needed.

```sh
npm ci
npm run test:unit -- scripts/production-release.test.mjs
AUTH0_FUNCTIONAL_SKIP=true npm run test:browser -- widget-upgrades --grep administrator-approved
```

Look for both **reloads the fixed deployment** and **reloads the restored
deployment** to pass, plus **page-fixed** and **page-restored** for pages.
The API always reports an error. On reload, “No incidents” changes to
“Incident feed incomplete”. Rolling back deliberately restores the
misleading message. The browser switches API traffic between
prepared hosts to simulate cutover.

The module cache tests use ordinary reloads on the fixed deployment without
interception. A retained release shows the same error after revalidation.
Withdrawing the helper produces “Widget module unavailable”. Withdrawing
the statement alone produces “Widget policy download failed” before any
code request.

### Follow the files

The [walkthrough](../scripts/production-walkthrough.mjs) covers standalone
requests and plays all roles in one process. The page uses a separate HTTPS port from the API. Each
example starts with v1 in its own private directory and writes a
`promotion.json` for v2.
The record contains exactly the source directory (including the trailing
slash), version and manifest digest. Its shape, with placeholders for the
temporary port and base64 digest, is

```json
{
  "source": "https://host.docker.internal:PORT/incidents/",
  "version": 2,
  "integrity": "sha256-BASE64"
}
```

Only the trusted promotion authority should supply this record. A file
cannot prove who wrote it or whether it is current. The local example
simulates that authority in a private temporary directory. In production
authenticate the promotion separately and keep write access to release
archives and active.json exclusive to the protected job.

The [administrator’s caller](../examples/widgets/local-production-job.mjs)
hashes the exact [reviewed statement](../examples/widgets/checkout-policy.txt)
from its own checkout. It checks the record against the approved source and
downloads the manifest and files over HTTPS without credentials. The local
connection uses loopback and a temporary certificate for the Docker hostname.
Replace that routing and certificate with your publisher’s trusted HTTPS
connection. A wrong source and a redirected entry each have to leave v1
unchanged before the walkthrough accepts v2.

After `trigger()`, `candidate(boardUrl, assetPath)` reads active.json once.
Serve its YAML at the supplied board URL and apply its settings together.
The YAML starts with the required prerelease schema header. The
[launcher](../scripts/browser-fixture.mjs) loads the settings into a packaged
host. The [local API](../scripts/incident-fixture.mjs) supplies a synthetic
`feed` bearer separately via `WIDGET_BEARERS`. The walkthrough removes
promotion.json before calling `rollback(1)` and preparing the restored host.
The single process demonstrates wiring only. You own identity separation,
serialization and traffic switching.

## Configure a protected job

1. Run reviewed job code in a separate identity. Expose only a trigger with
   no arguments. Keep the job definition, readers, destination, server settings,
   routing and rollback under administrator control. Never run board or
   publisher scripts in this job. A deployer who can edit the job, replace
   the runtime, promote arbitrary artifacts or write the output can bypass
   this separation. Keep manual approval if that is how your deployment works.
2. Supply `administrator()` from protected settings. Set `ENABLE_PRERELEASE_FEATURES`
   to the string `true` and explicitly set `trustFutureReleases` to boolean
   true. Approve the HTTPS origin, widget name, security statement digest
   (`policyPin`) and list of revoked version numbers. For a build, complete
   the [embedded policy](#update-one-embedded-module). For a standalone
   request follow the local caller's policy object. Approve its endpoint,
   resource and credential **name**. Supply its `auth` object and set
   `approval` to the reviewed [viewer approval](board-configuration.md#approve-viewers-for-credentialed-access).
   For public access, omit `auth` and set `approval` to `public` as in the example.
   Values such as `false` or `null` for `auth` stop deployment.
   Any viewer can submit arbitrary request bodies. Enforce access at the API.
3. Bind `production(source)` to the authenticated production promotion record
   for that exact publisher and widget. Return the latest eligible positive
   integer `version` and SHA-256 `integrity` of the exact manifest text.
   Protect that channel separately from ordinary builds. Do not accept a
   board-supplied tag, URL or digest. Never change bytes under
   `https://<origin-host>/<widget>/<version>/`. Follow the publisher’s
   [cache procedure](widget-author.md#cache-and-withdraw-a-request-module).
   Serve code with strong ETags and `Cache-Control: no-cache`. Serve the
   statement and the job’s manifest with `Cache-Control: no-store`.
   Supply `artifact(url)` to read manifest.json as UTF-8 text and other files
   as bytes. Require successful downloads without redirects or credentials.
   Keep entry, import and policy files directly in that directory. Use
   letters (ASCII), digits, underscores or hyphens followed by one of
   `.js`, `.mjs` or `.txt` for module files. For pages use `.html` for the
   entry and `.txt` for the statement. Serve the entry as HTML and permit
   browser verification downloads with CORS.
   Retain the files for every version eligible for rollback. The job
   checks the entry, imports and pinned
   statement before issuing a grant. Browsers independently verify downloads.
4. Give the job a private directory on a filesystem supporting hard links
   and atomic rename. Serialize runs and policy changes per destination.
   Invoke `trigger()` on deployment. Read active.json **once** into a new
   server deployment. Write its `board` as YAML with the prerelease schema
   header and set `BOARD_CONFIG_URL`. For a standalone request the job creates
   a new one-panel board, so set `BOARD=requests`. For an embedded module
   use the selected board key and pass the record's `WIDGET_READING_GRANTS`.
   In both cases pass `APPROVED_VIEWER_POLICY` and `WIDGET_GRANTS` unchanged,
   enable preview and supply any credentials separately from the server
   secret store, including `WIDGET_BEARERS` for bearer grants.
   Check the candidate before switching traffic as a unit. A file rename
   only switches the local record. Keep the previous instance available
   until the replacement works. Reload open displays after deployment.
   Never update a running board in place.

## Update one embedded module

For [contributor transfers](board-configuration.md#approve-contributor-names-for-a-service)
review each new release manually. The job below covers independent
requests and reading-only modules.

Start with a working [manual approval](board-configuration.md#approve-an-embedded-widget).
Review the complete board configuration, both grant arrays and the viewer
policy. Store that snapshot under administrator control. Never read these
inputs from a board editor's branch on each trigger. Every deployment
uses the protected layout and grants, so review later board edits before
adopting them. Independent jobs writing the same board could overwrite
one another's changes.

For example, use protected copies of the [check counts board](../boards/check-progress.yaml)
and [its grant](../examples/widgets/check-progress-grants.json).
In the [protected job](#configure-a-protected-job), return the following
policy from `administrator()`. Here `configuration` is the parsed YAML
object and `readings` is the parsed JSON grant array. Both arrays are
required. Use an empty array only if the deployment has no grants of
that kind. The sample assumes a deliberately public board. Replace the
example publisher and review [viewer approval](board-configuration.md#approve-viewers-for-credentialed-access)
before using your own configuration.

```js
return {
  ENABLE_PRERELEASE_FEATURES: 'true',
  trustFutureReleases: true,
  origin: 'https://widgets.example.org',
  widget: 'check-progress',
  approval: 'public',
  policyPin: 'sha256-HX1Dd/lkOr/+tNt37P0bqWcn2q/S90UXjUA6zEOBRlk=',
  revoked: [],
  embedded: { board: 'builds', panel: 'build', configuration, grants: [], readings },
}
```

The job uses the snapshot's viewer settings and checks the current grant
for the exact board and panel. Omit top-level `auth`, `endpoint`, `resource`,
`credential` and `trustedPageOrigin`. Keep one protected job directory
per approved publisher, widget, target and disclosure. A change in the
reviewed statement requires a fresh decision. The initial pinned files
can live outside the production directory.

For a reading, publish a self-contained module with no imports. Set the
manifest's `disclosure` to `contributors` for either names slot or
`check-progress` for counts. For example, if version 2 serves the exact
[example code](../examples/widgets/check-progress.mjs) and
[reviewed statement](../examples/widgets/check-progress.txt), publish this
`manifest.json` under `https://widgets.example.org/check-progress/2/` and
promote the digest of the exact manifest bytes through the trusted channel.

```json
{
  "widget": {
    "url": "https://widgets.example.org/check-progress/2/check-progress.mjs",
    "integrity": "sha256-6eE7m39IX+lQImEfXoIZ4NJWhx1YBow11XeRJkkyAq4=",
    "security_policy": {
      "url": "https://widgets.example.org/check-progress/2/check-progress.txt",
      "integrity": "sha256-HX1Dd/lkOr/+tNt37P0bqWcn2q/S90UXjUA6zEOBRlk="
    }
  },
  "disclosure": "check-progress"
}
```

For an [embedded request](../boards/build-incidents.yaml), use the
[reviewed request grant](../examples/widgets/build-incidents-grants.json)
in `grants`. The grant fixes the endpoint, resource and credential name
or anonymous access. Publish a [request module manifest](widget-author.md#request-data-on-demand)
with `disclosure: "full-json"`. Embedded jobs cannot add pages, image
permissions or combined build and API access.

If the embedded request grant in the protected snapshot explicitly enables
[scheduled reads](board-configuration.md#share-scheduled-reads), the job
preserves `share_reads: true`. Only opt in if the service owner accepts
repeated reads from future promoted versions. The standalone job example
does not generate this permission. Instances on different releases use
separate schedules until their pins match again.

After `trigger()`, check the candidate board and both serialized grant
arrays together. Confirm only the intended module and matching grant
changed. The local walkthrough's `candidate()` assumes a standalone
request. Adapt your launcher to pass the full record as in step 4,
using `BOARD=builds` for this example. On reload, verify the new release
in the intended panel and check the surrounding build and other panels
still work.

## Roll back or withdraw trust

The job retains release-N.json alongside active.json. Keep records read-only.
Run `rollback(N)` from the protected job to recheck the saved version against
current approval and retained files. It never resolves latest. Deploy the
result through the same switch. Use a fresh directory for a newly approved
scope or a switch between module and page releases. A version cannot be rebound to different settings in the same directory.

To stop new loads, the publisher can withdraw the statement or required
code (including the HTML entry), purge intermediary caches and return 404 or 410 even for matching
ETags. Older fresh copies can survive a purge. Open frames can keep running
and retain delivered data. A missing release file also prevents rollback
to that version.

Remove opt-in to stop automatic releases, or add a version to `revoked` to
block its selection in either direction. Neither action changes running
instances. To withdraw active access, remove the grant and replace those
instances immediately. Reload displays. Confirm the old request is denied
or the reading no longer reaches the module. For manual operation, review the desired board and
exact grant independently and resume deploying them together without the job.
