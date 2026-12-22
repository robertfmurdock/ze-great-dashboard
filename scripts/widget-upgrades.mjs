import { createHash } from 'node:crypto'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { buildHistory, buildIncidents } from '../examples/widgets/build-incidents.mjs'

const pin = (content) => `sha256-${createHash('sha256').update(content).digest('base64')}`

function fixtureRelease(origin, id) {
  const files = new Map()
  function publish(filename, body) {
    files.set(filename, body)
    return { url: `${origin}/${filename}`, integrity: pin(body) }
  }
  if (id === 'names') {
    const entry = publish(
      'names.js',
      `
      import simple from 'runtime'
      import scoped from '@emotion/css'
      import relative from './local.js'
      import subpath from 'react/jsx-runtime'
      export async function render({container}) {
        const client = await import('@team/ui/client')
        const button = document.createElement('button')
        button.textContent = [simple, scoped, relative, subpath, client.default].join(' ')
        button.onclick = async () => {
          try {
            await import('@team/ui/sibling')
            button.textContent = 'resolved'
          } catch {
            button.textContent = 'unresolved'
          }
        }
        container.replaceChildren(button)
      }`,
    )
    publish('sibling.js', 'export default "sibling"')
    const imports = [
      { ...publish('simple.js', 'export default "simple"'), name: 'runtime' },
      { ...publish('style.js', 'export default "style"'), name: '@emotion/css' },
      publish('local.js', 'export default "local"'),
      { ...publish('jsx.js', 'export default "jsx"'), name: 'react/jsx-runtime' },
      { ...publish('client.js', 'export default "client"'), name: '@team/ui/client' },
    ]
    return release(entry, imports)
  }
  const unlisted = id === 'unlisted'
  const first = publish('variant.js?k=b&k=a%2Fb', 'export default "static"')
  const second = publish('variant.js?k=a%2Fb&k=b', 'export default "deferred"')
  publish('variant.js?k=other', 'console.debug("tampered");export default "other"')
  const entry = publish(
    `entry.js?build=${unlisted ? 2 : 1}`,
    `
    import first from './variant.js?${unlisted ? 'k=other' : 'k=b&k=a%2Fb'}'
    export function render({container}) {
      const button = document.createElement('button')
      button.textContent = first
      button.onclick = async () => {
        const second = await import('./variant.js?k=a%2Fb&k=b')
        button.textContent = second.default
      }
      container.replaceChildren(button)
    }`,
  )
  return release(entry, [first, second])

  function release(entry, imports) {
    const manifest = JSON.stringify({
      disclosure: 'full-json',
      widget: {
        ...entry,
        imports,
        security_policy: publish('policy-query.txt', 'Displays public labels.'),
      },
    })
    return { files, manifest, integrity: pin(manifest) }
  }
}

export function upgrades(directory) {
  // The page boards also mount the names module. Keep those assets in the same
  // publisher group so a concurrent module fault cannot affect their imports.
  for (const group of ['modules', 'pages', 'display'])
    writeFileSync(join(directory, `${group}-mode`), '')
  const files = new Map()
  function releases(origin, grant, grants, publisher) {
    const endpoint = `${origin}/modules/graphql`
    const boards = {}
    for (const [id, label, version] of [
      ['names', 'Names'],
      ['variants', 'Variants'],
      ['unlisted', 'Unlisted'],
      ['history', 'History'],
      ['latest', 'Latest'],
      ['trace', 'History'],
      ['repinned', 'History'],
      ['preload', 'History'],
      ['unknown', 'Unknown'],
      ['first', 'First', 'v1'],
      ['second', 'Second', 'v1'],
      ['third', 'Second', 'v2'],
    ]) {
      const imports = ['names', 'variants', 'unlisted'].includes(id)
      const release = imports
        ? fixtureRelease(origin, id)
        : version
          ? buildIncidents(origin, label, version)
          : buildHistory(origin, label)
      if (['trace', 'unknown', 'preload', 'repinned'].includes(id)) {
        const pkg = JSON.parse(release.manifest)
        const chart = pkg.widget.imports.find((file) => file.url.endsWith('/chart.js'))
        if (id === 'trace') {
          const traced = `${release.files.get('chart.js')}\nconsole.debug("chart evaluated")`
          files.set('/chart.js', {
            name: 'chart',
            body: release.files.get('chart.js'),
            traced,
            etag: '"chart.js"',
          })
          chart.integrity = pin(traced)
        } else if (id === 'preload') {
          const entry = release.files.get(new URL(pkg.widget.url).pathname.slice(1))
          const eager = `import './chart.js';\n${entry}`
          release.files.set('entry-eager.mjs', eager)
          pkg.widget.url = `${origin}/entry-eager.mjs`
          pkg.widget.integrity = pin(eager)
        } else if (id === 'repinned') chart.integrity = pin('replacement')
        else pkg.widget.imports = pkg.widget.imports.filter((file) => file !== chart)
        release.manifest = JSON.stringify(pkg)
        release.integrity = pin(release.manifest)
      }
      const { manifest, integrity } = release
      for (const [filename, body] of release.files) {
        const path = `/${filename}`
        if (!files.has(path))
          files.set(path, {
            group: imports ? 'pages' : 'modules',
            name: filename.split(/[-.]/)[0],
            body,
            etag: `"${filename}"`,
          })
      }
      grants.push({ ...grant, endpoint, integrity })
      boards[id] = {
        panels: [
          {
            id: 'feed',
            type: 'widget-request',
            request_widget: { endpoint, integrity, manifest, resource: grant.resource },
          },
        ],
      }
    }
    const pageFile = (filename, name, source = 'examples/widgets/pages') => {
      const body = readFileSync(new URL(`../${source}/${filename}`, import.meta.url), 'utf8')
      files.set(`/pages/${filename}`, {
        body,
        name,
        group: filename.startsWith('weather.') ? 'display' : 'pages',
      })
      return { url: `${publisher}/pages/${filename}`, integrity: pin(body) }
    }
    const security_policy = pageFile('policy.txt', 'policy')
    pageFile('chart.js', 'pageChart')
    function requestPage(id, html, layout = {}) {
      const endpoint = `${origin}/pages/graphql`
      const widget = {
        mode: 'page',
        ...html,
        security_policy,
      }
      const manifest = JSON.stringify({ widget, disclosure: 'full-json' })
      const integrity = pin(manifest)
      grants.push({ ...grant, endpoint, integrity, page_origin: publisher })
      boards[id] = {
        panels: [
          {
            id: 'page',
            ...layout,
            type: 'widget-request',
            request_widget: { manifest, integrity, endpoint, resource: grant.resource },
          },
          ...boards.names.panels,
        ],
      }
    }
    for (const version of ['v1', 'v2']) requestPage(version, pageFile(`${version}.html`, 'html'))
    requestPage('roster', pageFile('roster.html', 'html', 'e2e'), {
      label: 'On call',
      position: { x: 0, y: 10, w: 5, h: 2 },
      density: 'compact',
    })
    {
      const weather = pageFile('weather.html', 'html')
      const pinned = { ...weather, url: `${weather.url}?pinned` }
      files.set('/pages/weather.html?pinned', files.get('/pages/weather.html'))
      const policy_url = pageFile('weather.txt', 'policy').url
      for (const [id, page] of [
        ['lobby', { url: weather.url }],
        ['checked', pinned],
      ]) {
        grants.push({ display_only: true, ...page, policy_url })
        boards[id] = {
          panels: [
            {
              id: 'weather',
              type: 'publisher-page',
              page: { url: page.url },
              position: { x: 6, y: 0, w: 6, h: 6 },
            },
          ],
        }
      }
    }
    const binding = boards.second.panels[0].request_widget
    {
      const size = 1048577
      const release = JSON.parse(binding.manifest)
      const summary = release.widget.imports.find((file) => file.name === 'summary')
      const original = files.get(new URL(summary.url).pathname).body
      const source = original + ' '.repeat(size - Buffer.byteLength(original))
      const path = `/summary-${size}.mjs`
      files.set(path, { name: 'summary', body: gzipSync(source), encoding: 'gzip' })
      summary.url = new URL(path, origin).href
      summary.integrity = pin(source)
      const manifest = JSON.stringify(release)
      const integrity = pin(manifest)
      grants.push({ ...grant, endpoint, integrity })
      boards.oversize = {
        panels: [
          { ...boards.second.panels[0], request_widget: { ...binding, manifest, integrity } },
        ],
      }
    }
    const invalid = JSON.parse(binding.manifest)
    const runtime = invalid.widget.imports.find((file) => file.name === 'runtime')
    runtime.integrity = invalid.widget.integrity
    const manifest = JSON.stringify(invalid)
    const integrity = pin(manifest)
    boards.mismatch = {
      panels: [
        { id: 'feed', type: 'widget-request', request_widget: { ...binding, manifest, integrity } },
      ],
    }
    return boards
  }
  function serve(req, res, alternate) {
    if (req.url === '/alternate.js') {
      appendFileSync(join(directory, 'modules-transfers'), '{"name":"alternate","status":200}\n')
      res
        .writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/javascript' })
        .end(
          'console.debug("tampered");export const version="changed";export function render(){};export function chart(){return "changed"}',
        )
      return true
    }
    const file = files.get(req.url)
    if (!file) return false
    const { group = 'modules' } = file
    const log = join(directory, `${group}-transfers`)
    const fault = readFileSync(join(directory, `${group}-mode`), 'utf8')
    if (
      fault === 'pageRedirect' &&
      req.url === '/pages/v1.html' &&
      req.headers['sec-fetch-mode'] === 'navigate'
    ) {
      res.writeHead(302, { location: `${alternate}/pages/v2.html` }).end()
      return true
    }
    const { name, etag } = file
    const tamper =
      (fault === 'weatherHtml' && req.url === '/pages/weather.html?pinned') ||
      (fault === 'replace-jsx' && name === 'jsx') ||
      (fault === 'substitute' && name === 'variant') ||
      (fault === 'tamper' && name === 'runtime') ||
      (fault === 'corrupt-chart' && name === 'chart')
    const unchanged = etag && !tamper && req.headers['if-none-match'] === etag
    const redirect =
      (fault === 'redirect' && name === 'runtime') ||
      (['redirect-chart', 'foreign'].includes(fault) && name === 'chart')
    const status = redirect ? 302 : fault === name ? 404 : unchanged ? 304 : 200
    const content =
      fault === 'trace' && file.traced
        ? file.traced
        : tamper
          ? `${file.body}\n;console.debug("tampered")`
          : file.body
    const body = status === 200 ? content : ''
    const before = res.socket.bytesWritten
    const socket = res.socket
    res.writeHead(status, {
      ...(redirect && {
        location: fault === 'foreign' ? `${alternate}/alternate.js` : '/alternate.js',
      }),
      ...(fault === 'noPageCors' && name === 'html' ? {} : { 'access-control-allow-origin': '*' }),
      'cache-control': 'no-cache',
      'content-type':
        name === 'html' ? 'text/html' : name === 'policy' ? 'text/plain' : 'text/javascript',
      'referrer-policy': 'no-referrer',
      ...(etag && { etag }),
      ...(file.encoding && { 'content-encoding': file.encoding }),
      'content-length': Buffer.byteLength(status === 304 ? file.body : body),
    })
    res.end(body)
    appendFileSync(
      log,
      `${JSON.stringify({
        name,
        status,
        target: req.url,
        substituted: status === 200 && body !== file.body,
        privateHeaders: ['cookie', 'authorization', 'referer'].filter((key) => key in req.headers),
        bytes: Buffer.byteLength(body),
        total: socket.bytesWritten - before,
      })}\n`,
    )
    return true
  }
  return { serve, releases }
}
