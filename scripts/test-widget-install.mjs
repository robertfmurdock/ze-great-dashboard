import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtempDisposable, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pack, version } from './published/fixtures.mjs'

await using project = await mkdtempDisposable(join(tmpdir(), 'widget-install-'))
const cwd = project.path
const { client } = pack(cwd, version)
await writeFile(join(cwd, 'package.json'), '{"private":true,"type":"module"}')
execFileSync(
  'npm',
  ['install', '--cache', join(cwd, 'cache'), '--offline', '--ignore-scripts', '--no-audit', client],
  { cwd, stdio: 'inherit' },
)
for (const name of ['@continuous-excellence/testmints-js', '@playwright/test']) {
  await mkdir(join(cwd, 'node_modules', name.split('/')[0]), { recursive: true })
  await symlink(resolve('node_modules', name), join(cwd, 'node_modules', name))
}
const testing = join(cwd, 'node_modules/@continuous-excellence/ze-great-dashboard-client/testing')
for (const file of ['queue.spec.mjs', 'queue.mjs'])
  await copyFile(join(testing, file), join(cwd, file))
await copyFile('scripts/widget-install/contracts.spec.mjs', join(cwd, 'contracts.spec.mjs'))
function run(spec, env) {
  execFileSync(
    process.execPath,
    [
      resolve('node_modules/@playwright/test/cli.js'),
      'test',
      spec,
      '--workers=1',
      '--timeout=12000',
    ],
    { cwd, stdio: 'inherit', env: { ...env, PW_TEST_CONNECT_EXPOSE_NETWORK: '<loopback>' } },
  )
}

// Only the release scenarios need OpenSSL to exercise real upstream TLS.
run('queue.spec.mjs', { ...process.env, PATH: cwd })
run('contracts.spec.mjs', process.env)
