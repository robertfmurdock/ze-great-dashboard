import { Hono } from 'hono'
import { widgetFrame } from '../packages/server/src/widget-frame.ts'

// Run this route under the development loader, outside Playwright's own TS transform.
const app = new Hono().get('/widget/v2', widgetFrame)
const response = await app.request(process.argv[2])
process.stdout.write(
  JSON.stringify({
    status: response.status,
    headers: Object.fromEntries(response.headers),
    body: await response.text(),
  }),
)
