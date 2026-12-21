// Isolated cold starts with no AWS credentials or network.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'
import { parseDocument } from 'yaml'

const [, , cli, root] = process.argv
const directory = await mkdtemp(join(root, 'compose-'))
const release = join(directory, 'release')
const params = join(directory, 'params.json')
const operator = 'examples/aws/operator.json'
const grants = 'examples/widgets/incidents-grants.json'
const json = async (path) => JSON.parse(await readFile(path, 'utf8'))
const run = (args, env = {}) => execFileSync(process.execPath, args, { env, stdio: 'pipe' })
await writeFile(
  params,
  JSON.stringify([
    { ParameterKey: 'LambdaArtifactBucket', ParameterValue: 'test-artifacts' },
    { ParameterKey: 'ApprovedViewerPolicy', ParameterValue: 'public' },
  ]),
)
run(
  [
    cli,
    'package',
    '--board-config',
    'boards/incidents.yaml',
    '--parameters',
    params,
    '--output',
    release,
  ],
  { ENABLE_PRERELEASE_FEATURES: 'true' },
)
const compose = (config, output) =>
  run(['examples/aws/compose.mjs', release, config, grants, output])
const output = join(directory, 'review')
compose(operator, output)
const config = await json(operator)
for (const [name, error] of [
  ['ASSET_PATH', /conflicting setting ASSET_PATH/],
  ['NODE_OPTIONS', /Unsupported setting NODE_OPTIONS/],
]) {
  const path = join(directory, name)
  await writeFile(
    path,
    JSON.stringify({ ...config, settings: { ...config.settings, [name]: '1' } }),
  )
  assert.throws(() => compose(path, `${path}-review`), error)
}

const template = async (dir) => parseDocument(await readFile(join(dir, 'template.yml'), 'utf8'))
const original = await template(release)
const final = await template(output)
assert.deepEqual(final.errors, [])
const path = ['Resources', 'ServerFunction', 'Properties', 'Environment', 'Variables']
const env = final.getIn(path).toJSON()
assert.equal(
  env.WIDGET_BEARERS,
  `{{resolve:secretsmanager:${config.bearerSecretArn}:SecretString}}`,
)
assert.deepEqual(JSON.parse(env.WIDGET_GRANTS), await json(grants))
assert.equal(env.TEMPLATE_WAIT_MS, '500')
for (const key of ['WIDGET_BEARERS', 'WIDGET_GRANTS', 'TEMPLATE_WAIT_MS'])
  final.deleteIn([...path, key])
assert.equal(final.toString(), original.toString())
assert.deepEqual((await json(join(output, 'execution-policy.json'))).Statement, [
  { Effect: 'Allow', Action: 'secretsmanager:GetSecretValue', Resource: config.bearerSecretArn },
])

const sentinel = 'dash40-private-sentinel'
const clean = (value) => assert.ok(!String(value).includes(sentinel), 'Bearer disclosed')
for (const dir of [release, output]) {
  for (const file of await readdir(dir)) clean(await readFile(join(dir, file)))
}
const archive = unzipSync(await readFile(join(release, 'lambda.zip')))
for (const [file, bytes] of Object.entries(archive)) {
  clean(Buffer.from(bytes))
  await writeFile(join(directory, file), bytes)
}
const parameters = Object.fromEntries(
  (await json(join(release, 'parameters.json'))).map((p) => [p.ParameterKey, p.ParameterValue]),
)
const [{ integrity, endpoint, resource }] = await json(grants)
const calls = []
globalThis.fetch = async (url, options) => {
  if (String(url) === `${parameters.AssetPath}/index.html`)
    return new Response('<html><head></head></html>')
  assert.equal(String(url), endpoint)
  calls.push(new Headers(options.headers).get('authorization'))
  return Response.json({ message: 'incident' })
}
const entry = pathToFileURL(resolve(directory, 'index.mjs'))
process.chdir(directory)
Object.assign(process.env, {
  ASSET_PATH: parameters.AssetPath,
  BOARD_CONFIG_URL: parameters.BoardConfigPath,
  APPROVED_VIEWER_POLICY: parameters.ApprovedViewerPolicy,
  ENABLE_PRERELEASE_FEATURES: parameters.EnablePrereleaseFeatures,
  TEMPLATE_WAIT_MS: env.TEMPLATE_WAIT_MS,
  WIDGET_GRANTS: env.WIDGET_GRANTS,
  WIDGET_BEARERS: JSON.stringify({ feed: sentinel }),
})
async function request(handler, path, body) {
  const method = body ? 'POST' : 'GET'
  const response = await handler(
    {
      version: '2.0',
      rawPath: path,
      rawQueryString: '',
      headers: { host: 'localhost', 'content-type': 'application/json' },
      body: JSON.stringify(body),
      requestContext: { http: { method, path, sourceIp: '127.0.0.1' } },
    },
    {},
  )
  clean(JSON.stringify(response))
  return response
}
const { handler } = await import(entry)
for (const path of ['/', '/api/boards/requests'])
  assert.equal((await request(handler, path)).statusCode, 200)
const route = '/api/widget/requests/checkout'
const payload = { integrity, endpoint, resource, body: '{}' }
const success = await request(handler, route, payload)
assert.equal(success.statusCode, 200)
assert.match(success.body, /incident/)
assert.deepEqual(calls, [`Bearer ${sentinel}`])
process.env.WIDGET_GRANTS = JSON.stringify([
  { ...JSON.parse(env.WIDGET_GRANTS)[0], resource: 'other' },
])
const denied = await import(`${entry}?denied`)
assert.equal((await request(denied.handler, route, payload)).statusCode, 403)
process.env.WIDGET_GRANTS = env.WIDGET_GRANTS
process.env.ENABLE_PRERELEASE_FEATURES = 'false'
const stable = await import(`${entry}?stable`)
assert.equal((await request(stable.handler, route, payload)).statusCode, 503)
assert.equal(calls.length, 1)
