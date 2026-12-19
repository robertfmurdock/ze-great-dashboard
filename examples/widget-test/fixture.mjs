import { execFileSync } from 'node:child_process'
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'

const digest = (body) => createHash('sha256').update(body)
const pin = (body) => `sha256-${digest(body).digest('base64')}`

export async function fixture(scope) {
  const directory = await scope.using(
    'certificates',
    () => mkdtempDisposable(join(tmpdir(), 'queue-')),
    (dir) => dir.remove(),
  )
  const caFile = join(directory.path, 'ca.pem')
  const config = join(directory.path, 'openssl.cnf')
  await writeFile(
    config,
    `[req]
prompt=no
distinguished_name=dn
x509_extensions=ext
[dn]
CN=127.0.0.1
[ext]
subjectAltName=IP:127.0.0.1
basicConstraints=critical,CA:TRUE
`,
  )
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const key = privateKey.export({ type: 'pkcs8', format: 'pem' })
  await writeFile(join(directory.path, 'key.pem'), key, { mode: 0o600 })
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-days',
      '1',
      '-config',
      config,
      '-key',
      join(directory.path, 'key.pem'),
      '-out',
      caFile,
    ],
    { stdio: 'pipe' },
  )
  const bearer = randomUUID()
  const api = { count: 3, revoked: false, calls: [] }
  const server = createServer({ key, cert: await readFile(caFile) }, async (req, res) => {
    res.setHeader('content-type', 'application/json')
    if (req.url === '/.well-known/openid-configuration')
      return res.end(JSON.stringify({ issuer, jwks_uri: `${issuer}/keys` }))
    if (req.url === '/keys')
      return res.end(JSON.stringify({ keys: [publicKey.export({ format: 'jwk' })] }))
    const authorized = req.headers.authorization === `Bearer ${bearer}`
    api.calls.push({ path: req.url, authorized, body: await text(req) })
    if (!authorized || api.revoked) return res.writeHead(401).end()
    res.end(JSON.stringify({ count: api.count }))
  })
  scope.defer('api', () => {
    server.closeAllConnections()
    return new Promise((resolve) => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const issuer = `https://127.0.0.1:${server.address().port}`
  const files = new Map()
  function publish(name, body) {
    const url = `https://widgets.example.org/${name}`
    files.set(url, body)
    return { url, integrity: pin(body) }
  }
  const script = async (name) =>
    publish(name, await readFile(new URL(name, import.meta.url), 'utf8'))
  const manifest = JSON.stringify({
    widget: {
      ...(await script('widget.mjs')),
      imports: [await script('format.mjs')],
      security_policy: publish('policy.txt', 'Displays queue size and team logo.'),
    },
    disclosure: 'full-json',
    images: { origins: ['https://images.example.org'], reason: 'Team logo' },
  })
  const binding = { integrity: pin(manifest), endpoint: `${issuer}/queue`, resource: 'queue' }
  const panel = { id: 'open', type: 'widget-request', request_widget: { ...binding, manifest } }
  const settings = {
    caFile,
    prerelease: true,
    viewerApproval: 'public',
    board: { boards: { team: { panels: [panel] } } },
    grants: [{ ...binding, credential: 'queue', images_integrity: binding.integrity }],
    bearers: { queue: bearer },
  }
  function requireViewer() {
    const policy = {
      issuer,
      audience: 'queue',
      authorization: { mode: 'subjects', subjects: ['member'] },
    }
    settings.board.auth = { ...policy, client_id: 'fixture' }
    settings.viewerApproval = `v1:sha256:${digest(JSON.stringify(policy)).digest('hex')}`
    return (url, sub) => {
      const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
      const jwt =
        encode({ alg: 'RS256' }) +
        '.' +
        encode({ iss: issuer, aud: policy.audience, sub, exp: Math.floor(Date.now() / 1000) + 60 })
      const token = `${jwt}.${sign('sha256', Buffer.from(jwt), privateKey).toString('base64url')}`
      return fetch(`${url}/api/widget/team/open`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ ...binding, body: '{"queue": "open"}' }),
      })
    }
  }
  return { settings, api, files, requireViewer }
}
