import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtempDisposable, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { packageLayout } from './package-layout.mjs'
import { environment, pack, version } from './published/fixtures.mjs'
import { testPackagedConfiguration } from './test-packaged-configuration.mjs'

// Staged CLIs resolve dependencies from the checkout. Concurrent runs own separate directories.
const parent = '.publish-staging-test'
await mkdir(parent, { recursive: true })
await using run = await mkdtempDisposable(join(process.cwd(), parent, 'release-'))
const stagingRoot = join(run.path, 'staged')
const args = process.argv.includes('--no-build') ? ['--no-build'] : []
const output = execFileSync(
  process.execPath,
  ['scripts/publish-packages.mjs', '--dry-run', ...args],
  {
    encoding: 'utf8',
    env: {
      ...environment(),
      RELEASE_VERSION: version,
      npm_config_cache: join(run.path, 'cache'),
      PUBLISH_STAGING_DIR: stagingRoot,
    },
  },
)
assert.deepEqual(
  packageLayout.map(({ id }) => id),
  ['client', 'aws', 'tools'],
)
assert.ok(output.includes(`@continuous-excellence/ze-great-dashboard-client@${version}`))
assert.ok(output.includes(`@continuous-excellence/ze-great-dashboard-aws@${version}`))
assert.ok(output.includes(`@continuous-excellence/ze-great-dashboard-tools@${version}`))
assert.doesNotMatch(
  output,
  /@continuous-excellence\/ze-great-dashboard@|@ze-great-dashboard\/(?:shared|core)/,
)
assert.doesNotMatch(output, /\.ts\s/)

assert.deepEqual((await readdir(stagingRoot)).sort(), ['aws', 'client', 'tools'])

const { client } = pack(run.path, version)
execFileSync('tar', ['-xzf', client, '-C', run.path])

execFileSync(
  process.execPath,
  ['node_modules/vitest/vitest.mjs', 'run', '--root', 'scripts/published', '--reporter=verbose'],
  {
    stdio: 'inherit',
    env: { ...environment(), PUBLISHED_FIXTURE: run.path },
  },
)

// The unpacked Lambda must resolve its own dependencies outside the checkout.
await using configuration = await mkdtempDisposable(join(tmpdir(), 'packaged-configuration-'))
await testPackagedConfiguration(stagingRoot, configuration.path)
console.log('Published package staging and smoke test passed')
