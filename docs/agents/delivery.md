# Delivery

## Release rehearsals

Follow the [simulation safeguards](../../AGENTS.md#checks-and-commits).
In [the publisher](../../scripts/publish-packages.mjs), `--publish-tarball` selects
simulation by the `-SNAPSHOT` version suffix. Adding `--dry-run` alone is unsafe.

## Dependencies

- When evaluating React tooling, give the React team’s recommended path a slight preference
  to stay current with the ecosystem. Verify compatibility, behavior and cost on this project.
- Justify each new dependency's benefit and cost in the same change. Prefer existing tools
  (Hono `app.request()`, Git `core.hooksPath`, Biome for lint and formatting).
- When retiring the last supported use of a dependency, tool or service, check local
  development, tests, CI and release paths. Remove obsolete wiring, declarations and
  documentation in the same slice.
- Daily `Update npm dependencies` PRs cover direct dependencies in root and all workspaces.
  Rebase auto-merge relies solely on Build and normal branch protection. Review GitHub Actions,
  Docker base images and the npm pin separately (CI uses Node 26/npm 11.19.0).

## AWS administration

Provide reusable deployment artifacts that fit operators’ existing infrastructure.
Leave general cloud management and deployment decisions with the operator.

Never wrap or run AWS CLI for consumers except clearly named and documented read-only diagnostics.
Validate local inputs and emit stable files, template paths or structured arguments. Provide
machine-readable output and copyable commands for admins and CI to invoke explicitly, keeping
identity, approvals, logs and side effects visible.

## Immutable Web Application

Build once without environment values and publish to `{cdn}/dashboard/{version}/`. Promote or
roll back via one server environment variable.

- Always set `base: '/__ASSET_PATH__/'` in `vite.config.ts`. Vite serves that prefix in dev.
  The server replaces only the sentinel with the real asset path in every environment.
- Fetch deployable `{assetPath}/index.html` at runtime. Baking it into the image risks mismatched
  hashed assets. Never use `<base href>` (it redirects even `/api` to the CDN).
- Inject `window.env` first in `<head>` before module evaluation. Serve the entrypoint with
  `cache-control: no-store` and cache immutable assets aggressively.
- `e2e/hosted-deployments.spec.ts` exercises two differently hashed versions via the packaged server.
