import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'
import { parseDocument } from 'yaml'

const modeline = '# yaml-language-server: $schema=https://example.com/board-config.schema.json\n'
const facts = Array.from({ length: 5 }, (_, i) => ({
  id: `fact${i}`,
  label: `Fact ${i}`,
  url: `https://private.example/${i}`,
}))
const board = (panel) =>
  modeline + JSON.stringify({ boards: { team: { panels: [{ id: 'values', ...panel }] } } })

async function testCoreCommands(artifactRoot) {
  const cli = 'packages/core/dist/cli.js'
  const example = 'boards/remote.yaml'
  const runCore = (path, mode, command) =>
    execFileSync(
      process.execPath,
      [cli, command, '--board-config', path, '--output', join(artifactRoot, 'core')],
      {
        env: { ENABLE_PRERELEASE_FEATURES: mode },
        encoding: 'utf8',
        stdio: 'pipe',
      },
    )
  const invalidPath = join(artifactRoot, 'invalid-widget.yaml')
  const source = await readFile(example, 'utf8')
  const legacy = parseDocument(source)
  legacy.deleteIn(['boards', 'releases', 'panels', 0, 'widget', 'security_policy'])
  await writeFile(invalidPath, legacy.toString())
  assert.throws(() => runCore(invalidPath, 'true', 'validate'), /Add security_policy/)
  await writeFile(invalidPath, source.replace(/integrity: .+/, 'integrity: sha256-invalid'))
  assert.throws(
    () => runCore(invalidPath, 'true', 'validate'),
    /boards.releases.panels\[0\].widget.integrity/,
  )
  for (const command of ['validate', 'package']) {
    const builtin = 'boards/example.yaml'
    runCore(builtin, 'false', command)
    runCore(builtin, 'true', command)
    const result = JSON.parse(runCore(example, 'true', command))
    assert.ok(command === 'validate' ? result.valid : result.artifactChecksums['board.yaml'])
    assert.throws(
      () => runCore(example, 'TRUE', command),
      /Set ENABLE_PRERELEASE_FEATURES to true or false/,
    )
    for (const mode of [undefined, 'false']) {
      assert.throws(
        () => runCore(example, mode, command),
        (error) => {
          assert.match(error.stderr, /ENABLE_PRERELEASE_FEATURES=true/)
          assert.match(error.stderr, /boards.releases.panels\[0\].widget/)
          return error.status === 1
        },
      )
    }
  }
}

const deployments = [
  {
    mode: 'lambda',
    parameters: [{ ParameterKey: 'LambdaArtifactBucket', ParameterValue: 'test-artifacts' }],
    flag: (resources) =>
      resources.ServerFunction.Properties.Environment.Variables.ENABLE_PRERELEASE_FEATURES,
    board: async (output) =>
      Buffer.from(unzipSync(await readFile(join(output, 'lambda.zip')))['board.yaml']).toString(),
  },
  {
    mode: 'ecs',
    parameters: [
      { ParameterKey: 'Subnets', ParameterValue: 'subnet-00000000000000000' },
      { ParameterKey: 'SecurityGroups', ParameterValue: 'sg-00000000000000000' },
    ],
    flag: (resources) =>
      resources.TaskDefinition.Properties.ContainerDefinitions[0].Environment.find(
        (item) => item.Name === 'ENABLE_PRERELEASE_FEATURES',
      ).Value,
    board: (output) => readFile(join(output, 'board.yaml'), 'utf8'),
  },
]

function packageCommand(cli, parameters, mode) {
  return (path, output, flag) =>
    execFileSync(
      process.execPath,
      [
        cli,
        'package',
        '--board-config',
        path,
        '--parameters',
        parameters,
        '--mode',
        mode,
        '--image',
        `example.com/server@sha256:${'a'.repeat(64)}`,
        '--output',
        output,
      ],
      { stdio: 'pipe', env: { ENABLE_PRERELEASE_FEATURES: flag } },
    )
}

async function testWidgetDeployment(packageBoard, deployment, artifactRoot) {
  const previewOutput = join(artifactRoot, `${deployment.mode}-preview`)
  const assemble = (flag) => packageBoard('boards/remote.yaml', previewOutput, flag)
  assert.throws(() => assemble('false'), /ENABLE_PRERELEASE_FEATURES=true/)
  assemble('true')
  const values = JSON.parse(await readFile(join(previewOutput, 'parameters.json'), 'utf8'))
  assert.deepEqual(
    values.find((p) => p.ParameterKey === 'EnablePrereleaseFeatures'),
    { ParameterKey: 'EnablePrereleaseFeatures', ParameterValue: 'true' },
  )
  const template = parseDocument(await readFile(join(previewOutput, 'template.yml'), 'utf8'))
  const { Resources, Parameters } = template.toJS()
  const flag = deployment.flag(Resources)
  assert.equal(flag, 'EnablePrereleaseFeatures')
  assert.equal(Parameters[flag].Default, 'true')
  assert.match(await deployment.board(previewOutput), /board-config\.prerelease\.schema\.json/)
}

async function testAssemblyRefusals(packageBoard, mode, artifactRoot, boardPath) {
  for (const scenario of [
    { name: 'five', panel: { type: 'http-value', facts }, expected: /facts[\s\S]*4/ },
    {
      name: 'unsupported',
      panel: { type: 'unknown' },
      expected: /Unsupported configured panel operation/,
    },
    { name: 'missing', panel: { type: 'http-value' }, expected: /url/ },
  ]) {
    await writeFile(boardPath, board(scenario.panel))
    const output = join(artifactRoot, `${mode}-${scenario.name}`)
    assert.throws(
      () => packageBoard(boardPath, output),
      (error) => {
        assert.match(String(error.stderr), scenario.expected)
        assert.ok(String(error.stderr).includes(boardPath))
        return error.status !== 0
      },
    )
    await assert.rejects(stat(output), { code: 'ENOENT' })
  }
}

async function testStartupRefusals({ handler, event, boardPath, logs }) {
  for (const invalid of [
    {
      text: (await readFile('boards/remote.yaml', 'utf8')).replace('releases:', 'team:'),
      kind: 'schema',
      location: /^boards\[0\]\.panels\[0\]\.widget$/,
      constraint: /ENABLE_PRERELEASE_FEATURES=true/,
    },
    { text: 'secret-yaml: [', kind: 'modeline', location: /^line 1$/, constraint: /first-line/ },
    {
      text: `${modeline}secret-yaml: [`,
      kind: 'yaml',
      location: /^line 2, column \d+$/,
      constraint: /YAML syntax/,
    },
    {
      text: board({ type: 'http-value', facts }),
      kind: 'schema',
      location: /^boards\[0\]\.panels\[0\]\.facts$/,
      constraint: /at most 4 entries/,
    },
    {
      text: board({ type: 'secret-type', source: 'SECRET_TOKEN' }),
      kind: 'panel-admission',
      location: /^boards\[0\]\.panels\[0\]$/,
      constraint: /supported panel\/source combination/,
    },
    {
      text:
        modeline +
        JSON.stringify({
          boards: { secret: { panels: [{ id: 'secret', type: 'pipeline-animation-demo' }] } },
        }),
      kind: 'board-selection',
      location: /^BOARD$/,
      constraint: /Select a board/,
    },
    {
      text:
        modeline +
        JSON.stringify({
          sources: {
            'private-first': { type: 'unused' },
            'private-source': { type: 'github-actions', token_env: 'SECRET_TOKEN' },
          },
          boards: {
            team: {
              panels: [
                {
                  id: 'private-panel',
                  type: 'pipeline-status',
                  source: 'private-source',
                  pipeline: 'ci.yml',
                },
              ],
            },
          },
        }),
      kind: 'panel-admission',
      location: /^sources\[1\]\.repo$/,
      constraint: /type string/,
    },
    {
      text:
        modeline +
        JSON.stringify({
          sources: {
            'private-first': { type: 'unused' },
            'private-source': { type: 'github-actions', repo: 'private-repo' },
          },
          boards: {
            team: {
              panels: [
                {
                  id: 'private-panel',
                  type: 'pipeline-status',
                  source: 'private-source',
                  pipeline: 'ci.yml',
                },
              ],
            },
          },
        }),
      kind: 'panel-admission',
      location: /^sources\[1\]\.repo$/,
      constraint: /owner\/repository pair/,
    },
    {
      text:
        modeline +
        JSON.stringify({
          sources: { 'private-source': { type: 'github-actions', repo: 'example/project' } },
          boards: {
            team: {
              panels: [{ id: 'private-panel', type: 'pipeline-status', source: 'private-source' }],
            },
          },
        }),
      kind: 'panel-admission',
      location: /^boards\[0\]\.panels\[0\]\.pipeline$/,
      constraint: /type string/,
    },
    {
      text:
        modeline +
        JSON.stringify({
          sources: {
            'private-source': {
              type: 'github-actions',
              token_env: { SECRET_TOKEN: 'private-value' },
            },
          },
          boards: {
            team: { panels: [{ id: 'private-panel', type: 'pipeline-animation-demo' }] },
          },
        }),
      kind: 'schema',
      location: /^sources\[0\]\.token_env$/,
      constraint: /type string/,
    },
    {
      text:
        modeline +
        JSON.stringify({
          boards: {
            'private-board': { panels: [{ id: 'demo', type: 'pipeline-animation-demo' }] },
            team: {
              panels: [
                { id: 'private-duplicate', type: 'pipeline-animation-demo' },
                { id: 'private-duplicate', type: 'pipeline-animation-demo' },
              ],
            },
          },
        }),
      kind: 'schema',
      location: /^boards\[1\]\.panels\[1\]\.id$/,
      constraint: /unique panel id/,
    },
  ]) {
    await writeFile(boardPath, invalid.text)
    const response = await handler(event, {})
    assert.equal(response.statusCode, 503)
    assert.equal(response.headers['cache-control'], 'no-store')
    const body = JSON.parse(response.body)
    assert.equal(body.code, 'dashboard_startup_failed')
    const diagnostic = logs.findLast((entry) => entry.event === 'server.startup_failed')
    assert.equal(body.supportReference, diagnostic.supportReference)
    assert.equal(diagnostic.category, 'board-config')
    assert.equal(diagnostic.configuration[0].kind, invalid.kind)
    assert.match(diagnostic.configuration[0].location, invalid.location)
    assert.match(diagnostic.configuration[0].constraint, invalid.constraint)
    assert.doesNotMatch(
      JSON.stringify({ body, diagnostic }),
      /private[.-]|SECRET_TOKEN|secret-type|secret-yaml/,
    )
  }
}

async function testWidgetFrame({ handler, event, runtime }) {
  const frame = {
    ...event,
    rawPath: '/widget/v2',
    rawQueryString: new URLSearchParams({
      origin: 'https://example.org',
      pin: `sha256-${'A'.repeat(43)}=`,
    }).toString(),
  }
  const ordinary = await handler({ ...event, rawPath: '/' }, {})
  assert.equal(ordinary.statusCode, 200)
  assert.doesNotMatch(ordinary.body, /"prerelease":true/)
  const denied = await handler(frame, {})
  assert.equal(denied.statusCode, 404)
  assert.doesNotMatch(denied.body, /<script/)
  process.env.ENABLE_PRERELEASE_FEATURES = 'true'
  process.env.BOARD = 'releases'
  process.env.BOARD_CONFIG_URL = 'boards/remote.yaml'
  const preview = await import(`${pathToFileURL(join(runtime, 'index.mjs'))}?preview`)
  const legacy = await preview.handler({ ...frame, rawPath: '/widget/v1' }, {})
  assert.equal(legacy.statusCode, 404)
  const accepted = await preview.handler(frame, {})
  assert.equal(accepted.statusCode, 200)
  assert.match(accepted.body, /<script/)
  const index = await preview.handler({ ...event, rawPath: '/' }, {})
  assert.equal(index.statusCode, 200)
  assert.match(index.body, /"prerelease":true/)
}

async function testPackagedRuntime(output, artifactRoot, boardPath) {
  const runtime = join(artifactRoot, 'runtime')
  await mkdir(runtime)
  for (const [name, bytes] of Object.entries(unzipSync(await readFile(join(output, 'lambda.zip')))))
    await writeFile(join(runtime, name), bytes)
  const template = createServer((_request, response) =>
    response.end('<html><head></head><body></body></html>'),
  )
  await new Promise((resolve) => template.listen(0, '127.0.0.1', resolve))
  const previous = { ...process.env }
  const logs = []
  const log = console.log
  try {
    process.env.ASSET_PATH = `http://127.0.0.1:${template.address().port}`
    process.env.BOARD_CONFIG_URL = boardPath
    process.env.BOARD = 'team'
    delete process.env.ENABLE_PRERELEASE_FEATURES
    delete process.env.SECRET_REFERENCE
    console.log = (message) => logs.push(JSON.parse(message))
    const { handler } = await import(pathToFileURL(join(runtime, 'index.mjs')))
    const event = {
      version: '2.0',
      rawPath: '/api/boards/team',
      rawQueryString: '',
      headers: { host: 'localhost' },
      requestContext: { http: { method: 'GET', path: '/api/boards/team', sourceIp: '127.0.0.1' } },
    }
    await testStartupRefusals({ handler, event, boardPath, logs })
    await writeFile(boardPath, await readFile(join(runtime, 'board.yaml')))
    const response = await handler(event, {})
    assert.equal(response.statusCode, 200)
    assert.deepEqual(JSON.parse(response.body).panels[0].facts, facts.slice(0, 4))
    await testWidgetFrame({ handler, event, runtime })
  } finally {
    console.log = log
    // Reassigning process.env leaves the real environment that child processes inherit untouched.
    for (const key of Object.keys(process.env)) if (!(key in previous)) delete process.env[key]
    Object.assign(process.env, previous)
    await new Promise((resolve) => template.close(resolve))
  }
}

export async function testPackagedConfiguration(stagingRoot, artifactRoot) {
  await testCoreCommands(artifactRoot)
  const cli = join(stagingRoot, 'aws/dist/cli.js')
  const boardPath = join(artifactRoot, 'facts.yaml')
  const parameters = join(artifactRoot, 'validation-parameters.json')
  for (const deployment of deployments) {
    const { mode } = deployment
    await writeFile(
      parameters,
      JSON.stringify([
        { ParameterKey: 'ComputeMode', ParameterValue: mode },
        ...deployment.parameters,
      ]),
    )
    const packageBoard = packageCommand(cli, parameters, mode)
    await testWidgetDeployment(packageBoard, deployment, artifactRoot)
    await testAssemblyRefusals(packageBoard, mode, artifactRoot, boardPath)
  }
  await writeFile(
    parameters,
    JSON.stringify([{ ParameterKey: 'LambdaArtifactBucket', ParameterValue: 'test-artifacts' }]),
  )
  await writeFile(boardPath, board({ type: 'http-value', facts: facts.slice(0, 4) }))
  const output = join(artifactRoot, 'four-facts')
  execFileSync(
    process.execPath,
    [cli, 'package', '--board-config', boardPath, '--parameters', parameters, '--output', output],
    { stdio: 'pipe', env: {} },
  )
  await testPackagedRuntime(output, artifactRoot, boardPath)
}
