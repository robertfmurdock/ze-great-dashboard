import { execFileSync } from 'node:child_process'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { appendFileSync, readFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:https'
import { join } from 'node:path'
import { json } from 'node:stream/consumers'
import { parse } from 'yaml'
import { productionDeployments } from './production-walkthrough.mjs'
import { upgrades } from './widget-upgrades.mjs'

const pipelineToken = 'fixture-pipeline-token'
const readingModule = `export function render({container,data,onData}){
  const show = reading => container.textContent = reading?.signal?.name ?? 'No reading'
  show(data)
  onData(show)
}`
const statement = 'Displays the private pipeline name.'
function artifact(origin, path, body) {
  return {
    url: origin + path,
    integrity: `sha256-${createHash('sha256').update(body).digest('base64')}`,
  }
}
const token = 'fixture-incident-bearer'
const ordersToken = 'fixture-orders-bearer'
const query =
  'query Incidents($service: String!, $severity: String!) { incidents(service: $service, severity: $severity) { title } }'

// Ignoring all TLS errors prevents Chromium from caching the fixture's code.
// Pin the temporary certificate key in both Docker and native Chromium.
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
export const fixtureSpki = createHash('sha256')
  .update(publicKey.export({ type: 'spki', format: 'der' }))
  .digest('base64')

export async function incidentFixture(directory, assets) {
  const withdrawal = join(directory, 'withdrawal')
  await writeFile(withdrawal, '')
  const key = join(directory, 'key.pem')
  const cert = join(directory, 'cert.pem')
  const config = join(directory, 'tls.cnf')
  await writeFile(
    config,
    `[req]
prompt=no
distinguished_name=dn
x509_extensions=ext
[dn]
CN=host.docker.internal
[ext]
subjectAltName=DNS:host.docker.internal
basicConstraints=critical,CA:TRUE
`,
  )
  await writeFile(key, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 })
  execFileSync(
    'openssl',
    ['req', '-x509', '-days', '1', '-config', config, '-key', key, '-out', cert],
    { stdio: 'pipe' },
  )
  const manifest = await readFile(
    new URL('../examples/widgets/incidents.json', import.meta.url),
    'utf8',
  )
  const board = parse(await readFile(new URL('../boards/incidents.yaml', import.meta.url), 'utf8'))
  const example = board.boards.requests.panels[0]
  const [grant] = JSON.parse(
    await readFile(new URL('../examples/widgets/incidents-grants.json', import.meta.url), 'utf8'),
  )
  if (
    example.request_widget.manifest !== manifest ||
    example.request_widget.endpoint !== grant.endpoint
  )
    throw new Error('Review the incident example bindings')
  const packages = upgrades(directory)
  const tls = { key: await readFile(key), cert: await readFile(cert) }
  const avatarLog = join(directory, 'avatars')
  const record = (req) =>
    appendFileSync(
      avatarLog,
      `${JSON.stringify({
        path: req.url,
        privateHeaders: ['authorization', 'cookie', 'referer', 'private-token'].filter(
          (key) => req.headers[key],
        ),
      })}\n`,
    )
  const alternate = createServer(tls, (req, res) => {
    if (req.url.startsWith('/incidents/')) {
      if (redirect && req.url === '/incidents/2/index.html')
        return res.writeHead(302, { location: '/incidents/2/index.html?mirror' }).end()
      const file = files.get(provider + req.url)
      return res
        .writeHead(file ? 200 : 404, {
          'access-control-allow-origin': '*',
          'cache-control': 'no-store',
          'content-type': req.url.endsWith('.html') ? 'text/html' : 'text/plain',
        })
        .end(file)
    }
    if (!req.url.startsWith('/avatar')) return packages.serve(req, res, origin)
    record(req)
    if (req.url === '/avatar/redirect')
      return res.writeHead(302, { location: `${origin}/avatar/target` }).end()
    res
      .writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' })
      .end(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#62548d"/><circle cx="32" cy="22" r="13" fill="white"/><circle cx="32" cy="62" r="24" fill="white"/></svg>',
      )
  })
  const files = new Map()
  let redirect = false
  const server = createServer(tls, async (req, res) => {
    if (req.url.startsWith('/avatar')) {
      record(req)
      res.writeHead(404).end()
      return
    }
    if (req.url.startsWith('/incidents/')) {
      if (redirect && req.url === '/incidents/2/entry.mjs')
        return res.writeHead(302, { location: '/incidents/2/entry.mjs?mirror' }).end()
      const file = files.get(origin + req.url.split('?')[0])
      const name = req.url.split('/').at(-1)
      const validator = req.headers['if-none-match']
      const code = name.endsWith('.mjs')
      const etag = code && file ? `"${createHash('sha256').update(file).digest('hex')}"` : undefined
      const missing = !file || readFileSync(withdrawal, 'utf8') === req.url
      const status = missing ? 404 : etag && validator === etag ? 304 : 200
      appendFileSync(
        join(directory, 'release-log'),
        `${JSON.stringify({ name, validator, status })}\n`,
      )
      res.setHeader('access-control-allow-origin', '*')
      if (missing) return res.writeHead(404).end()
      return res
        .writeHead(status, {
          'content-type': code ? 'text/javascript' : 'text/plain',
          'cache-control': code ? 'no-cache' : 'no-store',
          ...(etag && { etag, 'referrer-policy': 'no-referrer' }),
        })
        .end(status === 200 ? file : undefined)
    }
    if (packages.serve(req, res, `https://host.docker.internal:${alternate.address().port}`)) return
    if (req.url === '/reading.mjs' || req.url === '/reading.txt') {
      const module = req.url.endsWith('.mjs')
      res
        .writeHead(200, {
          'access-control-allow-origin': '*',
          'content-type': module ? 'text/javascript' : 'text/plain',
        })
        .end(module ? readingModule : statement)
      return
    }
    if (
      req.url?.startsWith('/api/v4/projects/team%2Fprivate/pipelines?') &&
      req.headers['private-token'] === pipelineToken
    ) {
      res.writeHead(200, { 'content-type': 'application/json' }).end(
        JSON.stringify([
          {
            id: 7,
            name: 'Private release',
            status: await readFile(join(directory, 'pipeline-status'), 'utf8'),
            web_url: 'https://gitlab.example.org/team/private/-/pipelines/7',
          },
        ]),
      )
      return
    }
    if (req.url === '/redirect-target') {
      res
        .writeHead(200, { 'content-type': 'application/json' })
        .end(JSON.stringify({ data: { incidents: [{ title: 'Redirect followed' }] } }))
      return
    }
    if (req.url === '/graphql') appendFileSync(join(directory, 'display-upstream'), 'POST\n')
    const body = await json(req).catch(() => null)
    if (body?.directory && req.headers.authorization === `Bearer ${token}`) {
      res.writeHead(200, { 'content-type': 'application/json' }).end(
        JSON.stringify({
          name: 'Ada Chen',
          status: '⚠ Build failed',
          avatar: `${provider}/avatar/7`,
        }),
      )
      return
    }
    const { service, severity } = body?.variables ?? {}
    if (
      (req.url === '/modules/graphql' || req.url === '/pages/graphql') &&
      req.method === 'POST' &&
      req.headers.authorization === `Bearer ${token}` &&
      service === 'checkout' &&
      body?.query ===
        'query History($service: String!) { incidentDays(service: $service) { date count } }'
    ) {
      const page = req.url === '/pages/graphql'
      const reject =
        page && (await readFile(join(directory, 'pages-mode'), 'utf8')) === 'reject-history'
      if (page) appendFileSync(join(directory, 'history-responses'), reject ? '401\n' : '200\n')
      if (reject) return res.writeHead(401).end()
      res.writeHead(200, { 'content-type': 'application/json' }).end(
        JSON.stringify({
          data: {
            incidentDays: [
              { date: '2026-12-16', count: 1 },
              { date: '2026-12-17', count: 3 },
              { date: '2026-12-18', count: 2 },
            ],
          },
        }),
      )
      return
    }
    if (
      (req.url !== '/graphql' && req.url !== '/modules/graphql') ||
      req.method !== 'POST' ||
      req.headers.authorization !== `Bearer ${service === 'checkout' ? token : ordersToken}` ||
      body?.query !== query ||
      !['checkout', 'orders'].includes(service) ||
      Object.keys(body.variables).length !== 2 ||
      Object.keys(body).length !== 2
    ) {
      res.writeHead(403).end()
      return
    }
    if (service === 'orders' && severity === 'warning') {
      res.writeHead(307, { location: '/redirect-target' }).end()
      return
    }
    const incidents = [{ title: `${service} stalled` }, { title: `${service} delayed` }]
    const payload =
      severity === 'warning'
        ? { errors: [{ message: 'Incident feed incomplete' }] }
        : { data: { incidents: severity === 'critical' ? incidents.slice(0, 1) : incidents } }
    res
      .writeHead(200, { 'content-type': 'application/json' })
      .end(JSON.stringify({ ...payload, extensions: { trace: 'public fixture detail' } }))
  })
  await new Promise((resolve, reject) => server.listen(0, '::', resolve).once('error', reject))
  await new Promise((resolve, reject) => alternate.listen(0, '::', resolve).once('error', reject))
  const endpoint = `https://host.docker.internal:${server.address().port}/graphql`
  const origin = new URL(endpoint).origin
  const source = {
    type: 'gitlab-ci',
    project: 'team/private',
    token_env: 'FIXTURE_PIPELINE_TOKEN',
    url: origin,
  }
  const widget = {
    ...artifact(origin, '/reading.mjs', readingModule),
    security_policy: artifact(origin, '/reading.txt', statement),
  }
  const pipeline = {
    id: 'release',
    type: 'pipeline-status',
    source: 'ci',
    position: { x: 0, y: 0, w: 6, h: 6 },
  }
  const provider = `https://host.docker.internal:${alternate.address().port}`
  const directoryCode = await readFile(
    new URL('../examples/widgets/directory.mjs', import.meta.url),
    'utf8',
  )
  const reason = 'Display an avatar using the member ID.'
  const directoryManifest = JSON.stringify({
    widget: {
      ...artifact('https://directory.example.org', '/team.mjs', directoryCode),
      security_policy: artifact('https://directory.example.org', '/team.txt', reason),
    },
    images: { origins: [provider], reason },
    disclosure: 'full-json',
  })
  const integrity = artifact('', '', directoryManifest).integrity
  const directoryGrant = { ...grant, endpoint, integrity }
  const team = {
    panels: [
      {
        id: 'feed',
        type: 'widget-request',
        position: { x: 0, y: 0, w: 6, h: 6 },
        request_widget: {
          manifest: directoryManifest,
          integrity,
          endpoint,
          resource: grant.resource,
        },
      },
    ],
  }
  const checkout = { ...example, request_widget: { ...example.request_widget, endpoint } }
  const panels = [
    checkout,
    {
      ...checkout,
      id: 'orders',
      request_widget: { ...checkout.request_widget, resource: 'orders' },
    },
  ]
  const grants = [
    directoryGrant,
    { ...grant, endpoint },
    { ...grant, endpoint, resource: 'orders', credential: 'orders' },
  ]
  let production
  try {
    async function releases(kind, publisher) {
      const destination = join(directory, kind)
      await mkdir(destination)
      return productionDeployments({
        directory: destination,
        publisher: { ca: tls.cert, endpoint, ...publisher },
        kind,
        assets,
        files,
        redirectEntry: (value) => {
          redirect = value
        },
      })
    }
    production = {
      ...(await releases('module', { origin })),
      ...(await releases('page', { origin: provider, trustedPageOrigin: provider })),
    }
  } catch (error) {
    server.close()
    alternate.close()
    throw error
  }
  const releases = packages.releases(origin, grant, grants, provider)
  const history = grants.find((g) => g.integrity === releases.v1.panels[0].request_widget.integrity)
  return {
    source,
    pipeline,
    widget,
    production,
    readingGrants: JSON.stringify([{ type: pipeline.type, source, widget }]),
    boards: { ...releases, team },
    avatarGrants: JSON.stringify([
      { ...directoryGrant, images_integrity: integrity },
      { ...history, credential: 'missing' },
    ]),
    panels,
    grants: JSON.stringify(grants),
    dockerArgs: [
      '--env',
      `FIXTURE_PIPELINE_TOKEN=${pipelineToken}`,
      '--mount',
      `type=bind,source=${cert},target=/app/fixture.pem,readonly`,
      '--env',
      'NODE_EXTRA_CA_CERTS=/app/fixture.pem',
      '--env',
      `WIDGET_BEARERS=${JSON.stringify({ feed: token, orders: ordersToken })}`,
    ],
    close: () =>
      Promise.all(
        [server, alternate].map((listener) => new Promise((resolve) => listener.close(resolve))),
      ),
  }
}
