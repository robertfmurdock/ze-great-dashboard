import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { Hono } from 'hono'
import { build, version } from 'vite'
import { widgetFrame } from '../../packages/server/src/widget-frame.ts'

const root = import.meta.dirname
const pin = (body) => `sha256-${createHash('sha256').update(body).digest('base64')}`
async function compile(entry, options = {}) {
  const [result] = await build({
    root,
    configFile: false,
    logLevel: 'error',
    ...options,
    build: {
      write: false,
      target: 'esnext',
      lib: { entry: resolve(root, entry), formats: ['es'] },
    },
  })
  return result.output.filter((file) => file.type === 'chunk')
}

const [host] = await compile('host.jsx', { define: { 'process.env.NODE_ENV': '"production"' } })
async function listen(handler) {
  const server = createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}` }
}
let fixture
const app = new Hono().get('/widget/v2', widgetFrame)
const dashboard = await listen(async (req, res) => {
  if (req.url === '/fixture') return res.end(JSON.stringify(fixture))
  if (req.url === '/host.js') {
    res.setHeader('Content-Type', 'text/javascript')
    return res.end(host.code)
  }
  if (req.url === '/')
    return res.end('<!doctype html><body><script type="module" src="/host.js"></script>')
  const response = await app.request(req.url)
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(await response.text())
})
const files = new Map()
const transfers = []
function report(...phase) {
  console.log(
    ...phase,
    transfers.reduce((total, [, , bytes]) => total + bytes, 0),
    'bytes',
    transfers,
  )
}
const assets = await listen((req, res) => {
  const body = files.get(req.url)
  const etag = body && `"${pin(body)}"`
  const status = !body ? 404 : req.headers['if-none-match'] === etag ? 304 : 200
  transfers.push([req.url, status, status === 200 ? Buffer.byteLength(body) : 0])
  res.setHeader('Access-Control-Allow-Origin', '*')
  if (etag) res.setHeader('ETag', etag)
  res.writeHead(status)
  res.end(status === 200 ? body : '')
})

const browser = await chromium.launch()
console.log({ vite: version, chromium: browser.version() })
try {
  for (const mode of ['relative', 'dynamic', 'bare', 'eager', 'lookup', 'tamper', 'unknown']) {
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    const events = []
    page.on('console', (msg) => {
      events.push(msg.text())
      console.log(msg.text())
    })
    page.on('pageerror', console.error)
    for (const label of mode === 'lookup' ? ['Today', 'Latest'] : ['Today']) {
      events.length = 0
      transfers.length = 0
      files.clear()
      const { widget, optional } = await prepare(mode, label)
      fixture = { widget, optional }
      await page.goto(dashboard.url)
      const frame = page.frameLocator('iframe')
      if (mode === 'relative') {
        await page.getByRole('alert').filter({ hasText: 'Widget crashed' }).waitFor()
        assert(!events.includes('summary rendered'))
        report(mode)
        continue
      }
      await frame.getByText(`${label} 2 incidents`, { exact: false }).waitFor()
      const deferred = ['lookup', 'tamper', 'unknown'].includes(mode)
      const success = mode === 'lookup' || mode === 'eager'
      const paths = () => transfers.map(([path]) => path).sort()
      const initial = ['/policy', '/summary']
      if (mode !== 'dynamic') initial.push('/runtime')
      if (!deferred) initial.push('/chart')
      assert.deepEqual(paths(), initial.sort())
      assert.equal(events.includes('chart evaluated'), mode === 'eager')
      report(mode, label, 'ready')
      await frame.getByRole('button', { name: 'Open chart' }).click()
      await frame.getByText(success ? '▮ ▮▮▮ ▮▮' : 'Chart unavailable').waitFor()
      if (deferred && mode !== 'unknown') initial.push('/chart')
      assert.deepEqual(paths(), initial.sort())
      assert.equal(events.filter((value) => value === 'chart evaluated').length, success ? 1 : 0)
      assert(!events.includes('tampered'))
      report('expanded')
    }
    await page.close()
  }
} finally {
  await browser.close()
  dashboard.server.close()
  assets.server.close()
}

async function prepare(mode, label) {
  const native = mode === 'relative' || mode === 'dynamic'
  const mediated = !native && !['bare', 'eager'].includes(mode)
  const options = {
    define: {
      'import.meta.env.LABEL': JSON.stringify(label),
      'import.meta.env.EAGER': mode === 'eager',
      'import.meta.env.OPTIONAL': JSON.stringify(
        mediated ? (mode === 'unknown' ? `${assets.url}/unlisted` : 'chart') : null,
      ),
    },
    plugins: [
      {
        name: 'author-build',
        enforce: 'pre',
        resolveId(id, importer) {
          // Isolate relative import() by removing the summary's static edge.
          if (mode === 'dynamic' && id === './runtime.js' && importer?.endsWith('/summary.js'))
            return '\0inline'
          if (native) return
          if (id === './runtime.js') return { id: 'runtime', external: true }
          if (id === './chart.js') return { id: 'chart', external: true }
        },
        load(id) {
          if (id === '\0inline') return 'export const incidents=[1,3,2]'
        },
      },
    ],
  }
  const chunks = await compile('summary.js', options)
  if (!native)
    chunks.push(...(await compile('runtime.js')), ...(await compile('chart.js', options)))
  function publish(name, body) {
    files.set(`/${name}`, body)
    return { url: `${assets.url}/${name}`, integrity: pin(body) }
  }
  const modules = {}
  for (const chunk of chunks) {
    console.log(
      chunk.name,
      chunk.code.split('\n').filter((line) => line.includes('import')),
      pin(chunk.code),
    )
    modules[chunk.name] = { name: chunk.name, ...publish(chunk.name, chunk.code) }
  }
  const { summary, runtime, chart } = modules
  assert(summary && chart)
  if (mode === 'tamper') files.set('/chart', `${files.get('/chart')};console.log('tampered')`)
  return {
    widget: {
      url: summary.url,
      integrity: summary.integrity,
      security_policy: publish('policy', 'Displays incidents'),
      imports: [runtime, ...(mediated ? [] : [chart])].filter(Boolean),
    },
    optional: mediated ? chart : undefined,
  }
}
