// Run in an isolated process so each cold start sees only synthetic credentials and services.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import { parse } from 'yaml'

const [, , dist, directory] = process.argv
const path = join(directory, 'private.yaml')
const auth = {
  issuer: 'https://id.test',
  client_id: 'spa',
  audience: 'api',
  allow: { subjects: ['team'] },
}
const board = parse(await readFile('boards/incidents.yaml', 'utf8'))
const history = parse(await readFile('boards/publisher-page.yaml', 'utf8')).boards.requests
  .panels[0]
board.boards.requests.panels.push(history)
board.auth = auth
board.sources = { ci: { type: 'github-actions', repo: 'team/private', token_env: 'CI_TOKEN' } }
board.boards.requests.panels.push({
  id: 'ci',
  type: 'pipeline-status',
  source: 'ci',
  pipeline: '123',
})
const yaml = () =>
  `# yaml-language-server: $schema=https://assets.test/board-config.prerelease.schema.json\n${JSON.stringify(board)}`
function validate(cli, enabled, ...options) {
  return JSON.parse(
    execFileSync(process.execPath, [cli, 'validate', ...options, '--board-config', path], {
      encoding: 'utf8',
      stdio: 'pipe',
      env: { ENABLE_PRERELEASE_FEATURES: enabled },
    }),
  )
}
function inspect(cli, enabled = 'true') {
  return validate(cli, enabled, '--viewer-policy').viewerPolicy
}
const cli = join(dist, 'cli.js')
await writeFile(path, yaml())
const review = inspect(cli)
assert.deepEqual(review.policy, {
  issuer: auth.issuer,
  audience: auth.audience,
  authorization: { mode: 'subjects', subjects: ['team'] },
})
assert.equal(
  review.approval,
  'v1:sha256:1976fd9b76a09b32bf1a72be04a6a66534162c855340d7d5a4c393f404c06bc0',
)
for (const command of [cli, 'packages/core/dist/cli.js']) {
  assert.deepEqual(inspect(command), review)
  assert.throws(() => inspect(command, 'false'), /ENABLE_PRERELEASE_FEATURES=true/)
}
const builtin = structuredClone(board)
builtin.boards.requests.panels = [builtin.boards.requests.panels.at(-1)]
await writeFile(
  path,
  '# yaml-language-server: $schema=https://assets.test/board-config.schema.json\n' +
    JSON.stringify(builtin),
)
for (const command of ['packages/core/dist/cli.js', cli]) {
  for (const mode of ['false', 'true']) {
    const result = validate(command, mode)
    assert.deepEqual(result.viewerPolicy, { approval: review.approval })
    assert.doesNotMatch(JSON.stringify(result), /team|id\.test|subjects/)
  }
}
Object.assign(process.env, {
  ASSET_PATH: 'https://assets.test',
  BOARD_CONFIG_URL: 'https://config.test',
  ENABLE_PRERELEASE_FEATURES: 'true',
  APPROVED_VIEWER_POLICY: review.approval,
  CI_TOKEN: 'synthetic-source',
  WIDGET_GRANTS: JSON.stringify([
    ...JSON.parse(await readFile('examples/widgets/incidents-grants.json', 'utf8')),
    ...JSON.parse(await readFile('examples/widgets/pages/grants.json', 'utf8')),
  ]),
  WIDGET_BEARERS: JSON.stringify({ feed: 'synthetic-widget' }),
})
const [{ integrity, endpoint, resource }] = JSON.parse(process.env.WIDGET_GRANTS)
const calls = []
let keys = await generateKeyPair('ES256')
globalThis.fetch = async (url, opts) => {
  if (String(url) === process.env.BOARD_CONFIG_URL) return new Response(yaml())
  if (String(url) === 'https://assets.test/index.html')
    return new Response('<html><head></head></html>')
  if (String(url) === 'https://id.test/keys')
    return Response.json({ keys: [await exportJWK(keys.publicKey)] })
  if (String(url) === 'https://id.test/.well-known/openid-configuration')
    return Response.json({ issuer: auth.issuer, jwks_uri: 'https://id.test/keys' })
  calls.push(new Headers(opts.headers).get('authorization'))
  if (String(url) === endpoint) return Response.json({ title: 'Internal incident' })
  return Response.json({
    workflow_runs: [
      {
        status: 'completed',
        conclusion: 'success',
        name: 'Private Build',
        html_url: 'https://github.com/team/private/actions/runs/1',
      },
    ],
  })
}
let boot = 0
async function checkViewer(subject, status) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'ES256' })
    .setIssuer(auth.issuer)
    .setSubject(subject)
    .setAudience(auth.audience)
    .setExpirationTime('5m')
    .sign(keys.privateKey)
  const { handler } = await import(`${pathToFileURL(join(dist, 'lambda.mjs'))}?boot=${++boot}`)
  for (const [method, path, body, reading, credential] of [
    [
      'POST',
      '/api/widget/requests/history',
      JSON.stringify({
        integrity: history.request_widget.integrity,
        endpoint,
        resource,
        body: '{}',
      }),
      'Internal incident',
      'synthetic-widget',
    ],
    ['GET', '/api/panel/requests/ci', undefined, 'Private Build', process.env.CI_TOKEN],
    [
      'POST',
      '/api/widget/requests/checkout',
      JSON.stringify({ integrity, endpoint, resource, body: '{}' }),
      'Internal incident',
      'synthetic-widget',
    ],
  ]) {
    calls.length = 0
    const response = await handler(
      {
        version: '2.0',
        rawPath: path,
        rawQueryString: '',
        headers: {
          host: 'localhost',
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
        body,
        requestContext: { http: { method, path, sourceIp: '127.0.0.1' } },
      },
      {},
    )
    assert.equal(response.statusCode, status, path)
    assert.deepEqual(calls, status === 200 ? [`Bearer ${credential}`] : [])
    if (status === 200) assert.ok(response.body.includes(reading))
    else assert.doesNotMatch(response.body, /synthetic|id.test|team|outsider|sha256/)
  }
}
await checkViewer('team', 200)
await checkViewer('outsider', 403)
board.boards.requests.panels.at(-1).pipeline = '456'
await checkViewer('team', 200)
process.env.CI_TOKEN = 'rotated'
await checkViewer('team', 200)
keys = await generateKeyPair('ES256')
await checkViewer('team', 200)
auth.allow.subjects.push('outsider')
await checkViewer('outsider', 503)
await writeFile(path, yaml())
process.env.APPROVED_VIEWER_POLICY = inspect(cli).approval
await checkViewer('outsider', 200)
delete board.auth
await checkViewer('outsider', 503)
