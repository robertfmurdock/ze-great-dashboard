import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFile,
  glob,
  mkdir,
  mkdtempDisposable,
  readFile,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { timeBrowserStep } from './browser-cost.mjs'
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

  for (const name of ['@continuous-excellence/testmints-js', '@playwright/test']) {
    await mkdir(join(cwd, 'node_modules', name.split('/')[0]), { recursive: true })
    await symlink(resolve('node_modules', name), join(cwd, 'node_modules', name))
  }
  const testing = join(directory, 'testing')
  for (const file of ['queue.spec.mjs', 'queue.mjs'])
    await copyFile(join(testing, file), join(cwd, file))
  await copyFile('scripts/widget-install/contracts.spec.mjs', join(cwd, 'contracts.spec.mjs'))
  await copyFile('e2e/dashboard-modules.ts', join(cwd, 'dashboard-modules.ts'))
})
await timeBrowserStep(directoryForReports, 'installed', () => {
  const env = {
    ...process.env,
    PW_TEST_CONNECT_EXPOSE_NETWORK: '<loopback>',
    // Keep the installed starter independent of OpenSSL. Only certificate generation
    // in the contract fixture restores the executable search path.
    WIDGET_OPENSSL_PATH: process.env.PATH,
    PATH: cwd,
  }
  if (directoryForReports)
    env.PLAYWRIGHT_JUNIT_OUTPUT_FILE = resolve(directoryForReports, 'installed.xml')

  execFileSync(
    process.execPath,
    [
      resolve('node_modules/@playwright/test/cli.js'),
      'test',
      'queue.spec.mjs',
      'contracts.spec.mjs',
      ...(directoryForReports ? ['--reporter=line,junit'] : []),
      '--workers=1',
      '--timeout=12000',
    ],
    { cwd, stdio: 'inherit', env },
  )
  return { exitCode: 0 }
})

if (directoryForReports && !process.env.CI) {
  try {
    const timings = new Map()
    const phases = ['setup', 'exercise', 'verify', 'teardown']
    for await (const path of glob('test-results/*/attachments/testmints-events-*.ndjson', {
      cwd,
    })) {
      const events = await readFile(join(cwd, path), 'utf8')
      for (const line of events.trim().split('\n')) {
        const { kind, title, phase, durationMs } = JSON.parse(line)
        if (kind !== 'phase.end' || !phases.includes(phase) || !Number.isFinite(durationMs))
          continue
        if (!timings.has(title)) timings.set(title, {})
        timings.get(title)[phase] = Math.round(durationMs)
      }
    }
    const { passed } = junitCounts(
      await readFile(join(directoryForReports, 'installed.xml'), 'utf8'),
    )
    if (
      timings.size !== passed ||
      Array.from(timings.values()).some((row) => Object.keys(row).length !== phases.length)
    )
      console.warn('Incomplete installed Testmints timings')
    await writeFile(
      join(directoryForReports, 'installed-phases.json'),
      JSON.stringify(Object.fromEntries(timings), null, 2),
    )
  } catch {
    console.warn('Could not save installed Testmints timings')
  }
}
