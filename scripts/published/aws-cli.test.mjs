import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, test } from 'vitest'
import { releaseFixture, root, version, workspace } from './fixtures.mjs'

function aws() {
  const directory = join(releaseFixture().staged, 'aws')
  return {
    directory,
    run: (...args) =>
      spawnSync(process.execPath, [join(directory, 'dist', 'cli.js'), ...args], {
        cwd: root,
        encoding: 'utf8',
        env: {},
      }),
  }
}

async function lambdaRelease({ scope }) {
  const directory = await workspace(scope)
  const cli = aws()
  const defaults = join(directory, 'defaults.json')
  const parametersPath = join(directory, 'parameters.json')
  const result = cli.run(
    'parameters',
    '--artifact-bucket',
    'consumer-artifacts',
    '--output',
    defaults,
  )
  if (result.status !== 0) throw Error(result.stderr)
  const parameters = JSON.parse(await readFile(defaults, 'utf8'))
  const secretReference = {
    ParameterKey: 'SecretReference',
    ParameterValue: 'arn:aws:secretsmanager:us-east-1:123456789012:secret:dashboard',
  }
  parameters.push(secretReference)
  await writeFile(parametersPath, `${JSON.stringify(parameters, null, 2)}\n`)
  return { cli, parametersPath, secretReference, releasePath: join(directory, 'release') }
}

describe('Packaged AWS CLI', () => {
  test(
    'locates the shipped core bootstrap template',
    mint({
      setup: aws,
      exercise: (cli) => cli.run('bootstrap', 'template', '--kind', 'core'),
      verify: ({ status, stdout, stderr }, cli) => {
        assert.equal(status, 0, stderr)
        assert.equal(JSON.parse(stdout).template, join(cli.directory, 'bootstrap', 'core-v1.yml'))
      },
    }),
  )
  test(
    'refuses bootstrap status and lists the supported commands',
    mint({
      setup: aws,
      exercise: (cli) => cli.run('bootstrap', 'status', '--kind', 'core'),
      verify: ({ status, stderr }) => {
        assert.notEqual(status, 0)
        assert.ok(
          stderr.includes('bootstrap init|upgrade|preflight|plan|check|guide|handoff|verify'),
        )
        assert.ok(!stderr.includes('parameters|status|change-set'))
      },
    }),
  )
  test(
    'assembles a versioned Lambda release with the consumer secret reference and prerelease off',
    mint({
      setup: lambdaRelease,
      exercise: ({ cli, parametersPath, releasePath }) =>
        cli.run(
          'package',
          '--board-config',
          'boards/example.yaml',
          '--parameters',
          parametersPath,
          '--output',
          releasePath,
        ),
      verify: async ({ status, stderr }, { releasePath, secretReference }) => {
        assert.equal(status, 0, stderr)
        const metadata = JSON.parse(await readFile(join(releasePath, 'release.json'), 'utf8'))
        assert.equal(metadata.dashboardVersion, version)
        assert.match(metadata.artifactKey, /^lambda\/[a-f0-9]{64}\.zip$/)
        const releaseParameters = JSON.parse(
          await readFile(join(releasePath, 'parameters.json'), 'utf8'),
        )
        const parameter = (key) => releaseParameters.find((p) => p.ParameterKey === key)
        assert.deepEqual(parameter(secretReference.ParameterKey), secretReference)
        assert.equal(parameter('EnablePrereleaseFeatures').ParameterValue, 'false')
        assert.equal(parameter('LambdaArtifactKey').ParameterValue, metadata.artifactKey)
        assert.equal(parameter('AssetPath').ParameterValue, metadata.assetPath)
        const deployment = JSON.parse(await readFile(join(releasePath, 'deployment.json'), 'utf8'))
        assert.equal(deployment.parameters, 'parameters.json')
        assert.ok(deployment.commands.deploy.includes(`file://${releasePath}/parameters.json`))
        const files = await readdir(releasePath)
        assert.ok(files.includes('lambda.zip'))
        assert.ok(files.includes('template.yml'))
      },
    }),
  )
})
