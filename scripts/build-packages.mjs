import { execFileSync } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { internalPackageLayout } from './package-layout.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const directories = Object.fromEntries(
  internalPackageLayout.map((packageSpec) => [packageSpec.id, join(root, packageSpec.directory)]),
)
const tsc = join(root, 'node_modules/.bin/tsc')

await Promise.all(
  internalPackageLayout.map((packageSpec) =>
    rm(join(directories[packageSpec.id], 'dist'), { recursive: true, force: true }),
  ),
)
await rm(join(directories.aws, 'client'), { recursive: true, force: true })
await rm(join(directories.aws, 'board-config.schema.json'), { force: true })

await build({
  entryPoints: ['index.ts', 'browser.ts'].map((entry) => join(directories.shared, 'src', entry)),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  external: ['zod'],
  outdir: join(directories.shared, 'dist'),
})
declarations('shared')

await mkdir(join(directories.core, 'dist'), { recursive: true })
for (const [entry, outfile] of [
  ['index.ts', 'index.js'],
  ['cli.ts', 'cli.js'],
]) {
  await build({
    entryPoints: [join(directories.core, 'src', entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    external: ['@ze-great-dashboard/shared', 'yaml', 'zod'],
    outfile: join(directories.core, 'dist', outfile),
  })
}
declarations('core')

execFileSync(
  'npm',
  ['run', 'build', '--workspace', '@continuous-excellence/ze-great-dashboard-client'],
  {
    cwd: root,
    stdio: 'inherit',
  },
)
const testing = join(root, 'packages/server/dist/testing')
await rm(testing, { recursive: true, force: true })
await build({
  entryPoints: ['widget.mjs', 'format.mjs'].map((file) => join(root, 'examples/widget-test', file)),
  format: 'esm',
  outdir: testing,
  outExtension: { '.js': '.mjs' },
})
for (const [entry, outfile] of [
  ['tools/cli.mjs', join(root, 'packages/tools/dist/cli.mjs')],
  ['server/widget-test-host.mjs', join(testing, 'host.mjs')],
  ['server/src/lambda.ts', join(directories.aws, 'dist/lambda.mjs')],
]) {
  await build({
    entryPoints: [join(root, 'packages', entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    outfile,
    banner: {
      js: "import{createRequire}from'node:module';const require=createRequire(import.meta.url);",
    },
  })
}
for (const [entry, outfile] of [
  ['index.ts', 'index.js'],
  ['cli.ts', 'cli.js'],
]) {
  await build({
    entryPoints: [join(directories.aws, 'src', entry)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    external: [
      'node:child_process',
      'node:fs/promises',
      'node:path',
      'node:url',
      'node:util',
      'yaml',
      'zod',
    ],
    outfile: join(directories.aws, 'dist', outfile),
  })
}
declarations('aws')

function declarations(packageId) {
  execFileSync(tsc, ['-p', join(directories[packageId], 'tsconfig.build.json')], {
    cwd: root,
    stdio: 'inherit',
  })
}
