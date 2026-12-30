# Board configuration

Ze Great Dashboard boards are YAML documents containing named sources and one or more named
boards. A panel refers to a source, identifies the signal type to render, and can define its
refresh interval, concise wall label, and grid position.

For direct OIDC authentication, see [OIDC authentication](oidc-authentication.md). The optional
`auth` block requires an issuer, browser client ID, API audience, and an `authorization` declaration.

## Upgrade displays that use source credentials

Upgrade the server and its immutable client together, even if you never enabled
widgets. Set `ASSET_PATH` to the matching client release, restart every instance,
then reload open displays. Check a credentialed pipeline or test count. The protocol
uses the existing board fields. Check for [reserved credential names](#credentials)
before upgrading.

A tab opened before an operator disabled widgets can still run older code.
In both modes, the panel endpoint returns HTTP 409 to versioned dashboard
clients missing `X-Dashboard-Readings: 1` on credentialed reads. If that happens,
check the deployed client version and that your proxy forwards dashboard headers.
Never add the header at the proxy. Older clients cannot enforce grant withdrawal.
For rollback, keep a client and server that support reading grants. Panel requests
from opaque origins or marked cross-site also receive HTTP 403.

## OIDC authorization policy

Every enabled OIDC configuration declares one of these policies:

```yaml
auth:
  issuer: https://login.example.com/
  client_id: dashboard-spa-client-id
  audience: https://dashboard-api.example.com
  authorization:
    mode: claim # authenticated, subjects, or claim
    claim: groups
    values: [dashboard-viewers]
    match: any # any or all
```

`authenticated` permits a verified API access token with a non-empty `sub`; it rejects ordinary
client-credentials tokens, which normally have no subject. `subjects` uses a non-empty list of
stable subjects. `claim` matches an exact top-level JWT payload key: `any` needs one configured
value and `all` needs every configured value. Claim values must be a string or an array of
non-empty strings. The policy is enforced on every board and upstream request. The browser never
receives subjects, allowed claim values, or raw token claims; admitted viewers can open the compact
Security details control to see only the policy mode and, for a claim policy, its key and match
mode.

## Deployment security policy

`security` is a top-level deployment policy, shared by every board in the configuration:

```yaml
# Default when omitted: warn
security: required # warn, required, or unsecured
```

`warn` is the backward-compatible default. On a non-loopback server bind, an authless dashboard
continues to work but carries a persistent critical notice. `required` fails closed: without the
top-level `auth` block the dashboard serves a visible configuration error, loads no board or panel
data, and every `/api/*` endpoint returns `503`. `unsecured` explicitly records intentional public
access and suppresses the warning; it cannot be combined with `auth`.

For a deliberately public, production-shaped local run, the server-only environment variable
`ALLOW_UNPROTECTED_DASHBOARD=true` suppresses the `warn` notice. It is not browser configuration,
does not change the YAML policy, and never weakens `security: required`. Loopback binds are quiet.

## Example

Save a configuration such as this one as `board.yaml`. The GitHub repository in this first example
is public, so it does not name a credential:

```yaml
sources:
  github:
    type: github-actions
    repo: your-org/your-repo
    # Optional; when present, only workflow runs for this branch are shown.
    branch: main

boards:
  operations:
    refresh: 60s
    running_refresh: 15s
    running_completion_refresh: 5s
    running_completion_window: 2m
    panels:
      - id: build
        label: Build
        type: pipeline-status
        density: comfortable
        source: github
        pipeline: main.yml
        position: { x: 0, y: 0, w: 8, h: 6 }
      - id: release
        type: http-value
        density: compact
        url: https://status.example.com/version.json
        json_path: $.version
        refresh: 5m
        position: { x: 8, y: 0, w: 4, h: 6 }
```

The board-level `refresh` is the default for panels that do not provide their own value. Refresh
durations use values such as `60s` or `5m`. Panel IDs must be unique within a board and are stable,
security-relevant proxy addresses; do not use a label rename to change one. `label` is optional,
presentation-only text for the wall display and defaults to the id. Positions use a twelve-column
grid: `x` and `y` locate the panel, while `w` and `h` define its size.

### Serve boards on multiple hostnames

Use `/boards/<name>` to serve several boards from one board configuration. All boards in that
configuration share its authentication policy.

A Docker or standalone Node server can also serve multiple independently configured hostnames
on one listener. Set `DASHBOARD_HOSTS_FILE` to a YAML or JSON file readable by the server. For
Docker, mount the file into the container and use its container path. Each hostname selects its
own board configuration and immutable client version.

```yaml
engineering.example.com:
  ASSET_PATH: https://assets.example.com/dashboard/1.2.3
  BOARD_CONFIG_URL: /app/boards/engineering.yaml
  BOARD: operations
releases.example.com:
  ASSET_PATH: https://assets.example.com/dashboard/1.2.3
  BOARD_CONFIG_URL: /app/boards/engineering.yaml
  BOARD: releases
```

Both hostnames in this example use the same authentication policy and expose the boards in
`engineering.yaml` to users admitted by that policy. `BOARD` selects the default landing board.
Use separate board configuration files when hostnames need different policies or board sets.
Each file's schema modeline must match the client version selected for that hostname.

Point DNS for each hostname at the server or its reverse proxy. Configure the proxy to preserve
the original `Host` header and terminate HTTPS for each hostname. Unknown hostnames receive
HTTP 404. For OIDC, register each HTTPS origin with the provider, including its root URL for
login and logout callbacks. The process shares its bind address, port, and credential environment
across all hostnames. Use separate processes for deployments requiring independent credential
environments. Lambda deployments continue to use a single board configuration.

### Important-panel attention

Use attention only for panels whose failed or unreadable evidence needs a wall-level cue. Mark the
panel with `attention: true`, then select exactly one treatment for that board:

```yaml
boards:
  operations:
    attention:
      treatment: beacon # beacon, alarm, or steady
    panels:
      - id: production-build
        label: Production build
        type: pipeline-status
        attention: true
```

`beacon` uses a restrained pulse, `alarm` is a stronger rhythmic cue, and `steady` is static for
motion-averse spaces. The board never combines treatments: when multiple important panels need
attention, one header rail names every panel and its reason, with a link to the unchanged panel.
The cue activates for failed pipeline or pull-request health, error envelopes, invalid signal
payloads, unreadable grouped HTTP facts, and missed client updates. It does not activate for
loading, passed, warning, queued, running, cancelled, or unknown statuses. The panel’s normal glyph,
label, evidence, and source link remain authoritative and usable; reduced-motion preferences turn
animated treatments into the same high-contrast static cue.

At desktop widths, positions are interpreted in an intended twelve-column by twelve-row space, but
the current renderer continues to honor authored coordinates and may create implicit rows. The
dashboard reports panels that exceed the intended space or overlap another panel; live rendering
does not move, resize, or hide them. Panels without a position retain CSS Grid auto-placement. The
warning offers a legal rendered YAML download that scales the explicit rendered area into 12×12 and
makes deterministic nearest-cell adjustments, plus an authored download that preserves the source
coordinates. Panels that cannot receive a legal cell retain all primary settings but use
`{ x: 0, y: 0, w: 0, h: 0 }`. Narrow screens intentionally use a single-column flow.

### Which run a pipeline panel shows

A `pipeline-status` panel shows the newest run of its pipeline that has started, whether it is
still running or has finished. Newer runs that are waiting to start, for example in a GitHub
Actions `concurrency` group, a GitLab resource group, or a busy Azure DevOps agent pool, do not
replace it: a running build keeps its elapsed time and estimate, and a finished result, including a
failure, stays visible until the next run actually starts. A run is shown as **⧖ Queued**, with no
elapsed time, only when no recent run has started, such as the first run on a new branch. The
dashboard reads a bounded window of recent runs: ten for Azure DevOps and GitLab CI, and up to a
hundred from the last 30 days for GitHub Actions.

### Adaptive pipeline polling

`refresh` controls the normal cadence and defaults to `60s`. For panels whose latest
`pipeline-status` signal is queued or running, `running_refresh` defaults to `15s`. The browser estimates
completion from the median of recent successful runs; when none is available, the latest completed
run of any status is used as a fallback. When the signal includes
both `runStartedAt` and `estimatedDurationMs`, polling switches to `running_completion_refresh`
(default `5s`) at the estimated completion time. It remains there only for
`running_completion_window` (default `2m`), then returns to `running_refresh` if the run is still
active. A run without an estimate uses `running_refresh` and never enters the completion burst.

Each setting may be placed on the board or overridden on an individual panel. Panel values take
precedence over board values, which take precedence over these product defaults. The completion
window is deliberately bounded so a delayed run cannot keep the tighter cadence indefinitely.

`position` controls a panel's grid footprint and is the space control. The optional `density` setting
controls its content budget: `auto` (the default) makes a bounded best effort, `comfortable` keeps
secondary information readable longer, and `compact` condenses earlier. Density never changes the
authored grid cell or affects neighboring panels. The renderer also adapts automatically to the
allocated shape: wide shallow cells become scan rows, regular cells stack evidence, narrow short
cells use compact evidence, and narrow portrait cells use distinct type and state glyphs instead of
rotated text. This is internal presentation rather than another board setting. Secondary prose may
be visually suppressed, with its full wording retained for assistive technology and hover. Labels
and statuses remain in the DOM; statuses always include a glyph and readable label.

Sources are reusable named definitions. Current source and panel adapters determine which
additional fields they accept; for example, `github-actions` uses `repo`, an optional `branch`,
and a workflow `pipeline`. When configured, the branch is sent to GitHub when finding the newest
run, so feature-branch runs do not replace the primary-branch status. When absent, GitHub returns
runs from all branches. `http-value` supports either one scalar endpoint with `url` and an optional
`json_path` such as `$.version`, or a compact group of up to four independently read facts. A
grouped panel gives each fact a stable `id`, a wall-facing `label`, and its own HTTP(S) read `url`
and optional `json_path`. A fact may also provide an optional public `link` for the browser's
click-through destination; it does not change the endpoint the proxy reads:

```yaml
- id: deployed-libraries
  label: Deployed libraries
  type: http-value
  refresh: 5m
  facts:
    - id: api
      label: API
      url: https://api.example.com/version
      json_path: $.version
      link: https://status.example.com/api
    - id: web
      label: Web
      url: https://web.example.com/build.json
      json_path: $.release.version
```

The dashboard reads each fact separately through its bounded proxy route, using only its `url`.
Its browser-visible link is the fact `link` when supplied, otherwise the read URL; query strings
and fragments are removed before either is exposed. That preserves cache validators and observation
age while allowing an unavailable fact to remain linked to public context without hiding the other
readings. Facts share the panel's refresh setting. Fact IDs are stable addresses, so rename the
label rather than the ID when only the wall text changes. Do not combine `facts` with the
single-value `url` or `json_path` fields.

Narrow groups stack their facts. A short group can scroll, including when
you tab through source links. For an unattended wall, allow enough height
for a failed reading and its message alongside the other versions. Check
the actual display with your labels and text size.

### Head commit names on GitHub Actions

Enable `contributors: true` only if everyone with board access and everyone near the
display may see self-reported author and co-author names. Anyone with board access
can request the names through the panel API, even if nobody opens the detail.
Use the schema URL published with your client.

```yaml
# yaml-language-server: $schema=https://your-asset-host/dashboard/your-release-version/board-config.schema.json
sources:
  github:
    type: github-actions
    repo: your-org/your-repo
    branch: main
boards:
  operations:
    panels:
      - id: build
        type: pipeline-status
        source: github
        pipeline: main.yml
        contributors: true
```

By default, open **Head commit** below the source link by clicking, tapping or pressing Enter.
The person symbol changes to ⚠ when names are incomplete or unavailable. The pipeline
result stands on its own. Credit describes only the selected run’s head commit,
including a merge commit. It cannot tell you who caused a failure or who worked on
earlier commits.

The server matches the commit ID to the run SHA in the existing workflow list.
It reads the author and up to 16 `Co-authored-by: Name <email>` entries in the
last trailer paragraph. Names longer than 100 UTF-16 units or containing address
markers or control characters are omitted. Commit messages and email fields stay
on the server. No additional GitHub request or permission is needed.

Leave the option out (the default) or set it to `false` to stop sharing names on
future reads. Reload open displays after changing the board. Use this option only
with built-in GitHub Actions pipelines. A whole-panel widget receives the entire
reading, so validation rejects enabling both.

### Place a build detail beside status

In [preview](#enable-or-roll-back-widgets), add either or both of these
lines to a build panel. For example, add them alongside `contributors`
and `detail_widget` on the [crew artwork board](../boards/crew-art.yaml).
Keep the same administrator grant.

```yaml
contributor_display: status
detail_placement: beside-status
```

- With `contributors: true`, `contributor_display: status` moves the
  **Head commit** action onto the build status. Click or tap the status
  marked ▾, or focus it and press Enter. It opens the reported names
  even when the widget cannot run. Incomplete or unavailable credits
  show a warning. This option also works without a widget. Names remain
  accessible to every board viewer.
- With `detail_widget` or `contributors_widget`, `detail_placement: beside-status`
  tries a second column for that block. When space runs short it stacks
  below the native evidence. A resize between those layouts keeps the
  same frame.

With both options, an approved build transfer can also use a compact
status row when neither full layout fits. GitHub checks then use the
full width below the row. The report context and first result must fit.
Focus **GitHub checks** and use the arrow keys to scroll, or Tab through
expandable results.

At 1280×720 the [portrait example](work/archived/DASH-176-compact-build-checks.md#evidence)
showed two portraits and the first check in a 2×4 panel. A 5×5 compact
panel showed both checks without scrolling. Test with your own labels,
text size and build activity. A previously hidden widget may now start
and contact its approved destinations.

The compact footer shows the oldest response age or a failed, stale or
waiting state. Open **Details** for the full widget label, each exchange
and the data disclosure. If the panel still lacks space, Dashboard drops
the frame and reports the problem in **Warnings**. Making room starts a
fresh session and may repeat the request.

Leave these lines out of grants. To restore the original controls and
placement, remove the options and reload. Remove them before turning
preview off. To stop sharing names, also remove any dependent widget
selections and disable `contributors`.

### Share head commit names with a widget

The optional [contributors board](../boards/contributors.yaml) adds a small external
display to a GitHub Actions pipeline. First decide who may see names on the board.
Then decide whether to trust this code and everyone who can receive data at its
hosting origin. The module can forward names even if it fails to display them.

[Enable incubation](#enable-or-roll-back-widgets) and use the prerelease schema
for your client version. Review [the module](../examples/widgets/contributors.mjs)
and [its statement](../examples/widgets/contributors.txt). Replace both placeholder
URLs in the example with [your hosted copies](widget-author.md#publish-and-pin).
The client package also includes `widgets/contributors.yaml` pinned to that
version on jsDelivr. Review the shared CDN risk before using it. Keep
`contributors: true` and copy the complete `contributors_widget` block together.
No additional origins or configuration are accepted. The administrator must
[approve the names-only reading](#approve-a-widget-reading) for this board
and panel, even when the source is public.

Only complete author and co-author names are shared. Use a tile at least 4×4.
When space runs out, attribution is incomplete or updates are delayed, use the
Head commit action instead. A widget warning concerns only the external display.
Check Security details on authenticated boards for permissions and the verified
statement. Remove `contributors_widget` and reload to stop future widget deliveries.
Remove `contributors` as well to stop sharing names with viewers. Neither change
can recall previous deliveries.

### Show a selected build reading

In [preview](#enable-or-roll-back-widgets), add one `detail_widget` to a
built-in GitHub Actions pipeline. Existing `contributors_widget` boards
can keep their YAML. [Update their server grants](#approve-an-embedded-widget)
before upgrading. Use only one renderer per build.

- For completion counts, copy the [check progress board](../boards/check-progress.yaml).
  Select your workflow and [check names](#github-check-runs). A failed check
  counts as finished. Read its result on the panel. Missing, ambiguous,
  truncated or unavailable evidence hides the count.
- For names, keep `contributors: true` and set `detail_widget.reading` to
  `contributors`. Use the [crew's pinned URLs and hashes](../boards/contributors.yaml)
  under `detail_widget.module`. Only complete names reach the module.
- For specific [head commit fields](#choose-head-commit-fields), use
  `reading: [headSha]` or the exact list you need with your pinned module.
  Keep that same list in its reading grant.

Review and [publish the module and policy](widget-author.md#publish-and-pin).
Replace both example URLs. The publisher can forward what it receives.
[Approve this exact reading](#approve-a-widget-reading) on the server even
for public repositories. Start at 4×4 or larger. If the External row cannot
fit below the build facts or an update is late, rely on the native checks
or Head commit control. Upgrade server and client together and reload.
Older versions can omit the row. To stop future deliveries, remove
`detail_widget`, revoke its grant and reload displays.

### Show an independent request inside a build

In [preview](#enable-or-roll-back-widgets), put a short label and a
module request under `detail_widget` on a built-in pipeline. Start with
the [checkout build](../boards/build-incidents.yaml). It uses the same
manifest, endpoint and resource as the whole incident panel. Replace
the placeholder URLs and pins. Ask the administrator for a separate
[grant for this build](#approve-an-embedded-widget).
Use one widget per panel. Pages still need a separate panel.

The widget can query its service while the build source is down.
It receives no build values, even with a separate reading grant.
Open **Details** to check the service host and resource. The age and
failure badges refer to HTTP exchanges. A fresh response can contain
an application error. Read the build status above the widget.

Try 6×10 on a laptop. The host measures room below the current build
facts and reserves space for the longest warning before contacting
the publisher. If it cannot fit, open **Warnings** for the omitted
source. Enlarge the build or give the request a panel of its own.
A resize or new check report can close the widget. When it fits
again, the widget starts over and can repeat its POST.

Upgrade client and server together. Older versions can omit this
block. To restore the ordinary build, remove `detail_widget` and reload.
Revoke this build's request grant separately.

### Approve contributor names for a service

Use the [crew artwork board](../boards/crew-art.yaml) in
[preview](#enable-or-roll-back-widgets) when one module needs the head
commit names **and** an API. For bundled artwork use the
[names-only reading](#show-a-selected-build-reading) instead.

1. As board owner, select a GitHub Actions workflow with `contributors: true`.
   Set `detail_widget.transfer: contributors-v1` beside the label and
   request. Use the workflow filename or quote the workflow ID. Replace
   the sample hosts and [pin the release](widget-author.md#publish-and-pin).
2. As administrator, review the [module](../examples/widgets/crew-art.mjs),
   [policy](../examples/widgets/crew-art.txt), dependencies and service.
   The module receives the author and ordered co-authors, including repeats.
   It can send all names to the endpoint and receives its full JSON reply.
   Trust the publisher with both. Names are display text, never proof of
   identity. An approved viewer can submit arbitrary request bodies directly.
3. In `WIDGET_GRANTS`, use one [transfer grant](../examples/widgets/crew-art-grants.json)
   for the exact board, panel, manifest pin, endpoint and resource.
   Copy the **entire source object** into `transfer.source`, including
   the branch and any authentication variable names. Copy the workflow
   into `transfer.pipeline` and set `transfer.projection` to `contributors-v1`.
   Keep `anonymous: true` for a public service or replace it with a
   [dedicated credential](#approve-a-widget-request). Keep secret values
   on the server. Two separate grants cannot authorize this transfer.
   Remove any matching independent request grant for this host.
4. Restart all instances and reload displays. Check **Details** and,
   on authenticated boards, **Security**. Compare the native head commit
   with the artwork. A new run, commit or name list starts a new frame.
   Lost approval, missing evidence or insufficient room can remove it.
   The build and service have separate failure and age indicators.

Review each new pin manually. Use a module for a transfer. On that same
grant, opt into [external images](#approve-external-images) and
[shared reads](#share-scheduled-reads) separately. To roll back, remove
the grant, restart every
instance, remove the block and reload displays. Keeping `contributors: true`
keeps native credits. Revocation cannot recall names already sent or
cancel work already running at the service.

### Choose head commit fields

In [preview](#enable-or-roll-back-widgets), select fields on a GitHub
Actions build by workflow filename or quoted workflow ID. Upgrade the server
and client together. An older display may omit the widget.

| Field       | What the module receives                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `headSha`   | Full 40-character SHA of the displayed run, including an older rerun. No contributor collection required.         |
| `author`    | Reported author name when the head commit credits are complete.                                                   |
| `coAuthors` | Reported co-author names in order, including repeats. An empty list means none were reported in complete credits. |

For either name field enable `contributors: true` on the panel. This also
keeps reported credits available through the [button or build status](#place-a-build-detail-beside-status).
The widget receives only selected
fields with available evidence. A partial name list does not hide a valid
SHA. GitHub credits require a matching commit ID. With no verified fields,
the widget disappears and the build remains.

Choose one mode and review the [module and policy](widget-author.md#look-up-the-displayed-commit).
Even a SHA alone can identify code in a private repository.

| Mode                                                       | Board owner's `detail_widget` selection                               | Administrator's matching selection                                                     |
| ---------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [Reading only](#show-a-selected-build-reading)             | `reading: [headSha]` beside `module`                                  | `"reading": ["headSha"]` under `detail_widget` in `WIDGET_READING_GRANTS`              |
| [Service lookup](#approve-contributor-names-for-a-service) | `transfer: [headSha, author, coAuthors]` beside `request` and `label` | `"projection": ["headSha", "author", "coAuthors"]` under `transfer` in `WIDGET_GRANTS` |

Use any nonempty subset without duplicates. Order is immaterial. Keep
the full grant, including the exact host and module. Follow the linked
approval and rollback steps for the chosen mode. Review every release
manually. One service grant must cover both the fields and destination.
The widget can send every selected field to that endpoint. Existing
`contributors` and `contributors-v1` approvals stay names-only and cannot
authorize a list. Check the fields under **Security** on authenticated
boards and **Details** for service lookups.

### GitHub check runs

To show external check activity alongside a GitHub Actions pipeline, select exact check names.
Replace the schema URL with the one published alongside your dashboard client:

```yaml
# yaml-language-server: $schema=https://your-asset-host/dashboard/your-release-version/board-config.schema.json
sources:
  github:
    type: github-actions
    repo: your-org/your-repo
    branch: main
    token_env: GITHUB_TOKEN
boards:
  operations:
    panels:
      - id: build
        type: pipeline-status
        source: github
        pipeline: main.yml
        github_checks:
          names: [Dependency analysis, Security scan]
```

The selected workflow run supplies the commit. The panel shows matching checks from any provider,
including their status, conclusion and distinct title. Open a check row to see its report,
start and finish times and source link when available. Rows without details stay static.
Names match exactly; choose external checks deliberately to avoid repeating Actions jobs already
shown elsewhere. Checks remain evidence about the commit, not proof that the selected workflow
produced them. A warning appears when the workflow response reveals another run for the same
commit; an absent warning does not prove no other run exists. Check output is visible to dashboard
viewers; producers should not put secrets in titles or summaries.

The dashboard reads at most one page of 100 latest check runs per panel refresh. It indicates when
GitHub reports more than that page, but GitHub's own listing limits can also omit checks. Separate
panels and viewers make separate requests. Each refresh also reads the workflow, so configure polling
with your GitHub rate limit in mind. The panel flags unreadable checks immediately.
The workflow result remains visible. GitHub Apps and fine-grained tokens need repository
**Checks: read**, in addition to the permissions required for workflow reads. Public repositories
may be readable without a token.

#### Choose when to warn about missing checks

By default, the panel waits until the workflow ends to show **Check not found**
for each missing name. This includes success, failure and cancellation. While the
workflow is queued or running, a selected check appears as soon as GitHub reports
it, even if it is queued with no output. An empty section disappears. Silence
does not guarantee that a check will run or pass.

If dashboard updates stall, the panel shows missing names from the last reading.
Lookup failures, incomplete listings and uncertain workflow associations remain
visible. Timing these warnings adds no requests or permissions.

**Upgrading an existing board** changes when warnings appear. For example, this
selection now waits for completion, just like `defer_missing: true`.

```yaml
github_checks:
  names: [Gradle]
  progress: [Gradle]
```

To keep immediate warnings, upgrade the dashboard first, then set
`defer_missing: false` on that panel. Earlier supported schemas reject the field.

```yaml
github_checks:
  names: [Gradle]
  progress: [Gradle]
  defer_missing: false
```

Both choices work with or without `progress`. Use the standard board schema.
If you enabled prerelease features solely for this option, you can keep the
setting and turn off `ENABLE_PRERELEASE_FEATURES` after upgrading.

#### Preview selected check summaries

Before putting summaries on a wall, review what each producer writes. Task names, paths and
other project details normally inside a collapsed check row will be visible to passersby.
Use the standard board schema. Replace the build panel's `github_checks` block above
with this one.

```yaml
github_checks:
  names: [Gradle, Browser tests, Security scan]
  progress: [Gradle, Browser tests]
```

List one or more exact names from `names` in `progress`. In this example Gradle and Browser
tests preview the publisher’s report while `in_progress`. **Checks read** tells you when the
dashboard read the checks. **Report time unknown** means that a fresh read can still show
an older task. Open a check to see its start and finish times when available. Security scan
shows its status only. When all checks are running, they share one `◌ in_progress` label.

The preview joins up to three nonblank lines of 80 characters each, leaving out simple
heading, bullet and code markers. An ellipsis marks text beyond those limits or the space
available. Tap any check row or focus it and press Enter for the original report, provider,
timestamps and source link when available. Check observation time tells you when the dashboard
read GitHub. A recent read can still show an abandoned task. Counts and times come from the
producer and say nothing about the workflow result.

Completion removes the preview. Omit `progress` to keep all summaries collapsed.
The preview uses the existing check reads and permissions. If you enabled prerelease
features solely for these previews, you can keep `progress`, switch to the standard
schema URL shown above and turn off `ENABLE_PRERELEASE_FEATURES` after upgrading.
Check for other prerelease features before disabling them.

### GitHub Actions test totals

Add `test_results` to a GitHub Actions `pipeline-status` panel to show test totals inside the
run panel. It reads one versioned JSON summary published as an artifact of that exact workflow
run. Omitting `test_results` leaves artifact reads disabled. Existing standalone `test-count`
panels are also supported.

```yaml
- id: dashboard-build
  label: Dashboard build
  type: pipeline-status
  source: github
  pipeline: main.yml
  test_results:
    artifact: ci-evidence
    entry: test-summary.json
```

The workflow uploads exactly that root-level JSON file in an artifact with the configured name,
normally from a final `if: always()` job. Schema version 1 contains `schemaVersion`, `runId`,
`runAttempt`, `headSha`, and a non-negative integer `total`; `passed`, `failed`, and `skipped` are
optional. The dashboard binds the manifest to the selected run, so absent reporting is visibly
“No test results published”, never a fabricated zero.

```yaml
- name: Upload dashboard test results
  if: always()
  uses: actions/upload-artifact@v7
  with:
    name: ci-evidence
    path: check-results/test-summary.json
    retention-days: 90
```

For private repositories, the dashboard credential needs GitHub Actions read access. Artifact
retention must cover the intended observation window; an expired or malformed artifact is shown as
unavailable rather than reused from an older run.

Both panel types show reported counts even when the workflow failed. “May be partial”
means the workflow did not succeed and could have stopped before running every test.
The trend and delta compare reported totals from successful workflows only. Each run
contributes at most one point, from its latest known attempt. If a retry has multiple
matching artifacts, the dashboard shows the result as unavailable. Open the workflow
link to inspect the attempts. Browser history can have gaps, and even a successful
workflow may have run only part of the suite.

### GitHub update pull-request health

A GitHub Actions `pull-request-health` panel watches automated updates in two parts:

- `update_workflows` are the jobs that produce updates. Each job's `branch_prefixes` select which
  of its runs count — usually the default branch the job is scheduled on. The newest matching run
  is shown.
- `pull_requests.branch_prefixes` name the head branches of the pull requests those jobs open.
  Each **open** pull request targeting `base_branch` with a matching head branch is shown with the
  newest run of `build_workflow` on that branch. Once a pull request is merged or closed, its builds
  no longer affect the panel; the target branch's own pipeline panel reports what landed.

```yaml
- id: dependency-updates
  type: pull-request-health
  source: github
  base_branch: main
  build_workflow: main.yml
  update_workflows:
    - workflow: dependency-update.yml
      branch_prefixes: [main]
  pull_requests:
    branch_prefixes: [automation/npm-dependencies-]
```

The two prefix lists must not overlap. A prefix in both would report builds of merged pull requests
as if they were current, so the server refuses to start with that configuration. The panel reads
builds only for branches matching `pull_requests.branch_prefixes`.

**Boards written before `pull_requests` existed** found pull requests through the
`update_workflows` prefixes, usually by listing `build_workflow` as an update workflow with the
pull-request prefixes. The server refuses to start until every `pull-request-health` panel has a
`pull_requests` block. Move those prefixes there and remove that entry:

```yaml
# Before
update_workflows:
  - workflow: main.yml
    branch_prefixes: [create-pull-request/]
  - workflow: gradle-update.yml
    branch_prefixes: [main]

# After
update_workflows:
  - workflow: gradle-update.yml
    branch_prefixes: [main]
pull_requests:
  branch_prefixes: [create-pull-request/]
```

By default, the newest run of `build_workflow` on the pull request's branch counts, whether GitHub
started it from a push, pull request, or manual dispatch. The panel shows the trigger beside the
result, so manual evidence stays visible.

Set `build_events` on the panel only when a team wants to narrow that policy. It is a non-empty,
duplicate-free list of supported GitHub Actions triggers. Invalid names prevent startup rather
than silently reporting missing evidence:

```yaml
- id: dependency-updates
  type: pull-request-health
  # ...the fields above...
  build_events: [push, workflow_dispatch]
```

`build_events` is specific to GitHub Actions pull-request-health panels. It is not a generic
workflow setting and does not broaden the proxy's source or branch allowlist.

An Azure DevOps Services `pipeline-status` source names an organization, project, and exactly one
runtime-only credential mode. A PAT uses `token_env` and Basic authentication. For local
delegated-user development, `entra_token_file_env` names an environment variable containing a
short-lived Entra token-file path; the YAML never contains a token.
Its panel's `pipeline` must be the numeric pipeline definition ID. The optional branch is shown on
the board and is sent to Azure DevOps as `refs/heads/<branch>` when it is not already a ref:

> **Limited evidence** — Azure DevOps `pipeline-status` works in both modes.
> Fixture-backed validation against redacted responses from a read-scoped project is pending.

```yaml
sources:
  ado:
    type: azure-devops
    organization: your-organization
    project: Your Project
    branch: main
    token_env: ADO_PAT

boards:
  operations:
    panels:
      - id: service-build
        type: pipeline-status
        source: ado
        pipeline: 42
```

Create `ADO_PAT` separately with only Azure DevOps **Build (read)** scope for the project. The
dashboard uses it only on the server to read the newest matching build and its active timeline;
the token is never returned to browsers.

## GitLab CI pipelines

A GitLab CI `pipeline-status` source names a project path and a runtime-only access token. GitLab.com
is the default; set `url` to an HTTPS self-managed instance, including its path prefix when it is
installed below one. `branch` optionally limits the newest pipeline to a branch or tag. GitLab
projects may be nested below multiple groups, and do not need a panel `pipeline` field.

```yaml
sources:
  gitlab:
    type: gitlab-ci
    project: group/platform/service
    branch: main
    token_env: GITLAB_TOKEN
    # Optional; this example is a self-managed instance below /gitlab.
    url: https://gitlab.example.com/gitlab

boards:
  operations:
    panels:
      - id: service-build
        type: pipeline-status
        source: gitlab
```

Create `GITLAB_TOKEN` separately with the minimum access needed to list project pipelines: a
read-only token with GitLab's **`read_api`** scope and access to that project. The dashboard sends
it only from the server as GitLab's `PRIVATE-TOKEN` header. Instance URLs cannot contain
credentials, query strings, or fragments.

For local Azure CLI development, use the Entra mode instead of a PAT:

```yaml
sources:
  ado:
    type: azure-devops
    organization: your-organization
    project: Your Project
    entra_token_file_env: ADO_ENTRA_TOKEN_FILE
```

`entra_token_file_env` is local Azure DevOps Services access only. It is mutually exclusive with
`token_env`; see [local Azure DevOps Entra access](local-azure-devops-entra.md) for setup,
operational boundaries, and the host and Compose commands. This experimental access path works with or without
prerelease features and has no live-tenant validation or compatibility promise.

## Active pipeline treatments

`pipeline-status` panels may set `running_animation` to `off`, or to one of `radial`, `runway`,
`orbit`, `signal-field`, `telemetry-bloom`, `release-transit`, `status-weather`, or
`falling-shapes`, `snowman`, or `flight-path`. Omission chooses one of those visible treatments at
random whenever the panel enters the running state, keeps it stable while that run is refreshed, and
avoids repeating the previous treatment on the next running transition. The first four are retained
inline treatments; the latter six are panel-scale decorative fields. `falling-shapes` measures the rendered panel and
scales an approximately square-cell field into its interior. Wide panels move pieces from right to
left, while tall and square panels move them from top to bottom. This setting changes only the
active-running presentation and never replaces the status label or timing text.

## Remote panels

**Upgrade from 0.35.x** — A board containing `widget` now fails validation and startup
by default. Remove every `widget` block to keep using built-in panels, or explicitly
opt into **all** incubating features. Their configuration and author APIs may change
or disappear without a major release. Built-in HTTP values, pipelines and optional
GitHub contributor names work in both modes.

### Approve viewers for credentialed access

Ordinary `validate` reports `viewerPolicy.approval` in both modes. Compare this
fingerprint (or `public`) across releases to spot changes to viewer access.
The value describes the board. Only the administrator can approve it.
[Upgrading an existing deployment?](#migrate-an-existing-deployment-to-viewer-approval)

With `ENABLE_PRERELEASE_FEATURES=true`, the server administrator must approve the
viewer rule before using source credentials (including GitHub Apps and local Entra
files), `SECRET_REFERENCE` or `WIDGET_GRANTS`. This applies to existing preview
installations on upgrade, including localhost. All named boards share one rule.

Install [Dashboard tools](../packages/tools/README.md) and inspect the local
board in a private terminal. Save the board you will deploy as `board.yaml`.

```sh
ENABLE_PRERELEASE_FEATURES=true npx ze-great-dashboard-tools validate --viewer-policy --board-config board.yaml
```

1. Review `viewerPolicy.policy`. Check the issuer, API audience and who qualifies.
   The report can contain subject IDs and claim values. Keep it out of public logs.
   The identity provider controls actual membership.
   For an unauthenticated board, approving `public` allows anyone who can reach the dashboard to use
   the granted operations. Even a direct widget POST can submit any request body.
2. Only after review, copy `viewerPolicy.approval` (the complete `v1:sha256:…` value
   or `public`) into the server's `APPROVED_VIEWER_POLICY` environment variable,
   Compose `.env`, or [AWS parameters](aws-setup.md#4-package-the-release).
   For `DASHBOARD_HOSTS_FILE`, set it inside each hostname entry. Process approval
   never applies there. Protect these settings and the prerelease switch from board
   editors. Automatically copying a new pin on every deployment defeats review.
3. Restart or redeploy. A missing or different approval stops startup before
   credential resolution. One invalid host prevents the shared listener starting.
   Restore the approved policy or review and approve the change, even for narrower
   access. Suppressing a warning cannot approve public access. A required-auth
   deployment still blocks an unauthenticated board.

Keep the same approval through panel edits, browser client ID changes, key and token
rotation, and equivalent subject or claim lists. Ordering and duplicates do not matter.
Source restrictions and individual widget grants still apply. Before disabling
incubation, remove the approval. Supported mode rejects the setting and provides
no viewer pin protection.

### Migrate an existing deployment to viewer approval

Use the new CLI with a local copy of the currently deployed board. You can
record its fingerprint before changing the running server. No board edit is
required for approval. If you keep prerelease features off, leave the server
approval unset.

After installing [Dashboard tools](../packages/tools/README.md), save the current and proposed
boards as `current.yaml` and `next.yaml`. For an existing preview board, set
`ENABLE_PRERELEASE_FEATURES=true` for its validation too.

```sh
npx ze-great-dashboard-tools validate --board-config current.yaml
ENABLE_PRERELEASE_FEATURES=true npx ze-great-dashboard-tools validate --board-config next.yaml
```

1. Compare `viewerPolicy.approval` in the two reports. A changed viewer fingerprint warrants a
   policy review. Stop if a restricted dashboard unexpectedly reports `public`.
2. On first migration, even if both fingerprints match, follow the
   [private review steps](#approve-viewers-for-credentialed-access) for
   `next.yaml`. Confirm the reviewed fingerprint matches the candidate.
   Save it independently of the board. For later updates, retain the saved
   approval when it still matches. Never refresh it automatically from CI.
3. Deploy the approval and prerelease switch together. For an existing preview
   installation, supply the approval with the server upgrade. Verify a permitted
   viewer can read a protected panel and a denied viewer cannot. On failure,
   restore the previous board, server version and corresponding settings together.
   Turning off enforcement alone would leave the changed policy in effect.

### Approve an embedded widget

The server administrator chooses which builds may host a widget. On each
grant, set `board` to the exact key under `boards` and `panel` to the
panel's `id`. Use strings. Give each approved pair its own entry, even
for public data. The board owner can change layout within that panel
without a new grant. Copying the widget to another panel or renaming
either ID requires a matching grant for the new pair.

A request grant identifies its host by these two IDs. Reusing them for
another build can put the same service under a misleading label. Review
the pairing whenever you change the workflow or repurpose a panel.
Reading grants also check the source and selected evidence.

Manual approval is the default. To trust future releases of one module
in one approved build, [configure a protected job](widget-production-releases.md#update-one-embedded-module).

| Build widget            | Server setting                                            | Complete example                                               |
| ----------------------- | --------------------------------------------------------- | -------------------------------------------------------------- |
| `contributors_widget`   | [WIDGET_READING_GRANTS](#approve-a-widget-reading)        | [Names](../examples/widgets/contributors-grants.json)          |
| `detail_widget.reading` | [WIDGET_READING_GRANTS](#approve-a-widget-reading)        | [Check counts](../examples/widgets/check-progress-grants.json) |
| `detail_widget.request` | [WIDGET_GRANTS](#approve-a-widget-request)                | [Incidents](../examples/widgets/build-incidents-grants.json)   |
| Request with `transfer` | [WIDGET_GRANTS](#approve-contributor-names-for-a-service) | [Crew artwork](../examples/widgets/crew-art-grants.json)       |

**Upgrading a preview deployment?** The YAML stays the same. For example,
the [previous incident grant](../examples/widgets/incidents-grants.json)
without IDs now applies only to standalone requests. For the
[checkout build](../boards/build-incidents.yaml), replace it with this entry
in `WIDGET_GRANTS`. Keep both entries only if you approve both uses.

```json
[
  {
    "board": "builds",
    "panel": "build",
    "integrity": "sha256-BNj32HYyS5H3kCvyOUj8bSoNRG5vH2E01Vu0RuDzP50=",
    "endpoint": "https://incidents.example.org/graphql",
    "resource": "checkout",
    "credential": "feed"
  }
]
```

For an existing reading grant add the same two fields, preserving the
reviewed source, selection and module. If a public contributor slot
previously had no grant, create one. Keep the IDs out of whole-panel grants.
A reading grant missing either ID leaves an embedded reading unapproved.
A request grant with only one ID prevents startup.

Deploy matching server, client and grants together on every replica.
Reload displays before reusing a build ID for a standalone widget.
Older embedded clients used the same POST format as standalone widgets.
Check the approved panel and confirm an unapproved
copy with a different ID still shows the build without loading the widget. Board
validation alone cannot check server grants. For rollback, remove the
embedded widget fields and their grants before reverting to an older
release that cannot enforce this restriction. Restart and reload displays.

### Approve a widget reading

Every [embedded reading](#approve-an-embedded-widget) requires approval.
A whole-panel `widget` needs a reading grant only for a credentialed
source. Without a required grant, viewers see **⚠ Widget access denied**
alongside the built-in panel.
Ordinary [request grants](#approve-a-widget-request) cannot authorize readings.
For a module that sends names to its API, use a
[transfer grant](#approve-contributor-names-for-a-service).

1. [Approve viewers](#approve-viewers-for-credentialed-access) and inspect the
   actual module, policy, publisher and allowed destinations. A whole panel
   receives the complete reading including links and errors. A contributor
   slot receives only complete author and co-author names. Review the risk of
   forwarding or storing that data. Viewers can read the underlying signal.
2. As server administrator, prepare a JSON array like the
   [example grant](../examples/widgets/contributors-grants.json) for the
   [contributors board](../boards/contributors.yaml). Replace placeholder
   publisher URLs in both files. Keep the grant outside board editors' control.
   Copy the panel's `type`, the entire referenced source object as `source`
   (credential variable names only), and the exact `pipeline` value if present.
   Preserve strings versus numbers. Include any configured `build_events`,
   `test_results`, `github_checks`, `link`, `url` and `json_path`.
   Copy `contributors: true` when enabled. Copy the entire `detail_widget`
   for a selected reading, as in the [check grant](../examples/widgets/check-progress-grants.json).
   For the original names slot copy the full `contributors_widget`.
   Include `board` and `panel` for both kinds of embedded reading.
   For a whole reading omit both IDs and include the full `widget`,
   including configuration, connections and policy. Omit all other panel fields.
3. Set `WIDGET_READING_GRANTS` to the JSON array as a string in the server
   environment, or individually in each `DASHBOARD_HOSTS_FILE` entry. Hosted
   entries never inherit process grants. Restart every replica with matching
   server and client versions and reload displays. Check the reading and
   **Security** on authenticated boards. A denied panel still polls normally.
   Follow the [display upgrade steps](#upgrade-displays-that-use-source-credentials) for older clients.

Rotate secret values independently. Review changes to source settings, pins
or permissions before updating the grant. To revoke, remove the entry and
restart every replica. New responses carry no approval. Open pages drop the
frame on the next response without matching approval. Reload open displays
to clear retained data and stop old code immediately. Already issued responses
may still arrive, and previously shared data cannot be recalled. Remove the
setting before turning off incubation.

### Approve a display-only page

Use a preview `publisher-page` for weather, decoration or setup instructions
when the application supplies its own content. Opening the board contacts the
publisher without prompting each viewer. It can observe the visit, use its
own sessions and storage, and contact other services. Dashboard sends no
reading, board configuration or viewer identity and grants no proxy access.
Public information remains public.

1. Review everyone deploying to the dedicated HTTPS origin. Keep it separate
   from Dashboard and signed-in applications. Review the public page and
   [publisher policy](widget-author.md#publish-a-display).
2. Copy [weather.yaml](../boards/weather.yaml). Set `page.url` to the exact
   public HTTPS URL, including path and any fixed query. Omit credentials,
   fragments, sources and other widgets on this panel.
3. Add one entry to the server’s `WIDGET_GRANTS` array. The [example](../examples/widgets/pages/weather-grants.json)
   uses placeholder URLs. The URL includes the approved origin. A different
   URL or duplicate approval blocks the display.

   ```json
   [
     {
       "display_only": true,
       "url": "https://weather.example.org/weather.html",
       "policy_url": "https://weather.example.org/weather.txt"
     }
   ]
   ```

4. [Enable preview](#enable-or-roll-back-widgets) and [approve viewers](#approve-viewers-for-credentialed-access).
   Use `APPROVED_VIEWER_POLICY=public` only for an intentionally public board.
   Restart all instances and reload. Check **Warnings** for approval or origin
   problems. On signed-in boards **Security** shows the administrator’s policy
   link and HTML check status. Dashboard never downloads or verifies the policy.

By default the browser navigates directly. To catch unexpected HTML changes,
the administrator can add `integrity` to the grant. Use the
[SHA-256 digest](widget-author.md#publish-a-display) of the HTML alone.
A failed download or mismatch blocks navigation. A match checks one separate
download. The publisher still controls navigation, redirects and dependencies.
Even a blocked frame can signal load. Check framing policy if the panel is empty.
Dashboard makes no freshness or health claim. If Dashboard detects a later
navigation, **Security** shows **HTML match unconfirmed** for a checked display.
**HTML check failed** means the separate download failed verification.

To migrate from the earlier display preview, replace `page.manifest` and
`page.integrity` with `page.url`. Replace the old grant with the entry above.
To retain HTML verification, copy the old manifest’s **widget.integrity**
into the grant. The old manifest digest cannot check HTML.
To withdraw, remove the grant, restart all instances and reload open boards.
Remove the panel before disabling preview.

Keep [request pages](#approve-a-publisher-page) on their pinned manifest
and author statement. Each grant needs the exact `page_origin` and either
a credential name or explicit `anonymous: true` access. Anonymous access
omits the upstream bearer. The board’s viewer rules still apply.

### Approve a publisher page

Use this preview option when you trust a team to run a separate web
application with the entire API reply. The administrator grants access and
the board author selects the page. Opening the board can contact the
publisher immediately, without asking each viewer for consent. Start with the
[page board](../boards/publisher-page.yaml), [grant array](../examples/widgets/pages/grants.json)
and [publisher instructions](widget-author.md#publish-a-page). The domains
are placeholders. The [viewer and credential rules](#approve-a-widget-request)
and request limits below apply equally to pages.

1. Review everyone who can deploy to a dedicated HTTPS origin. Keep it
   separate from the dashboard and signed-in applications. The page can use
   available publisher sessions, store results and send them anywhere.
   Publishers control images, dependencies and network policy. The module
   image and script restrictions do not protect this page.
2. Review the HTML, author statement and public URLs. Check that the
   manifest has `widget.mode` set to `page` and `disclosure` set to
   `full-json`. Omit `imports` and `images`. Pin the exact manifest string
   in both board and grant. The example uses YAML `>-` to omit the final
   newline. Add the exact HTTPS origin without a trailing slash as
   `page_origin` on that grant. Confirm the endpoint, resource, access mode
   and upstream permissions independently.
3. Set `ENABLE_PRERELEASE_FEATURES=true`, [approve viewers](#approve-viewers-for-credentialed-access)
   and configure `WIDGET_GRANTS` and, for bearer access, `WIDGET_BEARERS`. Serve the
   dashboard top-level. Preserve its response headers. Preview application
   documents refuse framing, including by other dashboards. Allow the page
   origin through any parent frame policy and allow verification downloads.
4. Restart all instances, reload and select **Show history**. Check the response age or
   failure above the page. Open **Details** to verify the source and resource.
   The browser verifies one HTML
   download. The navigation may load different bytes, and dependencies and
   response headers can change. Budget for two cold HTML transfers.

**A missing bearer still lets an approved page load.** The publisher can see
the viewer’s network address, use publisher sessions and run code. Dashboard
denies the POST with HTTP 403 before contacting the API. The page can explain
what is unavailable. Dashboard shows **Request failed** and retains the last
successful response time. To stop new page loads, withdraw the grant, restart
every instance and reload open boards.

To delegate future page releases to a protected job, explicitly
[approve the dedicated origin for that widget](widget-production-releases.md#choose-which-releases-to-trust).
A module approval cannot authorize a page.

To upgrade manually, review a fresh versioned URL, pins and grant together. Replace
the old grant. To roll back, restore the previously reviewed board and
matching grant after checking that the publisher still deserves access.
To remove access, withdraw the grant and remove the panel. Restart all
instances and reload open boards after each change. Old tabs lose future
calls when the new settings take effect. Reload before disabling preview
to remove running pages. Already delivered data cannot be recalled.

### Approve a widget request

Administrators who trust future releases for one request widget can
[issue exact grants during deployment](widget-production-releases.md).
Manual approval remains the default.

Use this incubating panel when a viewer needs to filter a result in place. The
[incident board](../boards/incidents.yaml) lets the widget query checkout on
mount and change severity. The [module](../examples/widgets/incidents.mjs),
[author statement](../examples/widgets/incidents.txt), [manifest](../examples/widgets/incidents.json)
and [server grants](../examples/widgets/incidents-grants.json) form one example.
The example domains are placeholders. Supply your own HTTPS service and file hosts.

**Grant only the authority every viewer may exercise.** Any viewer can call
the dashboard directly with an arbitrary POST body, even without loading the
widget. On a public board that includes anonymous visitors. The server checks
the configured package and attaches a bearer only for a credentialed grant.
It cannot tell whether the widget composed the body. The upstream API or
gateway must enforce scope. A `checkout` resource label selects a grant but
cannot prevent a query for orders or a write. Check the credential's full
permissions, repeated call costs and effects before approval. Use a service
that never echoes secrets. Viewers and widget code can inspect and share the
entire successful JSON response, including application errors and extra fields.

For a [multi-file release](widget-author.md#reuse-code-across-request-panel-releases),
review the entry, each dependency and its exact URL and digest, and the
author statement together. All dependencies run with the same access.
Use one manifest pin for the package. A label, mapping or dependency change
requires a fresh review and grant. Remove obsolete grants when replacing
the board. To revoke service access, remove the grant and redeploy even if
the publisher has withdrawn code. A cached file cannot authorize requests.

**Trust every code publisher with the entire response.** Review the
origins of the entry and every dependency, including
[on-demand files](widget-author.md#load-a-chart-on-demand). The browser
checks executable hashes, but script requests can send private readings
in URLs to those origins. A publisher can observe viewer addresses and
actions. A redirect can reach another path on an approved origin.
Decline the grant if any of these recipients is unacceptable.

Review file sizes and cache headers before granting access. Native imports
have no dashboard download cap. Check the [publisher’s cache procedure](widget-author.md#cache-and-withdraw-a-request-module)
on existing installations too. Require strong ETags and `Cache-Control: no-cache`
for code and `Cache-Control: no-store` for the statement. On reload, a
missing statement blocks startup before code loads. A missing static import
blocks startup when revalidated. Previously fresh code can outlive withdrawal.
Open frames can keep running. To stop new API calls, remove the grant,
replace every serving instance and confirm the old request fails.
You cannot recall delivered data.

**Upgrading an earlier preview?** For deferred modules, follow the
[author migration](widget-author.md#load-a-chart-on-demand) and review
the new pin before replacing the grant. No external board using the old
format was available. Representative validation using the incident board
and the two generated history manifests gave these results with incubation on.

| History package                                                   | Built validator                                                                                                                  |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `importModule('chart')` and a dependency with `"lazy": true`      | Rejected at `request_widget.manifest` with instructions to replace the call, remove `lazy` and regenerate the manifest and grant |
| `import('./chart.js')` with URL and integrity for each dependency | Accepted with the updated manifest and pin                                                                                       |

Old grants containing `operation` and manifests containing `operations`
are rejected. Review the broader authority before replacing them. Update
the module to build its own body and regenerate the pins using the example
format. Reserve `board` and `panel` for [embedded modules](#approve-an-embedded-widget).

1. Review and [publish the files](widget-author.md#publish-and-pin). Update
   their URLs and pins in the manifest. The server never downloads a manifest.
   Copy the reviewed JSON into the board's YAML literal block, preserving the final newline. Compute the
   manifest pin from that same UTF-8 file. Set it in both the board and grant.
2. Set the same exact endpoint and resource on the panel and in the grant. Use
   a canonical HTTPS URL with a path and no credentials, query or fragment.
   For whole panels use one grant per manifest pin, endpoint and resource
   label, without IDs. For embedded modules add a separate grant with
   both IDs per approved build. Missing or duplicate matches deny the call.
   Treat a new manifest, module or statement as a new review.
   Only the administrator updates grants.
   A whole-panel grant applies wherever the same standalone request appears
   in the configuration. All named boards share an authentication policy.
   For separate audiences use
   [separate hostname deployments](#serve-boards-on-multiple-hostnames) with their own grants.
3. From a source checkout with dependencies installed, check the files and
   validate the board. Validation checks configuration and pins. It cannot
   establish server permission or reachability.

```sh
printf 'sha256-'
openssl dgst -sha256 -binary examples/widgets/incidents.json | openssl base64 -A
printf '\n'
npm run build:packages
ENABLE_PRERELEASE_FEATURES=true node packages/core/dist/cli.js validate --board-config boards/incidents.yaml
```

4. Enable incubation and [approve viewers](#approve-viewers-for-credentialed-access).
   Supply the grant array as the JSON string
   `WIDGET_GRANTS` in its environment, or in the individual hostname entry of
   `DASHBOARD_HOSTS_FILE` for hosted deployments. Hosted entries do not inherit
   process grants. For bearer access, inject `WIDGET_BEARERS` separately as a server environment
   secret, a JSON object such as `{"feed":"REPLACE_WITH_SECRET"}`. The grant's
   `credential` selects that key. These names are reserved from source adapters.
   Never put a bearer on the board, in the manifest or in a hosts file. Avoid
   duplicating the token under another source name. This example uses direct
   server settings. It does not provision AWS secrets or Compose variables.
5. Restart the server and reload the board. Forward POST requests to
   `/api/widget/:board/:panel` and preserve the frame route and headers.
   Check the response age above the frame and open **Details** for the source and resource.
   On OIDC boards,
   **Security** shows the endpoint, grant decision and whether the server
   attaches a bearer. Verify effective permissions at the upstream service.

**Use an anonymous upstream request** when a public API needs to be reached
through Dashboard. A publisher page contacting its own service directly needs
no proxy grant. For the incident board above, if your service accepts anonymous
POSTs, replace the credentialed grant with this `WIDGET_GRANTS` array.

```json
[
  {
    "integrity": "sha256-BNj32HYyS5H3kCvyOUj8bSoNRG5vH2E01Vu0RuDzP50=",
    "endpoint": "https://incidents.example.org/graphql",
    "resource": "checkout",
    "anonymous": true
  }
]
```

For an embedded anonymous module, include the same `board` and `panel` as
for a credentialed build request. Keep `ENABLE_PRERELEASE_FEATURES=true`
and the same viewer approval, including
explicit public approval on a public board. A page still requires `page_origin`.
Omit `WIDGET_BEARERS` if no grant uses it. Choose exactly one of `anonymous: true`
and `credential`. Missing secrets and duplicate matches deny proxy access.

Dashboard sends the original body without a bearer, viewer cookies or added
board data. The service sees the server's network address and may trust it.
Check what any viewer could read or change from that network with an arbitrary
body before granting access.

The host reports transport separately from the widget's interpretation. An HTTP
200 response can still contain application errors. A missing response, failed
request, stale exchange (two minutes, checked every ten seconds) or renderer
failure is labeled outside the frame. The example makes one upstream POST per
mount and one per change. Each viewer and reload adds calls. One-shot
requests run without automatic polling or retry. Each dashboard instance shares four concurrent
calls and 60 starts per rolling minute across all grants. Replicas and cold
starts have independent budgets. Requests allow 8 KiB from the browser,
256 KiB of response JSON after decompression and five seconds upstream.
The API exchange rejects redirects. The module frame cannot call APIs directly.
The browser loads pinned scripts from the approved code publishers.

**Rotate** by replacing the bearer under the same key and restarting every
instance. **Revoke** by removing the grant and restarting every instance.
Verify that the old request fails. Revoke the upstream credential immediately
if needed. In-flight calls and previously shared responses cannot be recalled.
For full rollback remove request panels and request blocks and unset `WIDGET_GRANTS` before
[disabling incubation](#enable-or-roll-back-widgets).

### Share scheduled reads

Two copies of the same queue widget can follow one schedule on an open
board. First confirm with the service owner that the operation is safe
to repeat and that both instances may receive the same full reply.
Identical POSTs can also be intentional writes. Use this option only
for a read-only service and review the request module's use of
[`watch`](widget-author.md#follow-one-dashboard-schedule).

In preview, add `"share_reads": true` to each participating server
`WIDGET_GRANTS` entry. Leave it out by default. For example, to share
between [an embedded build](../examples/widgets/build-incidents-grants.json)
and a [standalone panel](../examples/widgets/incidents-grants.json) on
the **same board**, use both grant shapes with the same reviewed watch
module pin. Keep the exact board and panel on each embedded grant.
The sample incident module uses one-shot calls and won't start polling
just because the grant changes. Pages and reading-only modules have no watch.

For a [build transfer](#approve-contributor-names-for-a-service), put
`"share_reads": true` alongside `transfer` on each host's exact grant.
Keep it off for lookup-only access. Even a module that normally watches
a roster can send the selected names or SHA in any request. Review the
full reply for every recipient and all possible request data with the
service owner. Dashboard cannot verify the service is read-only.

The dashboard groups matching package pins, endpoints, resource labels,
credential names (or anonymous access) and exact request text. Each host
needs its own effective permission. Separate tabs and viewers run their
own schedules. A filter change can start a separate read. On authenticated
boards, check **Security** for sharing approval at board load.

The first subscriber starts a read. An instance arriving during that
read can join it. One arriving later waits for the next scheduled read.
The host shows **Waiting for shared read** or **Shared waiting** beside
a one-shot **Request**. Each has its own failure and age since the last
successful response. There is no replay of a completed response. The interval after each
exchange uses the board's `refresh` (60 seconds by default, minimum
3 seconds, maximum 2,147,483,647 milliseconds). Panel overrides and
running build poll intervals do not affect it. Keep the two-minute
stale warning in mind when choosing a longer interval.

When a panel leaves, remaining subscribers keep the schedule. The last
departure stops it. A request already sent may still run upstream.
To stop sharing, remove `share_reads`, restart every serving instance
and reload displays. Reload after membership changes too. A change to
one member's approved build source or fields invalidates the old group
for all participants. Removing this
option leaves ordinary one-shot access in place.

### Approve external images

Request modules start with external images blocked. Review the
[manifest declaration](widget-author.md#display-optional-avatars) and the author’s
reason before approving the entire list. Any URL on any listed origin can
carry the full private response, even on a redirect or failed decode. Trust
every recipient, including other tenants sharing a host. The browser contacts
providers directly and may send their cookies. The dashboard neither inspects
URL contents nor adds credentials. Image approval adds no script or fetch access.

To approve, copy the reviewed manifest’s `integrity` value into a second
field named `images_integrity` on its matching `WIDGET_GRANTS` entry.
Review this permission separately for each embedded panel. Keep
both pins equal. Never automate copying approval to a new release. A changed
list changes the manifest pin. An absent or stale image pin leaves images
blocked while the matching request grant still works.

For a [build transfer](#approve-contributor-names-for-a-service), each
image provider can receive the selected commit fields, including names
or a full SHA, as well as service replies. Review every recipient for
both kinds of data. Even when two builds share a roster, approve images
only on the panels that need them. To add portraits to just one build,
set `images_integrity` only on its transfer grant. The other build can
still receive the roster and perform its own lookup with images blocked.

To withdraw, remove only `images_integrity`. Restart all replicas after either
change. **Reload every open board** including wall displays. Existing frames
retain their original permissions until replaced. On OIDC boards, open Security
details and compare running and new frame images. On any board, inspect the
fresh `/widget/v2` response’s Content-Security-Policy. Verify the exact
`img-src` list or its absence under `default-src 'none'` after withdrawal.

### Enable or roll back widgets

Only the operator can opt in. Set `ENABLE_PRERELEASE_FEATURES=true` for validation,
packaging and the server. Omission or `false` disables incubation. Other spellings
are invalid. For Compose, put it in `.env`. For a hosts file, a hostname can override
the process setting with `ENABLE_PRERELEASE_FEATURES: "true"` or `"false"`.
[Approve viewers](#approve-viewers-for-credentialed-access) before enabling credentials.
For [AWS](aws-setup.md), set it when running the package command and deploy the
generated template and parameters together. Review the widget, pin and permitted
origins separately before enabling it.

Use `board-config.prerelease.schema.json` next to your matching client's
`board-config.schema.json` for editor help. A modeline cannot enable the feature.
For a representative migration, extract the old example in a source checkout with
dependencies installed. No current consumer widget board was available. With incubation
off, validation asks you to remove the widget or enable incubation. With it on,
the same board fails at `boards.releases.panels[0].widget.security_policy` with
“Add security_policy with the reviewed HTTPS url and SHA-256 integrity or remove widget”.

```sh
npm run build:packages
archive=$(npm pack --silent --ignore-scripts @continuous-excellence/ze-great-dashboard-client@0.35.0)
tar -xzf "$archive" package/widgets/release.yaml package/widgets/release.mjs
ENABLE_PRERELEASE_FEATURES=false node packages/core/dist/cli.js validate --board-config package/widgets/release.yaml
ENABLE_PRERELEASE_FEATURES=true node packages/core/dist/cli.js validate --board-config package/widgets/release.yaml
```

Compare the module with the current showcase and review [its statement](../examples/widgets/release.txt).
For this example the module is unchanged. Add the following field alongside its
`integrity` inside `widget` and use the matching prerelease modeline. Replace the
example policy URL with the public location of those exact bytes before deployment.

```yaml
security_policy:
  url: https://policies.example.org/v1/release.txt
  integrity: sha256-9RzDtRO0RYoVVqH9aDRhyxOCHCAVQcDaqHTt87Q3suY=
```

This produces a migrated copy that passes structural validation. Set `ASSET_PATH`
to your matching client directory URL. The browser verifies both files at runtime.

```sh
cmp package/widgets/release.mjs examples/widgets/release.mjs &&
{
  printf '# yaml-language-server: $schema=%s/board-config.prerelease.schema.json\n' "${ASSET_PATH%/}"
  tail -n +2 package/widgets/release.yaml | awk '/^          config:/ {
    print "          security_policy:"
    print "            url: https://policies.example.org/v1/release.txt"
    print "            integrity: sha256-9RzDtRO0RYoVVqH9aDRhyxOCHCAVQcDaqHTt87Q3suY="
  } {print}'
} > migrated.yaml &&
ENABLE_PRERELEASE_FEATURES=true node packages/core/dist/cli.js validate --board-config migrated.yaml
```

To roll back, remove request panels, both server grant settings and every widget block.
Restore the standard modeline and validate
with the switch off. Deploy the built-in board before disabling the switch and
restarting or redeploying the server. Reload or close every dashboard tab. Disabling
blocks new frame loads but cannot stop code already running or retract delivered data.
An older server may still serve frames. Replace all old instances before relying on
the switch. A current client missing the mode keeps source evidence and displays
a disabled warning for a widget board.

Use a widget to replace the presentation of a scalar `http-value` or `pipeline-status`
panel. Keep the ordinary signal and source settings. The dashboard continues polling
and displays the panel label, source status, age and update warnings outside the frame.
Select **Unverified widget data** to see which reading the dashboard checked. Only the
host status describes the polled signal. The example below uses simulated release numbers.

![The TypeScript widget compares version 5.9.2 with 5.8.1 while the dashboard shows the source status and age](assets/remote-release.png)

### Use the release widget

Choose a reviewed version of `@continuous-excellence/ze-great-dashboard-client` that
includes `widgets/release.txt`. Set `VERSION` to that exact version, then run these
commands in an empty directory to extract the example without installing dependencies.

```sh
archive=$(npm pack --silent --ignore-scripts "@continuous-excellence/ze-great-dashboard-client@${VERSION:?Set VERSION to the exact release}")
tar -xzf "$archive" package/widgets/release.yaml package/widgets/release.mjs package/widgets/release.txt
```

Review all three files. Use `package/widgets/release.yaml` as a board or copy its `widget`
block onto a compatible HTTP value panel. The example reads the latest TypeScript
version from npm. Both URLs name the exact package version on jsDelivr.
Each file has its own SHA-256 pin. You can keep that widget version when you upgrade
the dashboard client. Keep the [schema modeline](#validation) on the first line
matched to the deployed client asset path, even if the widget uses an older version.

The browser permits widget requests to the **whole hosting origin**, including unrelated
packages on a shared CDN. For private signals, prefer a dedicated origin you control.
See the [hosting options](widget-author.md#choose-a-host) for UNPKG and self-hosting.

### Host your own module

The [source board](../boards/remote.yaml) uses placeholder hosts. Replace `widget.url` and
`widget.security_policy.url` each with a canonical HTTPS file URL without credentials, query, fragment or redirects. Keep
the supplied `integrity` for an unchanged copy of the [example module](../examples/widgets/release.mjs).
Follow the [author guide](widget-author.md#publish-and-pin) to compute a new pin after
reviewing changes. Serve both files with public CORS, keeping code separate from the dashboard client.

### Operate a remote panel

Deploy a matching dashboard server and client before enabling widgets. Forward
`/widget/v2` with its query and response headers intact. Allow room for the frame and
host evidence, starting with a 6 × 6 tile.

Review who can receive the **entire signal**, including links and errors, before enabling
a module. It can read its hosting origin and send data there. Optional `widget.connect`
adds up to 16 canonical HTTPS origins such as `https://metrics.example.org` without a
trailing slash, path or wildcard. It defaults to empty. Browser connection restrictions
cannot prevent all disclosure by malicious code. Put only public strings, numbers and
booleans in `widget.config`. The module receives no dashboard credentials. Remove the
`widget` block to return to the built-in view.

On boards with OIDC, open **Security** to see which widgets this page can run.
A disabled widget receives no readings from this page. For an enabled widget,
check the panel, code origin, data categories and allowed connections. The list
includes the code origin even with an empty `connect` list. If the widget fails,
its error appears beside its permissions. A crash can happen after delivery.
Loading the module alone does not send the reading to its host. Once running,
the code can forward or store it.
For modules and request pages, **Security** shows the exact verified statement
as plain text alongside a live external link. The linked content can change.
Matching bytes cannot establish that the author follows the policy. If verification
fails, **Security** reports that no policy was verified and withholds the link.

Every mount adds one fresh policy request before the module download, even without
Security. The host sends no credentials or referrer. The policy host sees the browser’s
network address and dashboard origin and gains no widget connection permission.
A failed check, timeout (eight seconds for the policy) or withdrawn file blocks startup
and leaves a warning beside the source. Intermediaries may still serve cached bytes.
Withdrawal cannot stop a running widget. Review, upgrade and roll back both pins together.

On boards without that dialog, review the same permissions in the board file.
Only enable a widget if you trust its author with the full reading and public
configuration.

## Local animation demo

`pipeline-animation-demo` is a local visualization aid for comparing active pipeline treatments.
It does not name a source, refresh interval, credential, or API endpoint. Without
`running_animation`, it rotates through all ten supported visible treatments on a 20-second loop,
including the overdue treatment after its 15-second advisory estimate. Set `demo_run_duration` to
change that rotation interval. Give it a visible `running_animation` value to hold one treatment
for focused review; that review mode uses a five-minute estimated run followed by a short overtime
tail before restarting. Set
`demo_review_duration` to change the focused-review interval and estimate. Both fields use duration
values such as `20s` or `5m`; omitted values retain the defaults. Add it to a local board while
choosing a treatment; omit it from a production board when it is no longer useful.

## Credentials

Never put a token or password in YAML. `token_env` contains only the name of the environment
variable that will hold the credential at runtime:

```yaml
sources:
  github:
    type: github-actions
    repo: your-org/your-repo
    token_env: GITHUB_TOKEN
```

The deployment must provide `GITHUB_TOKEN` through a separate runtime secret/environment strategy.
Anyone who can read the board file can see its contents.

The server reserves `WIDGET_BEARERS`, `WIDGET_GRANTS` and `WIDGET_READING_GRANTS`
for widget settings, ignoring case, even with prerelease features off.
If a source uses any of these names, rename its
environment variable or secret key and update the board reference before upgrading.
This applies to tokens, GitHub App credentials and Entra token file references.

In a representative copy of the [example board](../boards/example.yaml), the built
validator rejected both `token_env: WIDGET_BEARERS` and
`token_env: WIDGET_READING_GRANTS` at `sources["example-github"].token_env`
with “Rename the source credential and update this reference.” The same board passed
with `token_env: GITHUB_TOKEN`.

The published AWS template does not populate arbitrary `token_env` variables. Its default deployment
therefore supports public sources; private sources need the consumer-owned integration described in
[Private sources](aws-setup.md#private-sources).

## Single and multiple boards

For a simple deployment, use one board. It is selected automatically. If a configuration contains
multiple boards, set the `BOARD` runtime environment variable to the desired board name. An invalid
name, or omitting `BOARD` when there is more than one board, causes startup to fail and lists the
available names.

Set `BOARD` in the runtime environment when deploying a multi-board configuration.

## Validation

Use [Dashboard tools](../packages/tools/README.md#validate-a-board) to check
a board locally without a source checkout. The AWS CLI keeps its existing
`validate` command and performs the same checks.

The configuration is validated before it is loaded. Invalid files should report the schema error
instead of starting the dashboard. Start every board file with a schema modeline:

```yaml
# yaml-language-server: $schema=https://your-asset-host/dashboard/your-release-version/board-config.schema.json
```

Replace both URL placeholders with the asset host and release version you publish. The release
packager rewrites it to that exact release URL automatically. The published schema provides
editor feedback for structural rules, including required fields, supported animation values,
duration syntax, URLs and JSON paths, and the four-fact limit. Its
`x-dashboard-runtime-rules` extension lists the checks that require the dashboard runtime.

Packaging and startup validation remain authoritative: they parse YAML, verify that the first-line
modeline names a recognized schema file, and enforce relationships that JSON Schema cannot express,
such as unique IDs, paired or exclusive fields, panel/source compatibility, supported proxy
operations, environment-selected boards, credential lookup, and external availability. In
particular, check that:

- `boards` is a map containing at least one board.
- Each board contains at least one panel.
- Panel IDs are unique within each board.
- Refresh values use supported durations such as `60s` or `5m`.
- URLs and JSON paths use the supported formats for the panel type.

AWS packaging validates YAML, the schema modeline, the board schema, and supported panel/source operations before producing release artifacts. Errors identify the input file and the configuration field or panel to correct. HTTP value groups accept at most four facts; split larger groups into separate panels. Facts are never truncated. Repackage after correcting the file. Validation uses the installed tooling’s runtime contract and does not contact upstream services or read credentials.
