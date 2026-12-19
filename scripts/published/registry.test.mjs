import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, test } from 'vitest'
import { environment, pack, releaseFixture, root, version, workspace } from './fixtures.mjs'

const immutableRegistry = `#!/usr/bin/env node
if (process.argv[2] !== 'view') throw Error('Expected an integrity lookup only')
console.log(JSON.stringify(process.env.FAKE_REGISTRY_INTEGRITY))
`
const snapshotRegistry = `#!/usr/bin/env node
if (process.argv[2] === 'ping') process.exit(0)
if (process.argv[2] !== 'publish') throw Error('Expected a snapshot publish')
console.log(JSON.stringify(process.argv.slice(2)))
`

async function publisher(scope, npm = immutableRegistry) {
  const directory = await workspace(scope)
  await writeFile(join(directory, 'npm'), npm, { mode: 0o755 })
  return (tarball, releaseVersion, integrity) =>
    spawnSync(process.execPath, ['scripts/publish-packages.mjs', '--publish-tarball', tarball], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...environment(),
        PATH: `${directory}:${process.env.PATH}`,
        RELEASE_VERSION: releaseVersion,
        FAKE_REGISTRY_INTEGRITY: integrity,
      },
    })
}

describe('Immutable npm releases', () => {
  test(
    'rejects a tarball from a different release',
    mint({
      setup: async ({ scope }) => ({
        publish: await publisher(scope),
        tarball: releaseFixture().client,
      }),
      exercise: ({ publish, tarball }) => publish(tarball, '9.8.8'),
      verify: ({ status, stderr }) => {
        assert.notEqual(status, 0)
        assert.match(stderr, /does not match RELEASE_VERSION/)
      },
    }),
  )
  for (const id of ['client', 'aws', 'tools']) {
    test(
      `skips an identical ${id} tarball`,
      mint({
        setup: async ({ scope }) => {
          const tarball = releaseFixture()[id]
          const integrity = `sha512-${createHash('sha512')
            .update(await readFile(tarball))
            .digest('base64')}`
          return { publish: await publisher(scope), tarball, integrity }
        },
        exercise: ({ publish, tarball, integrity }) => publish(tarball, version, integrity),
        verify: ({ status, stdout, stderr }) => {
          assert.equal(status, 0, stderr)
          assert.match(stdout, /matching integrity; skipping/)
        },
      }),
    )
    test(
      `rejects different bytes for the same ${id} version`,
      mint({
        setup: async ({ scope }) => ({
          publish: await publisher(scope),
          tarball: releaseFixture()[id],
        }),
        exercise: ({ publish, tarball }) =>
          publish(tarball, version, 'sha512-different-immutable-bytes'),
        verify: ({ status, stderr }) => {
          assert.notEqual(status, 0)
          assert.match(stderr, /Immutable npm version collision/)
        },
      }),
    )
  }
})

describe('Snapshot publishing', () => {
  test(
    'only dry-runs publication with the snapshot tag',
    mint({
      setup: async ({ scope }) => {
        const snapshot = `${version}-SNAPSHOT`
        const { client } = pack(await workspace(scope), snapshot)
        return { publish: await publisher(scope, snapshotRegistry), client, snapshot }
      },
      exercise: ({ publish, client, snapshot }) => publish(client, snapshot),
      verify: ({ status, stdout, stderr }, { client }) => {
        assert.equal(status, 0, stderr)
        const args = JSON.parse(stdout)
        assert.deepEqual(args.slice(0, 2), ['publish', client])
        assert.ok(args.includes('--dry-run'))
        assert.equal(args[args.indexOf('--tag') + 1], 'snapshot')
      },
    }),
    30000,
  )
})
