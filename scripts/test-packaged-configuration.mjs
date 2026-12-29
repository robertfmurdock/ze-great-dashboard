import assert from 'node:assert/strict'
import { execFile, execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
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

async function input(directory, name, contents) {
  const path = join(directory, name)
  await writeFile(path, contents, { flag: 'wx' })
  return path
}

async function testCoreCommands(artifactRoot) {
  const cli = 'packages/core/dist/cli.js'
  const example = 'boards/remote.yaml'
  const runCore = (path, mode, command) =>
    execFileSync(
      process.execPath,
      [
        cli,
        command,
        '--board-config',
        path,
        '--output',
        join(mkdtempSync(join(artifactRoot, 'core-')), 'output'),
      ],
      {
        env: { ENABLE_PRERELEASE_FEATURES: mode },
        encoding: 'utf8',
        stdio: 'pipe',
      },
    )
  const checks = 'boards/check-progress.yaml'
  assert.throws(
    () => runCore(checks, 'false', 'validate'),
    /boards.builds.panels\[0\].detail_widget/,
  )
  runCore(checks, 'true', 'validate')
  const source = await readFile(example, 'utf8')
  const legacy = parseDocument(source)
  legacy.deleteIn(['boards', 'releases', 'panels', 0, 'widget', 'security_policy'])
  const legacyPath = await input(artifactRoot, 'legacy.yaml', legacy.toString())
  assert.throws(() => runCore(legacyPath, 'true', 'validate'), /Add security_policy/)
  const invalidPath = await input(
    artifactRoot,
    'invalid-integrity.yaml',
    source.replace(/integrity: .+/, 'integrity: sha256-invalid'),
  )
  assert.throws(
    () => runCore(invalidPath, 'true', 'validate'),
    /boards.releases.panels\[0\].widget.integrity/,
  )
  for (const command of ['validate', 'package']) {
    const builtin = 'boards/example.yaml'
    runCore(builtin, 'false', command)
    runCore(builtin, 'true', command)
    assert.throws(
      () => runCore(example, 'TRUE', command),
      /Set ENABLE_PRERELEASE_FEATURES to true or false/,
    )
    for (const [path, location] of [
      [example, /boards.releases.panels\[0\].widget/],
      ['boards/weather.yaml', /boards.lobby.panels\[0\].page/],
      ['boards/publisher-page.yaml', /boards.requests.panels\[0\].request_widget/],
      ['boards/build-incidents.yaml', /boards.builds.panels\[0\].detail_widget/],
      ['boards/incidents.yaml', /boards.requests.panels\[0\].request_widget/],
    ]) {
      const result = JSON.parse(runCore(path, 'true', command))
      assert.ok(command === 'validate' ? result.valid : result.artifactChecksums['board.yaml'])
      for (const mode of [undefined, 'false']) {
        assert.throws(
          () => runCore(path, mode, command),
          (error) => {
            assert.match(error.stderr, /ENABLE_PRERELEASE_FEATURES=true/)
            assert.match(error.stderr, location)
            return error.status === 1
          },
        )
      }
    }
  }
}

const deployments = [
  {
    mode: 'lambda',
    parameters: [{ ParameterKey: 'LambdaArtifactBucket', ParameterValue: 'test-artifacts' }],
    approval: (resources) =>
      resources.ServerFunction.Properties.Environment.Variables.APPROVED_VIEWER_POLICY,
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
    approval: (resources) =>
      resources.TaskDefinition.Properties.ContainerDefinitions[0].Environment.find(
        (item) => item[1]?.Name === 'APPROVED_VIEWER_POLICY',
      )?.map((item) => item.Value ?? item),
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
  assert.throws(
    () => packageBoard('boards/remote.yaml', join(artifactRoot, 'disabled'), 'false'),
    /ENABLE_PRERELEASE_FEATURES=true/,
  )
  packageBoard('boards/remote.yaml', previewOutput, 'true')
  const values = JSON.parse(await readFile(join(previewOutput, 'parameters.json'), 'utf8'))
  assert.deepEqual(
    values.find((p) => p.ParameterKey === 'EnablePrereleaseFeatures'),
    { ParameterKey: 'EnablePrereleaseFeatures', ParameterValue: 'true' },
  )
  const template = parseDocument(await readFile(join(previewOutput, 'template.yml'), 'utf8'))
  const { Resources, Parameters } = template.toJS()
  assert.deepEqual(deployment.approval(Resources), [
    'HasViewerApproval',
    'ApprovedViewerPolicy',
    'AWS::NoValue',
  ])
  const flag = deployment.flag(Resources)
  assert.equal(flag, 'EnablePrereleaseFeatures')
  assert.equal(Parameters[flag].Default, 'true')
  assert.match(await deployment.board(previewOutput), /board-config\.prerelease\.schema\.json/)
}

async function testAssemblyRefusals(packageBoard, artifactRoot) {
  for (const scenario of [
    { name: 'five', panel: { type: 'http-value', facts }, expected: /facts[\s\S]*4/ },
    {
      name: 'unsupported',
      panel: { type: 'unknown' },
      expected: /Unsupported configured panel operation/,
    },
    { name: 'missing', panel: { type: 'http-value' }, expected: /url/ },
  ]) {
    const directory = await mkdtemp(join(artifactRoot, scenario.name))
    const boardPath = await input(directory, 'facts.yaml', board(scenario.panel))
    const output = join(directory, 'output')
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

const team = { path: '/api/boards/team' }

async function testStartupRefusals(invoke) {
  const credits = parseDocument(await readFile('boards/contributors.yaml', 'utf8'))
  const build = ['boards', 'builds', 'panels', 0]
  credits.deleteIn([...build, 'contributors_widget'])
  credits.setIn([...build, 'contributor_display'], 'status')
  for (const invalid of [
    {
      text: credits.toString().replace('builds:', 'team:'),
      kind: 'schema',
      location: /^boards\[0\]\.panels\[0\]\.contributor_display$/,
      constraint: /Remove contributor_display or set ENABLE_PRERELEASE_FEATURES=true/,
    },
    {
      text: (await readFile('boards/publisher-page.yaml', 'utf8')).replace('requests:', 'team:'),
      kind: 'schema',
      location: /^boards\[0\]\.panels\[0\]\.request_widget$/,
      constraint: /ENABLE_PRERELEASE_FEATURES=true/,
    },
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
    const {
      responses: [response],
      logs,
    } = await invoke({ contents: invalid.text }, [team])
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

const frame = {
  path: '/widget/v2',
  query: new URLSearchParams({
    origin: 'https://example.org',
    pin: `sha256-${'A'.repeat(43)}=`,
  }).toString(),
}
const index = { path: '/' }

async function testStableFrame(invoke, packagedBoard) {
  const {
    responses: [ordinary, denied],
  } = await invoke({ contents: packagedBoard }, [index, frame])
  assert.equal(ordinary.statusCode, 200)
  assert.doesNotMatch(ordinary.body, /"prerelease":true/)
  assert.equal(denied.statusCode, 404)
  assert.doesNotMatch(denied.body, /<script/)
}

async function testPreviewFrame(invoke) {
  const remote = await readFile('boards/remote.yaml')
  const {
    responses: [legacy, accepted, page],
  } = await invoke({ boardName: 'releases', contents: remote, flag: 'true' }, [
    { ...frame, path: '/widget/v1' },
    frame,
    index,
  ])
  assert.equal(legacy.statusCode, 404)
  assert.equal(accepted.statusCode, 200)
  assert.match(accepted.body, /<script/)
  assert.equal(page.statusCode, 200)
  assert.match(page.body, /"prerelease":true/)
}

async function testStartupRecovery(invoke, packagedBoard) {
  let first = true
  await using source = createServer((_request, response) => {
    response.end(first ? 'invalid: [' : packagedBoard)
    first = false
  })
  await new Promise((resolve) => source.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${source.address().port}/board.yaml`
  const {
    responses: [failed, recovered],
  } = await invoke({ url }, [team, team])
  assert.equal(failed.statusCode, 503)
  assert.equal(recovered.statusCode, 200)
  assert.deepEqual(JSON.parse(recovered.body).panels[0].facts, facts.slice(0, 4))
}

const execute = promisify(execFile)
const driver = fileURLToPath(new URL('./invoke-packaged-lambda.mjs', import.meta.url))

async function testPackagedRuntime(output, artifactRoot) {
  const runtime = join(artifactRoot, 'runtime')
  await mkdir(runtime)
  for (const [name, bytes] of Object.entries(unzipSync(await readFile(join(output, 'lambda.zip')))))
    await input(runtime, name, bytes)
  const packagedBoard = await readFile(join(runtime, 'board.yaml'))
  await using server = createServer((_request, response) =>
    response.end('<html><head></head><body></body></html>'),
  )
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${server.address().port}`
  async function invoke({ boardName = 'team', contents, url, flag }, requests) {
    const cwd = await mkdtemp(join(artifactRoot, 'lambda-'))
    const config = url ?? (await input(cwd, 'board.yaml', contents))
    const { stdout } = await execute(
      process.execPath,
      [driver, join(runtime, 'index.mjs'), JSON.stringify(requests)],
      {
        cwd,
        env: {
          ASSET_PATH: origin,
          BOARD_CONFIG_URL: config,
          BOARD: boardName,
          ENABLE_PRERELEASE_FEATURES: flag,
        },
      },
    )
    const responses = JSON.parse(await readFile(join(cwd, 'responses.json'), 'utf8'))
    const logs = stdout
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line))
    return { responses, logs }
  }
  await testPreviewFrame(invoke)
  await testStartupRefusals(invoke)
  await testStartupRecovery(invoke, packagedBoard)
  await testStableFrame(invoke, packagedBoard)
}

export async function testPackagedConfiguration(stagingRoot, artifactRoot) {
  await testCoreCommands(await mkdtemp(join(artifactRoot, 'core-')))
  const cli = join(stagingRoot, 'aws/dist/cli.js')
  execFileSync(
    process.execPath,
    ['scripts/test-viewer-policy.mjs', join(stagingRoot, 'aws/dist'), artifactRoot],
    { env: {}, stdio: 'pipe' },
  )
  const { stdout, stderr } = await execute(
    process.execPath,
    ['scripts/test-aws-composition.mjs', cli, artifactRoot],
    { env: {} },
  )
  assert.doesNotMatch(stdout + stderr, /dash40-private-sentinel/)
  for (const deployment of deployments) {
    const { mode } = deployment
    const directory = await mkdtemp(join(artifactRoot, mode))
    const parameters = await input(
      directory,
      'validation-parameters.json',
      JSON.stringify([
        { ParameterKey: 'ComputeMode', ParameterValue: mode },
        ...deployment.parameters,
      ]),
    )
    const packageBoard = packageCommand(cli, parameters, mode)
    await testWidgetDeployment(packageBoard, deployment, directory)
    await testAssemblyRefusals(packageBoard, directory)
    const privateParams = JSON.parse(await readFile(parameters, 'utf8'))
    privateParams.push({
      ParameterKey: 'SecretReference',
      ParameterValue: 'arn:aws:ssm:us-east-1:123456789012:parameter/ci',
    })
    await writeFile(parameters, JSON.stringify(privateParams))
    const approved = join(directory, 'approved')
    assert.throws(
      () => packageBoard('boards/contributors.yaml', approved, 'true'),
      /ApprovedViewerPolicy/,
    )
    const approval = { ParameterKey: 'ApprovedViewerPolicy', ParameterValue: 'public' }
    privateParams.push(approval)
    await writeFile(parameters, JSON.stringify(privateParams))
    execFileSync(process.execPath, [cli, 'parameters', '--output', parameters], { stdio: 'pipe' })
    packageBoard('boards/contributors.yaml', approved, 'true')
    const resolved = JSON.parse(await readFile(join(approved, 'parameters.json'), 'utf8'))
    assert.deepEqual(
      resolved.find((p) => p.ParameterKey === approval.ParameterKey),
      approval,
    )
    assert.throws(
      () => packageBoard('boards/example.yaml', approved, 'false'),
      /APPROVED_VIEWER_POLICY requires/,
    )
  }
  const release = await mkdtemp(join(artifactRoot, 'release-'))
  const parameters = await input(
    release,
    'validation-parameters.json',
    JSON.stringify([{ ParameterKey: 'LambdaArtifactBucket', ParameterValue: 'test-artifacts' }]),
  )
  const boardPath = await input(
    release,
    'facts.yaml',
    board({ type: 'http-value', facts: facts.slice(0, 4) }),
  )
  const output = join(release, 'four-facts')
  execFileSync(
    process.execPath,
    [cli, 'package', '--board-config', boardPath, '--parameters', parameters, '--output', output],
    { stdio: 'pipe', env: {} },
  )
  await testPackagedRuntime(output, artifactRoot)
}
