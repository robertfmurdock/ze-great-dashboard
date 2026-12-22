import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtempDisposable, readFile, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { timeBrowserSuite } from './browser-cost.mjs'
import { pack, version } from './published/fixtures.mjs'

await using project = await mkdtempDisposable(join(tmpdir(), 'widget-install-'))
const cwd = project.path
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
const directoryForReports = process.env.CHECK_RESULTS_DIR
function run(name, spec, env) {
  return timeBrowserSuite(directoryForReports, name, () => {
    if (directoryForReports)
      env = { ...env, PLAYWRIGHT_JUNIT_OUTPUT_FILE: resolve(directoryForReports, `${name}.xml`) }

    execFileSync(
      process.execPath,
      [
        resolve('node_modules/@playwright/test/cli.js'),
        'test',
        spec,
        ...(directoryForReports ? ['--reporter=line,junit'] : []),
        '--workers=1',
        '--timeout=12000',
      ],
      { cwd, stdio: 'inherit', env: { ...env, PW_TEST_CONNECT_EXPOSE_NETWORK: '<loopback>' } },
    )
    return { exitCode: 0 }
  })
}

// Only the release scenarios need OpenSSL to exercise real upstream TLS.
await run('starter', 'queue.spec.mjs', { ...process.env, PATH: cwd })
await run('contracts', 'contracts.spec.mjs', process.env)
