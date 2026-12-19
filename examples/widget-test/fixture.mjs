import { execFileSync } from 'node:child_process'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'

const digest = (body) => createHash('sha256').update(body)
const pin = (body) => `sha256-${digest(body).digest('base64')}`

export async function localApi(resources, handler) {
  const directory = resources.use(await mkdtempDisposable(join(tmpdir(), 'widget-')))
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
  const server = createServer({ key, cert: await readFile(caFile) }, handler)
  resources.use(server)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return { origin: `https://127.0.0.1:${server.address().port}`, caFile, privateKey, publicKey }
}

export async function prepareWidget({
  widget,
  imports = [],
  size = [6, 4],
  images,
  endpoint,
  caFile,
  bearer,
}) {
  const [w, h] = size
  const files = new Map()
  function publish(name, body) {
    const url = new URL(name, 'https://widgets.example.org/').href
    files.set(url, body)
    return { url, integrity: pin(body) }
  }
  const script = async (name) => publish(name, await readFile(join(dirname(widget), name)))
  const manifest = JSON.stringify({
    widget: {
      ...(await script(basename(widget))),
      imports: await Promise.all(imports.map(script)),
      security_policy: publish('policy.txt', 'Local test module with access to fixture replies.'),
    },
    disclosure: 'full-json',
    images,
  })
  const binding = { integrity: pin(manifest), endpoint, resource: 'queue' }
  const panel = {
    id: 'open',
    position: { x: 0, y: 0, w, h },
    type: 'widget-request',
    request_widget: { ...binding, manifest },
  }
  const settings = {
    caFile,
    prerelease: true,
    viewerApproval: 'public',
    board: { boards: { team: { panels: [panel] } } },
    grants: [
      { ...binding, credential: 'queue', images_integrity: images ? binding.integrity : undefined },
    ],
    bearers: { queue: bearer },
  }
  return { files, settings, binding }
}

export async function publishFiles(page, files) {
  await page.route('https://widgets.example.org/**', (route) => {
    const body = files.get(route.request().url())
    if (body === undefined) return route.abort()
    return route.fulfill({
      body,
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
    })
  })
}
