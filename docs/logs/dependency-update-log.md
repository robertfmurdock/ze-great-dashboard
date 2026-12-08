# Automated npm dependency updates

Recorded 2026-09-02.

The repository now uses `npm-check-updates` as a pinned development tool to update direct npm
dependencies. Pinning makes the automated manifest-editing behavior reviewable and repeatable; it
does add one development dependency and its transitive supply-chain surface, justified by replacing
an error-prone manual multi-workspace update process.

The updater includes the root package and every npm workspace. A workspace is a release-relevant
part of the product even where it is not published independently, so leaving one behind would make
the automation a partial confidence claim. It regenerates the lockfile with lifecycle scripts
disabled.

The automation creates a pull request and requests rebase auto-merge rather than merging itself.
The normal Build workflow and protected-branch requirements remain the release-confidence boundary;
there is no dependency-specific passing shortcut. A regression exposed by an update should add the
smallest meaningful test through the affected real interface, preserving evidence for the same
failure class without duplicating structural coverage.

GitHub Actions and Docker base-image updates are intentionally excluded. They alter CI privileges
or runtime-image provenance and deserve a deliberate human review rather than npm's package update
mechanism.

Clarification, 2026-09-02: focused checks are encouraged during implementation to shorten the
feedback loop, but every commit still runs the unified `npm run check` gate. That preserves broad
release evidence without making every small iteration pay for unrelated interfaces. The updater now
also fails if it changes anything outside the root/workspace manifests and lockfile, rather than
silently leaving an unexpected modification unstaged. Updating the pinned npm toolchain is deferred
until its relationship to the Node 24/npm 11.19.0 CI contract receives a separate review.

The permitted-update set is derived from the root `workspaces` declaration by one repository script.
The workflow invokes that script before staging all changes, avoiding a second workflow-specific
allowlist that could silently drift as workspaces change.

After the first manual runs, auto-merge was enabled and `main` gained its required **Build and
check** branch-protection gate. The workflow now also removes its pushed update branch if PR creation
fails, while preserving a branch once its PR exists for normal CI and recovery.

Clarification, 2026-10-08: `@playwright/test` has a coupled, externally published browser-image
artifact. The package update remains automated, but only when MCR exposes the exact
`mcr.microsoft.com/playwright:v{version}-noble` manifest used by the Docker-backed browser checks.
When npm publishes first, the updater restores the preceding Playwright constraint, regenerates the
lockfile for the other updates, and reports the deferral. An MCR error other than an absent manifest
fails the updater rather than treating an unavailable registry as a safe deferral. This retains the
fast containerized browser evidence while making the release-artifact boundary explicit.

Clarification, 2026-12-08: The Hono 5 update removed `hono/aws-lambda`, which the Lambda
entry point imported. The existing typecheck and Lambda bundle build caught the missing export.
The server now depends on Hono's standalone `@hono/aws-lambda` adapter to keep the same Lambda
event and response conversion. This adds one direct package to track and bundle, with Hono as
its only package dependency (a peer already present in the server).

## Dependabot baseline and npm remediation — 2026-12-08

Dependabot alerts were disabled. After enabling them, GitHub reported alerts #1–#5 on the
experiment template's development-only Hono 4.13.13 pin. All five list 4.13.16 as the first
patched release. The shared template now pins Hono 4.13.24 for both experiment conditions. The
experiment sits outside the npm workspaces, so the daily updater and the root audit miss it.
The shipped server already resolved Hono 5.0.0 on `main`.

The root npm audit independently reported one high-severity advisory, GHSA-37g9-w4hg-h9qr,
against `ws` 8.21.3. npm also counted three affected dependents. `ws` comes from the client
workspace's `happy-dom` test environment and the production-only audit was clear. GitHub later
listed the same advisory as auto-dismissed alert #6. Refreshing
`ws` within the existing range selected 8.23.1, above the 8.23.0 fix, without adding an override.

After merge, check Dependabot alerts #1–#5 for the fixed state and review any new alerts from the
default-branch scan. Verify `ws` separately with npm audit because GitHub already auto-dismissed
#6. The GitHub setting enables alerting alongside the existing daily npm update workflow.
