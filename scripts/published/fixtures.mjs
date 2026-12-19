import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const version = '9.8.7'
export const root = fileURLToPath(new URL('../../', import.meta.url))

export function environment() {
  const { PATH, HOME, TMPDIR } = process.env
  return { PATH, HOME, TMPDIR }
}

export function pack(directory, releaseVersion) {
  const client = join(directory, 'client.tgz')
  const aws = join(directory, 'aws.tgz')
  const tools = join(directory, 'tools.tgz')
  execFileSync(
    process.execPath,
    [
      'scripts/publish-packages.mjs',
      '--pack',
      client,
      '--pack',
      aws,
      '--pack',
      tools,
      '--no-build',
    ],
    {
      cwd: root,
      env: { ...environment(), RELEASE_VERSION: releaseVersion },
      stdio: 'pipe',
    },
  )
  return { client, aws, tools }
}

export function workspace(scope) {
  return scope.using(
    'scenario directory',
    () => mkdtemp(join(tmpdir(), 'published-')),
    (path) => rm(path, { recursive: true, force: true }),
  )
}

export function releaseFixture() {
  const directory = process.env.PUBLISHED_FIXTURE
  if (!directory) throw Error('Run npm run test:published to prepare the package fixtures')
  return {
    staged: join(directory, 'staged'),
    extracted: join(directory, 'package'),
    client: join(directory, 'client.tgz'),
    aws: join(directory, 'aws.tgz'),
    tools: join(directory, 'tools.tgz'),
  }
}
