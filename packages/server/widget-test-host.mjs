import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { boardContractFor, boardSchemaModeline } from '@ze-great-dashboard/shared'
import { Hono } from 'hono'
import { stringify } from 'yaml'
import { startup } from './src/startup.ts'
import { StartupFailure } from './src/startup-failure.ts'

process.once('disconnect', () => process.exit())
process.once('message', async ({ board, grants, bearers, viewerApproval, prerelease }) => {
  const host = '127.0.0.1'
  const assets = new Hono()
  assets.use('*', async (c, next) => {
    await next()
    c.header('Access-Control-Allow-Origin', '*')
  })
  assets.use('*', serveStatic({ root: './' }))
  const origin = await new Promise((resolve) =>
    serve({ fetch: assets.fetch, hostname: host, port: 0 }, (info) =>
      resolve(`http://${host}:${info.port}`),
    ),
  )
  const location = 'https://board.invalid/test.yaml'
  const schema = boardContractFor(prerelease === true).schemaUrl(origin)
  const source = `${boardSchemaModeline(schema)}\n${stringify(board)}`
  try {
    const { app } = await startup({
      env: {
        HOST: host,
        ASSET_PATH: origin,
        BOARD_CONFIG_URL: location,
        ENABLE_PRERELEASE_FEATURES: prerelease === true ? 'true' : undefined,
        APPROVED_VIEWER_POLICY: viewerApproval,
        WIDGET_GRANTS: JSON.stringify(grants),
        WIDGET_BEARERS: JSON.stringify(bearers),
      },
      fetcher: (url, options) =>
        url === location && !options?.method
          ? Promise.resolve(new Response(source))
          : fetch(url, options),
    })
    serve({ fetch: app.fetch, hostname: host, port: 0 }, (info) =>
      process.send({ url: `http://${host}:${info.port}` }),
    )
  } catch (error) {
    process.send({ error: error instanceof StartupFailure ? error.diagnostic.category : 'startup' })
  }
})
