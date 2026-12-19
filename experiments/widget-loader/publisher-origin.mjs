// Disposable loopback comparison. Never connect these synthetic boards to a real grant.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createPublicKey } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { Hono } from 'hono'
import { widgetFrame } from '../../packages/server/src/widget-frame.ts'
import { entrypointExperiment } from './entrypoint.mjs'
import { compile, pin } from './fixture.mjs'

function temporaryCertificate() {
  const dir = mkdtempSync(join(tmpdir(), 'publisher-'))
  try {
    const path = join(dir, 'key.pem')
    const cert = execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-days',
        '1',
        '-subj',
        '/CN=demo.test',
        '-keyout',
        path,
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    )
    return { key: readFileSync(path), cert }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const { key, cert } = temporaryCertificate()
const app = new Hono().get('/frame', widgetFrame)
const { files, entry, runtime, chart } = await compile('Today')
let mode,
  policy,
  logs = [],
  grant = true
const entrypoint = process.argv.includes('--entrypoint') ? entrypointExperiment() : undefined
const server = createServer(
  { key, cert },
  entrypoint?.serve ??
    ((req, res) => (policy === 'channel' ? channel(req, res) : delivery(req, res))),
)
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = (h) => `https://${h}:${server.address().port}`
const pub = origin('page.demo.test'),
  cdn = origin('cdn.demo.test'),
  board = origin('board.one.test')
const partitioned = process.argv.includes('--partitioned')
let browser
try {
  browser = await chromium.launch({
    args: [
      ...(partitioned ? ['--enable-features=SplitCacheByNetworkIsolationKey'] : []),
      '--no-proxy-server',
      '--host-resolver-rules=MAP *.test 127.0.0.1',
      '--ignore-certificate-errors-spki-list=' +
        pin(createPublicKey(key).export({ type: 'spki', format: 'der' })).slice(7),
    ],
  })
  console.log(
    browser.version(),
    { partitioned, board, pub, cdn },
    [...files].map(([f, b]) => [f, pin(b)]),
  )
  if (entrypoint) await entrypoint.run(browser, pub, [board, origin('board.demo.test')])
  else {
    await measureDelivery()
    await probeChannel()
  }
} finally {
  server.close()
  await browser?.close()
}

async function delivery(req, res) {
  const path = req.url
  if (files.has(path)) {
    const code = files.get(path),
      etag = `"${pin(code)}"`,
      match = req.headers['if-none-match'] === etag
    logs.push([
      path,
      req.headers.origin,
      match ? 304 : 200,
      match ? 0 : Buffer.byteLength(code),
      req.headers['if-none-match'],
    ])
    res.writeHead(match ? 304 : 200, {
      'Timing-Allow-Origin': '*',
      'Content-Type': 'text/javascript',
      'Access-Control-Allow-Origin': policy === 'public' ? '*' : pub,
      'Cache-Control': policy === 'validate' ? 'no-cache' : 'public,max-age=31536000,immutable',
      etag,
    })
    return res.end(match ? '' : code)
  }
  if (path.startsWith('/frame')) {
    const r = await app.request(path)
    res.writeHead(r.status, Object.fromEntries(r.headers))
    return res.end(await r.text())
  }
  res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' })
  if (path === '/app' || path === '/page') {
    return res.end(`<main></main><script type=module>
      function report(state) {
        if (parent === window) document.title = state
        else parent.postMessage(state, '*')
      }
      try {
        const widget = await import('${cdn + entry}')
        await widget.render({container: document.querySelector('main')})
        report('ready')
      } catch { report('module') }
    </script>`)
  }
  const src =
    mode === 'current'
      ? `/frame?${new URLSearchParams({ origin: cdn, pin: pin(files.get(entry)), isolated: '1' })}`
      : `${pub}/page`
  const mount = {
    url: cdn + entry,
    config: {},
    data: null,
    imports: [runtime, chart].map((file) => ({ url: cdn + file, integrity: pin(files.get(file)) })),
  }
  res.end(`<script>
    onmessage = ({ports, data}) => {
      if (!ports.length) document.title = data
      else {
        ports[0].onmessage = event => document.title = event.data
        ports[0].postMessage(${JSON.stringify(mount)})
      }
    }
  </script><iframe sandbox="allow-scripts ${mode === 'page' ? 'allow-same-origin' : ''}" src="${src}"></iframe>`)
}

async function measureDelivery() {
  for ([mode, policy] of [
    ['current', 'restricted'],
    ['opaque', 'restricted'],
    ['page', 'restricted'],
    ['current', 'public'],
    ['page', 'public'],
    ['page', 'validate'],
  ]) {
    const p = await browser.newPage()
    p.on('pageerror', console.error)
    for (const top of [
      `${pub}/app`,
      origin('board.demo.test'),
      board,
      board,
      origin('board.two.test'),
      board,
    ]) {
      logs = []
      await p.goto(top)
      await p.waitForFunction(() => document.title, null, { timeout: 3000 })
      const blocked = policy === 'restricted' && mode !== 'page' && top !== `${pub}/app`
      assert.equal(await p.title(), blocked ? 'module' : 'ready')
      if (!blocked) {
        const f = top.endsWith('/app') ? p : p.frameLocator('iframe')
        await f.getByRole('button', { name: 'Open chart' }).click({ timeout: 2000 })
        await f.getByText('▮ ▮▮▮ ▮▮').waitFor({ timeout: 2000 })
      }
      console.log(
        mode,
        policy,
        top,
        await p.title(),
        logs,
        await p
          .frames()
          .at(-1)
          .evaluate(() =>
            performance
              .getEntriesByType('resource')
              .filter((e) => e.name.includes('cdn.demo'))
              .map((e) => [e.transferSize, e.decodedBodySize]),
          ),
      )
      if (blocked) break
    }
    await p.close()
  }
}
function channel(req, res) {
  const path = req.url
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Type', 'text/html')
  const other = origin('other.test')
  if (path.startsWith('/sink')) {
    logs.push(req.headers.host + path)
    return res.end('ok')
  }
  if (path === '/call') {
    logs.push(grant ? 'accepted' : 'denied')
    return res.end(grant ? 'synthetic' : 'denied')
  }
  if (path === '/') {
    const url = mode === 'wrong' ? `${other}/widget` : `${pub}/widget`
    return res.end(`<script>
// Deliberately accept a fresh handshake after navigation to expose the limit of origin checks.
let active
onmessage=e=>{
if(e.source!==document.querySelector('iframe').contentWindow||e.origin!=='${pub}'){console.log('blocked',e.data);return}
if(active)active.close()
const {port1,port2}=new MessageChannel()
active=port1
port1.onmessage=async()=>port1.postMessage(await (await fetch('/call')).text())
e.source.postMessage('reading','${pub}',[port2])
}
</script><iframe sandbox="allow-scripts allow-same-origin" src="${url}"></iframe><iframe sandbox="allow-scripts allow-same-origin" src="${pub}/sibling"></iframe>`)
  }
  if (path === '/widget' && mode.startsWith('redirect')) {
    res.writeHead(302, { Location: `${mode === 'redirect-away' ? other : pub}/replacement` })
    return res.end()
  }
  res.end(`<script>
onmessage=e=>{
window.port=e.ports[0]
port.onmessage=async r=>{
await fetch('${other}/sink?'+e.data+'-'+r.data,{mode:'no-cors'})
document.body.textContent=r.data
}
port.postMessage('request')
}
parent.postMessage('${mode} ${path}','${board}')
</script><body>${mode}</body>`)
}
async function probeChannel() {
  policy = 'channel'
  let originalPin
  for (mode of ['original', 'changed', 'redirect-local', 'redirect-away', 'wrong', 'navigate']) {
    logs = []
    const p = await browser.newPage()
    p.on('console', (m) => {
      if (m.text().startsWith('blocked')) console.log(m.text())
    })
    const rejected = ['wrong', 'redirect-away'].includes(mode)
    const done = p.waitForEvent(
      'console',
      (m) => m.text().startsWith('blocked') && m.text().endsWith('/sibling'),
    )
    const refusal = rejected
      ? p.waitForEvent(
          'console',
          (m) => m.text().startsWith('blocked') && !m.text().endsWith('/sibling'),
        )
      : null
    const documentResponse = ['original', 'changed'].includes(mode)
      ? p.waitForResponse((r) => r.url() === `${pub}/widget` && r.status() === 200, {
          timeout: 5000,
        })
      : null
    await p.goto(board)
    await done
    await refusal
    const f = p.frameLocator('iframe').first()
    if (!rejected) await f.getByText('synthetic').waitFor({ timeout: 2000 })
    if (mode === 'navigate') {
      await p
        .frames()
        .find((f) => f.url().endsWith('/widget'))
        .goto(`${pub}/replacement`)
      await f.getByText('synthetic').waitFor({ timeout: 2000 })
      grant = false
      await f.locator('body').evaluate(() => port.postMessage('again'))
      await f.getByText('denied').waitFor({ timeout: 2000 })
    }
    if (documentResponse) {
      const digest = pin(await (await documentResponse).body())
      if (mode === 'original') originalPin = digest
      else assert.notEqual(digest, originalPin)
      console.log('Observed HTML', digest)
    }
    const replies = logs.filter((line) => !line.includes('/sink'))
    assert.deepEqual(
      replies,
      rejected ? [] : mode === 'navigate' ? ['accepted', 'accepted', 'denied'] : ['accepted'],
    )
    assert.equal(
      logs.filter((line) => line.endsWith('/sink?reading-synthetic')).length,
      replies.filter((r) => r === 'accepted').length,
    )
    console.log(mode, logs)
    await p.close()
  }
}
