import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { prereleaseFlag } from '@ze-great-dashboard/shared'
import { z } from 'zod'

const DEFAULT_BOARD_CONFIG_URL = fileURLToPath(
  new URL('../../../boards/example.yaml', import.meta.url),
)

/**
 * Environment configuration for the server.
 *
 * Validated once at boot. A misconfiguration should fail like the misconfiguration it is, at the
 * moment someone can still see the logs — not as a 500 per request later.
 */
const configSchema = z.object({
  /**
   * Where the built client lives. Points at a versioned CDN path in a deployment
   * (`https://assets.../dashboard/1.0.7`) or at the Vite dev server locally. Trailing slashes are
   * trimmed so `${assetPath}/index.html` never doubles up.
   */
  assetPath: z
    .string({
      error: 'ASSET_PATH is required — the server has no client to serve without it.',
    })
    .min(1, 'ASSET_PATH is required — the server has no client to serve without it.')
    .transform((value) => value.replace(/\/+$/, '')),
  prerelease: prereleaseFlag,
  proxyPath: z.string().min(1).default('/api'),
  /** A URL or a local file path. Local development uses a path and needs no credential. */
  boardConfigUrl: z.string().min(1).default(DEFAULT_BOARD_CONFIG_URL),
  /** Optional for single-board files; startup selects the only board automatically. */
  board: z.string().min(1).optional(),
  /** Optional ARN of the one Secrets Manager JSON credential map for this Lambda. */
  secretReference: z.string().min(1).optional(),
  /** Immutable server image identifier, supplied by the image build and emitted only in startup logs. */
  serverRelease: z.string().min(1).default('development'),
  port: z.coerce.number().int().min(1).max(65535).default(3000),
  host: z.string().min(1).default('localhost'),
  /**
   * How long to keep retrying an unreachable template before giving up, in milliseconds.
   *
   * Zero — the default, and what every deployment uses — means a bad ASSET_PATH fails on the first
   * attempt, which is the behavior a misconfiguration deserves. `npm run dev` sets a few seconds
   * because it starts the server and the Vite dev server at the same moment, and without this the
   * local loop is a race the developer loses about half the time.
   */
  templateWaitMillis: z.coerce.number().int().min(0).default(0),
  /** Explicitly suppresses only the deployed authless warning, never required mode. */
  allowUnprotectedDashboard: z
    .enum(['true'])
    .optional()
    .transform((value) => value === 'true'),
})

export type ServerConfig = z.infer<typeof configSchema>

export function loadConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  const result = configSchema.safeParse({
    assetPath: env.ASSET_PATH,
    prerelease: env.ENABLE_PRERELEASE_FEATURES,
    proxyPath: env.PROXY_PATH,
    boardConfigUrl: env.BOARD_CONFIG_URL,
    board: env.BOARD,
    secretReference: env.SECRET_REFERENCE,
    serverRelease: env.SERVER_RELEASE,
    port: env.PORT,
    host: env.HOST,
    templateWaitMillis: env.TEMPLATE_WAIT_MS,
    allowUnprotectedDashboard: env.ALLOW_UNPROTECTED_DASHBOARD,
  })

  if (!result.success) {
    throw new Error(`Invalid server configuration:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}

/** Stable public diagnostic identifier; the path itself is never copied into request logs. */
export function assetPathId(assetPath: string): string {
  return `sha256:${createHash('sha256').update(assetPath).digest('hex')}`
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1'])

export function isLocalHost(host: string): boolean {
  return LOCAL_HOSTS.has(host)
}
