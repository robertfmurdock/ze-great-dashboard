# Delivery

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
