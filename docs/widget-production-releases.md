# Let a request module follow production

By default an administrator [approves each package](board-configuration.md#approve-a-widget-request).
Keep doing that if you need to review every change. If you trust whoever can
promote code for one widget with the **entire API reply**, you can instead
have a protected deployment job issue each exact approval. Even a change
described as a UI fix can read that data. A digest proves which bytes you got.
It cannot establish what those bytes will do.

This preview [job example](../examples/widgets/production-release.mjs) generates
one checkout panel and its grant together. It runs from a built Dashboard
checkout and uses the workspace's shared schema. It is an example for the
administrator to adapt. There is no background updater or new server setting.
Pages, images and additional boards are outside this example.

## Try the workflow locally

From the repository root after installing dependencies, run

```sh
npm run test:unit -- scripts/production-release.test.mjs
npm run test:browser -- widget-upgrades --grep administrator-approved
```

The [fixture publisher](../scripts/production-fixture.mjs) serves synthetic
data. Version 1 incorrectly shows “No incidents” on an API error. Version 2
shows “Incident feed incomplete” on reload. The reverse scenario restores
version 1 from a saved record. The browser tests switch API traffic between
packaged configurations. They exercise neither a live rollout nor CI permissions.

## Configure a protected job

1. Run reviewed job code in a separate identity. Expose only a trigger with
   no arguments. Keep the job definition, readers, destination, server settings,
   routing and rollback under administrator control. Never run board or
   publisher scripts in this job. A deployer who can edit the job, replace
   the runtime, promote arbitrary artifacts or write the output can bypass
   this separation. Keep manual approval if that is how your deployment works.
2. Supply `administrator()` from protected settings. Follow the fixture's
   policy object. Set `ENABLE_PRERELEASE_FEATURES` to the string `true` and
   explicitly set `trustFutureReleases` to boolean true. Approve the HTTPS
   origin, widget name, endpoint, resource, credential **name**, security
   statement digest (`policyPin`) and list of revoked version numbers.
   Provide the board's `auth` and reviewed [viewer approval](aws-setup.md#4-package-the-release)
   in `approval`. For public
   access, omit `auth` and set `approval` to `public` as in the fixture.
   Values such as `false` or `null` for `auth` stop deployment.
   Any viewer can submit arbitrary request bodies. Enforce access at the API.
3. Bind `production(source)` to the authenticated production promotion record
   for that exact publisher and widget. Return the latest eligible positive
   integer `version` and SHA-256 `integrity` of the exact manifest text.
   Protect that channel separately from ordinary builds. Do not accept a
   board-supplied tag, URL or digest. Serve immutable files under
   `https://<origin-host>/<widget>/<version>/` with long-lived caching.
   Supply `artifact(url)` to read manifest.json as UTF-8 text and other files
   as bytes. Require successful downloads without redirects or credentials.
   Retain all released files. The job checks the entry, imports and pinned
   statement before issuing a grant. Browsers independently verify downloads.
4. Give the job a private directory on a filesystem supporting hard links
   and atomic rename. Serialize runs and policy changes per destination.
   Invoke `trigger()` on deployment. Read active.json **once** into a new
   server deployment. Write its `board` as the board file, pass its
   `APPROVED_VIEWER_POLICY` and `WIDGET_GRANTS` unchanged, enable preview
   and supply `WIDGET_BEARERS` separately from the server secret store.
   Check the candidate before switching traffic as a unit. A file rename
   only switches the local record. Keep the previous instance available
   until the replacement works. Never update a running board in place.

## Roll back or withdraw trust

The job retains release-N.json alongside active.json. Keep records read-only.
Run `rollback(N)` from the protected job to recheck the saved version against
current approval and retained files. It never resolves latest. Deploy the
result through the same switch. Use a fresh directory for a newly approved
scope. A version cannot be rebound to different settings in the same directory.

Remove opt-in to stop automatic releases, or add a version to `revoked` to
block its selection in either direction. Neither action changes running
instances. To withdraw active access, remove the grant and replace those
instances immediately. For manual operation, review the desired board and
exact grant independently and resume deploying them together without the job.
