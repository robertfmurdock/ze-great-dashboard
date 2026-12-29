import { fileURLToPath } from 'node:url'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { boardContractFor, boardSchemaModeline } from '@ze-great-dashboard/shared'
import { Hono } from 'hono'
import { stringify } from 'yaml'
import { startup } from './src/startup.ts'
import { StartupFailure } from './src/startup-failure.ts'

const host = '127.0.0.1'

function listen(resources, app) {
  return new Promise((resolve, reject) => {
    const server = serve({ fetch: app.fetch, hostname: host, port: 0 }, (info) =>
      resolve(`http://${host}:${info.port}`),
    )
    server.once('error', reject)
    resources.use(server)
  })
}

export async function serveDashboard(
  resources,
  { board, grants, readings, bearers, viewerApproval, prerelease },
  fetcher = fetch,
) {
  const assets = new Hono()
  assets.use('*', async (c, next) => {
    await next()
    c.header('Access-Control-Allow-Origin', '*')
  })
  assets.use(
    '*',
    serveStatic({
      root: fileURLToPath(
        new URL(
          './',
          import.meta.resolve('@continuous-excellence/ze-great-dashboard-client/client/index.html'),
        ),
      ),
    }),
  )
  const origin = await listen(resources, assets)
  const location = 'https://board.invalid/test.yaml'
  const schema = boardContractFor(prerelease === true).schemaUrl(origin)
  const source = `${boardSchemaModeline(schema)}\n${stringify(board)}`
  const { app } = await startup({
    logger: { log() {} },
    env: {
      HOST: host,
      ASSET_PATH: origin,
      BOARD_CONFIG_URL: location,
      ENABLE_PRERELEASE_FEATURES: prerelease === true ? 'true' : undefined,
      APPROVED_VIEWER_POLICY: viewerApproval,
      WIDGET_GRANTS: JSON.stringify(grants),
      WIDGET_READING_GRANTS: JSON.stringify(readings),
      WIDGET_BEARERS: JSON.stringify(bearers),
    },
    fetcher: (url, options) => {
      if (url === location && !options?.method) return Promise.resolve(new Response(source))
      if (url === `${origin}/index.html`) return fetch(url, options)
      return fetcher(url, options)
    },
  })
  return listen(resources, app)
}

// Only caller-supplied HTTPS services need a child with separate CA trust.
if (import.meta.main) {
  process.once('disconnect', () => process.exit())
  process.once('message', async (settings) => {
    try {
      const url = await serveDashboard(new AsyncDisposableStack(), settings)
      process.send({ url })
    } catch (error) {
      process.send({
        error: error instanceof StartupFailure ? error.diagnostic.category : 'startup',
      })
    }
  })
}
