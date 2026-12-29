import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFile,
  mkdir,
  mkdtempDisposable,
  readdir,
  readFile,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { readRun } from '@continuous-excellence/testmints-js/node'
import { timeBrowserStep } from './browser-cost.mjs'
import { browserTimings, testmintsReporter } from './browser-timings.ts'
import { pack, version } from './published/fixtures.mjs'
import { junitCounts } from './test-summary.mjs'

await using project = await mkdtempDisposable(join(tmpdir(), 'widget-install-'))
const cwd = project.path
const directoryForReports = process.env.CHECK_RESULTS_DIR
await timeBrowserStep(directoryForReports, 'consumer', async () => {
  const { client, tools } = pack(cwd, version)
  await writeFile(join(cwd, 'package.json'), '{"private":true,"type":"module"}')
  execFileSync(
    'npm',
    [
      'install',
      '--cache',
      join(cwd, 'cache'),
      '--offline',
      '--ignore-scripts',
      '--no-audit',
      client,
      tools,
    ],
    { cwd, stdio: 'inherit' },
  )
  const directory = join(cwd, 'node_modules/@continuous-excellence/ze-great-dashboard-tools')
  const manifest = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'))
  assert.equal(manifest.version, version)
  assert.deepEqual(manifest.dependencies, {
    '@continuous-excellence/ze-great-dashboard-client': version,
  })

  const validate = (board, prerelease = false, ...options) =>
    execFileSync(
      join(cwd, 'node_modules/.bin/ze-great-dashboard-tools'),
      ['validate', '--board-config', resolve(board), ...options],
      {
        cwd,
        encoding: 'utf8',
        stdio: 'pipe',
        env: { PATH: process.env.PATH, ENABLE_PRERELEASE_FEATURES: String(prerelease) },
      },
    )
  assert.deepEqual(JSON.parse(validate('reference/board.yaml')), {
    valid: true,
    viewerPolicy: { approval: 'public' },
  })
  assert.deepEqual(
    JSON.parse(validate('boards/incidents.yaml', true, '--viewer-policy')).viewerPolicy.policy,
    { mode: 'public' },
  )
  assert.throws(() => validate('boards/incidents.yaml'), /ENABLE_PRERELEASE_FEATURES=true/)
  assert.throws(() => validate('boards/crew-art.yaml'), /ENABLE_PRERELEASE_FEATURES=true/)
  assert.equal(JSON.parse(validate('boards/crew-art.yaml', true)).valid, true)

  for (const name of ['@continuous-excellence/testmints-js', '@playwright/test']) {
    await mkdir(join(cwd, 'node_modules', name.split('/')[0]), { recursive: true })
    await symlink(resolve('node_modules', name), join(cwd, 'node_modules', name))
  }
  const testing = join(directory, 'testing')
  for (const file of [
    'queue.spec.mjs',
    'queue.mjs',
    'watch.mjs',
    'build.spec.mjs',
    'commit.mjs',
    'contributors.mjs',
    'crew-art.mjs',
    'check-progress.mjs',
  ])
    await copyFile(join(testing, file), join(cwd, file))
  await copyFile('scripts/widget-install/contracts.spec.mjs', join(cwd, 'contracts.spec.mjs'))
  await copyFile('scripts/widget-install/portraits.mjs', join(cwd, 'portraits.mjs'))
  await copyFile('e2e/dashboard-modules.ts', join(cwd, 'dashboard-modules.ts'))
})
const measure = directoryForReports && !process.env.CI
await timeBrowserStep(directoryForReports, 'installed', () => {
  const env = {
    ...process.env,
    PW_TEST_CONNECT_EXPOSE_NETWORK: '<loopback>',
    // Keep the installed starter independent of OpenSSL. Only certificate generation
    // in the contract fixture restores the executable search path.
    WIDGET_OPENSSL_PATH: process.env.PATH,
    PATH: cwd,
  }
  const reporters = ['line']
  if (directoryForReports) {
    env.PLAYWRIGHT_JUNIT_OUTPUT_FILE = resolve(directoryForReports, 'installed.xml')
    reporters.push('junit')
  }
  if (measure) reporters.push(testmintsReporter)

  execFileSync(
    process.execPath,
    [
      resolve('node_modules/@playwright/test/cli.js'),
      'test',
      'queue.spec.mjs',
      'build.spec.mjs',
      'contracts.spec.mjs',
      ...(directoryForReports ? [`--reporter=${reporters.join(',')}`] : []),
      '--workers=1',
      '--timeout=12000',
    ],
    { cwd, stdio: 'inherit', env },
  )
  return { exitCode: 0 }
})

if (measure) {
  try {
    const directory = join(cwd, '.testmints')
    const runs = await readdir(directory)
    assert.equal(runs.length, 1)
    const { phases, resources, shared } = browserTimings(await readRun(join(directory, runs[0])))
    const counts = junitCounts(await readFile(join(directoryForReports, 'installed.xml'), 'utf8'))
    assert.equal(Object.keys(phases).length, counts.total)
    await writeFile(
      join(directoryForReports, 'installed-phases.json'),
      JSON.stringify(phases, null, 2),
    )
    await writeFile(
      join(directoryForReports, 'installed-resources.json'),
      JSON.stringify({ resources, shared }, null, 2),
    )
  } catch {
    console.warn('Could not save complete installed Testmints timings')
  }
}
