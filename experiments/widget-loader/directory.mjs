import assert from 'node:assert/strict'
import { chromium, firefox } from '@playwright/test'
import { compile, listen, pin } from './fixture.mjs'

const first = await compile('Today')
const next = await compile('Latest')
assert.notEqual(first.entry, next.entry)
for (const path of [first.runtime, first.chart])
  assert.equal(next.files.get(path), first.files.get(path))

let release, scenario
const traffic = []
const directory = []
const publisher = await listen((req, res) => {
  const code = release.files.get(req.url)
  const tag = `"${pin(code)}"`
  const conditional = req.headers['if-none-match'] === tag
  const status =
    req.url === release.chart && scenario === 'withdraw' ? 404 : conditional ? 304 : 200
  traffic.push({
    path: req.url,
    status,
    bytes: status === 200 ? Buffer.byteLength(code) : 0,
    headers: req.headers,
  })
  res.writeHead(status, { etag: tag })
  res.end(status === 200 ? code : undefined)
})

// Only this loopback publisher uses the file digest as its strong ETag.
async function serve(req, res) {
  directory.push(req.url)
  const code = release.files.get(req.url)
  if (!code) {
    res.writeHead(404)
    return res.end()
  }
  const tag = `"${pin(code)}"`
  const reuse = req.headers['if-none-match'] === tag
  const response = await fetch(publisher.url + req.url, {
    redirect: 'error',
    credentials: 'omit',
    headers: reuse ? { 'If-None-Match': tag } : {},
  })
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 'private, no-cache')
  res.setHeader('Content-Type', 'text/javascript')
  if (reuse && response.status === 304) {
    res.writeHead(304, { etag: tag })
    return res.end()
  }
  const bytes = Buffer.from(await response.arrayBuffer())
  if (response.status !== 200 || pin(bytes) !== pin(code)) {
    res.writeHead(502)
    return res.end()
  }
  res.writeHead(200, { etag: tag })
  res.end(bytes)
}

const host = await listen((req, res) => {
  if (req.url !== '/' && req.url !== '/frame') return serve(req, res)
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'text/html')
  if (req.url === '/')
    return res.end(
      '<link rel="icon" href="data:,"><iframe sandbox="allow-scripts" src="/frame"></iframe>',
    )
  const integrity = Object.fromEntries(
    [...release.files].map(([path, code]) => [host.url + path, pin(code)]),
  )
  const paths = Object.keys(integrity).join(' ')
  res.setHeader(
    'Content-Security-Policy',
    `sandbox allow-scripts; default-src 'none'; base-uri 'none'; worker-src 'none'; form-action 'none'; script-src 'nonce-probe' ${paths}`,
  )
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Integrity-Policy', 'blocked-destinations=(script)')
  res.end(`<!doctype html><head>
 <script type="importmap" nonce="probe">${JSON.stringify({ integrity })}</script>
 <script type="module" nonce="probe">
 const policy=document.createElement('meta')
 policy.httpEquiv='Content-Security-Policy'
 policy.content="script-src ${paths}"
 document.head.append(policy)
 const widget=await import('${release.entry}')
 if(${scenario === 'eager'}) await import('${release.chart}')
 await widget.render({container:document.querySelector('main')})
 </script></head><body><main></main></body>`)
})

async function observe(page, build, mode) {
  release = build
  scenario = mode
  traffic.length = directory.length = 0
  const markers = []
  const record = (msg) => {
    if (msg.type() === 'log') markers.push(msg.text())
  }
  page.on('console', record)
  await page.goto(host.url)
  const frame = page.frameLocator('iframe')
  const open = frame.getByRole('button', { name: 'Open chart' })
  await frame.getByText(build === first ? 'Today 2 incidents' : 'Latest 2 incidents').waitFor()
  const { entry, runtime, chart } = release
  const eager = mode === 'eager'
  const initial = eager ? [entry, runtime, chart] : [entry, runtime]
  assert.equal(markers.includes('chart evaluated'), eager)
  assert.deepEqual(directory, initial)
  assert.deepEqual(
    traffic.map((t) => t.path),
    initial,
  )
  const bytes = () => traffic.reduce((n, t) => n + t.bytes, 0)
  const ready = bytes()
  await open.click()
  const plot = frame.getByText('▮ ▮▮▮ ▮▮')
  if (mode === 'withdraw') {
    await frame.getByText('Chart unavailable').waitFor()
  } else {
    await plot.waitFor()
    await frame.getByRole('button', { name: 'Close chart' }).click()
    await plot.waitFor({ state: 'hidden' })
    await open.click()
    await plot.waitFor()
  }
  assert.deepEqual(directory, [entry, runtime, chart])
  assert.deepEqual(
    traffic.map((t) => t.path),
    directory,
  )
  const expected = { warm: [200, 304, 304], withdraw: [304, 304, 404] }
  assert.deepEqual(
    traffic.map((t) => t.status),
    expected[mode] ?? [200, 200, 200],
  )
  for (const { headers } of traffic) {
    for (const key of ['cookie', 'authorization', 'referer']) assert.equal(headers[key], undefined)
  }
  assert.equal(markers.filter((m) => m === 'runtime evaluated').length, 1)
  assert.equal(markers.filter((m) => m === 'chart evaluated').length, mode === 'withdraw' ? 0 : 1)
  console.log(
    mode,
    ready,
    bytes(),
    traffic.map((t) => t.status),
  )
  page.off('console', record)
  return { ready, total: bytes() }
}
try {
  for (const engine of [chromium, firefox]) {
    const browser = await engine.launch()
    try {
      console.log(engine.name(), browser.version())
      const cold = async () => {
        const page = await browser.newPage()
        page.setDefaultTimeout(4000)
        await page.context().addCookies([{ name: 'viewer', value: 'synthetic', url: host.url }])
        return page
      }
      const eager = await observe(await cold(), first, 'eager')
      const page = await cold()
      const lazy = await observe(page, first, 'lazy')
      assert.equal(eager.ready, lazy.total)
      assert.equal(lazy.total - lazy.ready, Buffer.byteLength(first.files.get(first.chart)))
      await observe(page, next, 'warm')
      await observe(page, next, 'withdraw')
    } finally {
      await browser.close()
    }
  }
} finally {
  host.server.close()
  publisher.server.close()
}
