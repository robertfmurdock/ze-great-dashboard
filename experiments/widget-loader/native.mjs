import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { chromium, firefox } from '@playwright/test'
import { build, version } from 'vite'

const pin = (bytes) => `sha256-${createHash('sha256').update(bytes).digest('base64')}`
const [result] = await build({
  configFile: false,
  logLevel: 'error',
  define: {
    'import.meta.env.LABEL': '"Today"',
    'import.meta.env.EAGER': false,
    'import.meta.env.OPTIONAL': null,
  },
  build: {
    write: false,
    lib: { entry: resolve(import.meta.dirname, 'summary.js'), formats: ['es'] },
  },
})
const files = new Map(result.output.map((chunk) => [`/${chunk.fileName}`, chunk.code]))
const path = (name) => `/${result.output.find((chunk) => chunk.name === name).fileName}`
const entry = path('summary')
const runtime = path('runtime')
const chart = path('chart')
const variant = `${chart}?extra=synthetic`
const changed = `${files.get(chart)};console.log('changed executed')`

async function listen(handler) {
  const server = createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}` }
}
let scenario
const requests = []
function moduleHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Content-Type', 'text/javascript')
  res.setHeader('Cache-Control', 'no-store')
}
const publisher = await listen((req, res) => {
  requests.push(req.url)
  moduleHeaders(res)
  if (scenario === 'redirect' && req.url === chart) {
    res.writeHead(302, { location: '/unlisted' })
    return res.end()
  }
  if (
    req.url === variant ||
    req.url === '/unlisted' ||
    (scenario === 'tamper' && req.url === chart)
  )
    return res.end(changed)
  res.end(files.get(req.url))
})

// Only the fixture's own emitted files can select a publisher URL.
const inventory = new Map(
  [...files].map(([path, code]) => [
    `/package${path}`,
    { url: publisher.url + path, integrity: pin(code) },
  ]),
)
async function relay(req, res) {
  moduleHeaders(res)
  const file = inventory.get(req.url)
  if (!file) {
    res.writeHead(404)
    return res.end()
  }
  try {
    const response = await fetch(file.url, { redirect: 'error', credentials: 'omit' })
    const bytes = Buffer.from(await response.arrayBuffer())
    if (!response.ok || pin(bytes) !== file.integrity) throw Error('Rejected file')
    res.end(bytes)
  } catch {
    res.writeHead(502)
    res.end()
  }
}

// Runs in the opaque frame after both script policies apply.
async function mount({ url, query, mode, digest }) {
  const widget = await import(url)
  await widget.render({ container: document.querySelector('main') })
  if (mode === 'baseline' || mode === 'query') {
    await import(query).catch(() => {})
  } else if (digest) {
    const script = document.createElement('script')
    script.type = 'module'
    script.crossOrigin = 'anonymous'
    script.integrity = digest
    script.src = query
    await new Promise((resolve) => {
      script.onload = script.onerror = resolve
      document.head.append(script)
    })
  }
  document.title = 'done'
}

let route
const dashboard = await listen((req, res) => {
  if (req.url.startsWith('/package/')) return relay(req, res)
  res.setHeader('Content-Type', 'text/html')
  if (req.url === '/')
    return res.end('<!doctype html><iframe sandbox="allow-scripts" src="/frame"></iframe>')
  const base = route === 'relay' ? `${dashboard.url}/package` : publisher.url
  const integrity = Object.fromEntries([...files].map(([path, code]) => [base + path, pin(code)]))
  const paths = Object.keys(integrity).join(' ')
  const hashes = Object.values(integrity)
    .map((hash) => `'${hash}'`)
    .join(' ')
  const policy = `sandbox allow-scripts; default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'nonce-probe' ${paths}`
  res.setHeader('Content-Security-Policy', policy)
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (scenario !== 'baseline') res.setHeader('Integrity-Policy', 'blocked-destinations=(script)')
  const digest =
    scenario === 'reuse' ? pin(files.get(chart)) : scenario === 'self' ? pin(changed) : undefined
  const input = { url: base + entry, query: base + variant, mode: scenario, digest }
  res.end(`<!doctype html><head>
 <script type="importmap" nonce="probe">${JSON.stringify({ integrity })}</script>
 <script type="module" nonce="probe">
 const policy=document.createElement('meta')
 policy.httpEquiv='Content-Security-Policy'
 policy.content="script-src ${route === 'hashes' ? hashes : paths}"
 document.head.append(policy)
 await (${mount})(${JSON.stringify(input)})
 </script></head><body><main></main></body>`)
})

async function observe(browser) {
  requests.length = 0
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const markers = []
  page.on('console', (message) => {
    if (message.type() === 'log') markers.push(message.text())
  })
  await page.goto(dashboard.url)
  const frame = page.frames().find((frame) => frame.url().endsWith('/frame'))
  await frame.waitForFunction(() => document.title === 'done')
  const initial = requests.slice()
  if (['open', 'tamper', 'redirect'].includes(scenario)) {
    assert.deepEqual(initial, [entry, runtime])
    await frame.getByRole('button', { name: 'Open chart' }).click()
    await frame.getByText(scenario === 'open' ? '▮ ▮▮▮ ▮▮' : 'Chart unavailable').waitFor()
  }
  console.log(route, scenario, requests.slice(2), markers)
  assert.deepEqual(requests.slice(0, 2), [entry, runtime])
  assert.deepEqual(markers.slice(0, 2), ['runtime evaluated', 'summary rendered'])
  if (scenario === 'open') assert.deepEqual(markers.slice(2), ['chart evaluated'])
  // Snapshot the observed browser behavior, including unwanted publisher contact.
  const direct = route !== 'relay'
  const executesVariant = route === 'paths' && ['baseline', 'self'].includes(scenario)
  const contactsVariant = executesVariant || (direct && scenario === 'reuse')
  const expected = {
    open: [chart],
    tamper: [chart],
    redirect: direct ? [chart, '/unlisted'] : [chart],
  }
  assert.deepEqual(requests.slice(2), expected[scenario] ?? (contactsVariant ? [variant] : []))
  assert.equal(markers.includes('changed executed'), executesVariant)
  await page.close()
}
try {
  for (const engine of [chromium, firefox]) {
    const browser = await engine.launch()
    try {
      console.log('Vite', version, engine.name(), browser.version())
      for (route of ['paths', 'hashes', 'relay']) {
        for (scenario of ['open', 'tamper', 'baseline', 'query', 'self', 'reuse', 'redirect'])
          await observe(browser)
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  dashboard.server.close()
  publisher.server.close()
}
