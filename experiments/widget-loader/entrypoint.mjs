// Run through publisher-origin.mjs --entrypoint to share the loopback TLS setup.
import assert from 'node:assert/strict'
import { pin } from './fixture.mjs'

function application(release) {
  return `<!doctype html><p>${release}</p><script>parent.postMessage('${release}', '*')</script>`
}
const approved = application('approved')
const immutable = 'public, max-age=31536000, immutable'

async function mount({ url, integrity, cache }) {
  try {
    const response = await fetch(url, { integrity, cache, credentials: 'omit', redirect: 'error' })
    if (!response.ok) throw Error('unavailable')
    await response.arrayBuffer()
  } catch {
    document.title = 'blocked'
    return
  }
  const frame = document.createElement('iframe')
  frame.sandbox = 'allow-scripts allow-same-origin'
  addEventListener('message', (event) => {
    if (event.origin === new URL(url).origin && event.source === frame.contentWindow)
      document.title = event.data
  })
  frame.src = url
  document.body.append(frame)
}

export function entrypointExperiment() {
  let current
  function serve(req, res) {
    const { url, board, scenario, requests, repeat } = current
    res.setHeader('Content-Type', 'text/html')
    if (req.url === '/') {
      res.setHeader('Cache-Control', 'no-store')
      const expected = scenario.upgrade && repeat ? application('changed') : approved
      const options = { url, integrity: pin(expected), cache: scenario.cache ?? 'default' }
      return res.end(`<!doctype html><body><script>(${mount})(${JSON.stringify(options)})</script>`)
    }
    if (req.url === '/replacement') {
      requests.push(['redirect-target'])
      res.setHeader('Access-Control-Allow-Origin', board)
      return res.end(approved)
    }
    if (req.url !== new URL(url).pathname) {
      res.writeHead(404)
      return res.end()
    }
    const mode = req.headers['sec-fetch-mode']
    const changed =
      scenario.changed === 'always' ||
      (scenario.changed === 'navigation' && mode === 'navigate') ||
      (scenario.changed === 'repeat' && repeat)
    const html = changed ? application('changed') : approved
    const etag = `"${pin(html)}"`
    const status = scenario.redirect ? 302 : req.headers['if-none-match'] === etag ? 304 : 200
    requests.push([
      mode,
      req.headers.origin ?? '-',
      status,
      status === 200 ? Buffer.byteLength(html) : 0,
    ])
    if (scenario.redirect) res.setHeader('Location', '/replacement')
    if (!scenario.noCors) res.setHeader('Access-Control-Allow-Origin', board)
    if (scenario.vary) res.setHeader('Vary', scenario.vary)
    res.setHeader('Timing-Allow-Origin', board)
    res.writeHead(status, { 'Cache-Control': scenario.control ?? immutable, etag })
    res.end(status === 200 ? html : undefined)
  }

  async function run(browser, publisher, boards) {
    for (const board of boards) {
      for (const scenario of [
        { name: 'immutable' },
        { name: 'vary-origin', vary: 'Origin' },
        { name: 'validate', control: 'no-cache' },
        { name: 'no-store', control: 'no-store' },
        { name: 'changed-before', changed: 'always' },
        { name: 'no-cors', noCors: true },
        { name: 'redirect', redirect: true },
        { name: 'split', changed: 'navigation' },
        { name: 'split-vary', changed: 'navigation', vary: 'Sec-Fetch-Mode' },
        { name: 'warm-drift', changed: 'repeat' },
        { name: 'same-url', changed: 'repeat', upgrade: true },
        { name: 'same-url-recheck', changed: 'repeat', upgrade: true, cache: 'no-cache' },
        { name: 'versioned', changed: 'repeat', upgrade: true, versioned: true },
        { name: 'recheck', changed: 'repeat', cache: 'no-cache' },
      ]) {
        const page = await browser.newPage()
        const results = []
        for (const repeat of [false, true]) {
          const version = scenario.versioned && repeat ? 'v2' : 'v1'
          const url = `${publisher}/${version}/index.html`
          current = { url, board, scenario, requests: [], repeat }
          await page.goto(board)
          await page.waitForFunction(() => document.title, null, { timeout: 4000 })
          const title = await page.title()
          const { requests } = current
          const transfers = await page.evaluate(() =>
            performance
              .getEntriesByType('resource')
              .map((entry) => [entry.initiatorType, entry.transferSize, entry.decodedBodySize]),
          )
          results.push({ title, requests, transfers })
          if (scenario.redirect || scenario.noCors || scenario.changed === 'always') {
            assert.equal(title, 'blocked')
            assert.ok(requests.every(([mode]) => mode === 'cors'))
          }
          if (scenario.versioned) assert.equal(title, repeat ? 'changed' : 'approved')
          if (title === 'blocked') assert.equal(page.frames().length, 1)
          else
            await page
              .frameLocator('iframe')
              .getByText(title, { exact: true })
              .waitFor({ timeout: 2000 })
        }
        console.log(board, scenario.name, JSON.stringify(results))
        await page.close()
      }
    }
  }
  return { serve, run }
}
