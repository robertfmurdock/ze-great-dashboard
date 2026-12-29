import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { prereleaseBoards } from '@ze-great-dashboard/shared'
import { test } from 'vitest'
import { parse } from 'yaml'
import { widgetAuthorizer } from '../packages/server/src/allowlist.ts'
import { productionFixture } from './production-fixture.mjs'

const pin = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`
const example = (name) => readFileSync(`examples/widgets/${name}`, 'utf8')
const board = (name) => parse(readFileSync(`boards/${name}.yaml`, 'utf8'))
const grants = (name) => JSON.parse(example(`${name}-grants.json`))

async function setup({ scope }, kind = 'build-incidents') {
  const directory = await scope.using(
    'release',
    () => mkdtemp(join(tmpdir(), 'embedded-')),
    (path) => rm(path, { recursive: true, force: true }),
  )
  const f = productionFixture(directory)
  delete f.policy.endpoint
  delete f.policy.resource
  delete f.policy.credential
  const configuration = board(kind)
  configuration.boards.requests = board('incidents').boards.requests
  const request = kind === 'build-incidents'
  const statement = example(`${request ? 'incidents' : kind}.txt`)
  const embedded = {
    board: 'builds',
    panel: 'build',
    configuration,
    readings: request ? [] : grants(kind),
    grants: [...grants('incidents'), ...(request ? grants(kind) : [])],
  }
  Object.assign(f.policy, { embedded, policyPin: pin(statement) })
  function publish(version, change = () => {}) {
    f.publish(version, (pkg, put) => {
      pkg.widget.security_policy = put('policy.txt', statement)
      if (!request) {
        pkg.disclosure = kind
        pkg.widget = {
          ...put(
            'reading.mjs',
            `export function render({container}) { container.textContent = "${version}" }`,
          ),
          security_policy: pkg.widget.security_policy,
        }
      }
      change(pkg, put)
    })
  }
  publish(1)
  return { ...f, embedded, publish }
}

function effective(record) {
  const config = prereleaseBoards.boardConfigSchema.parse(record.board)
  const auth = widgetAuthorizer(config, {
    grants: record.WIDGET_GRANTS,
    readings: record.WIDGET_READING_GRANTS,
    bearers: '{"feed":"fixture"}',
  })
  const panel = config.boards.builds.panels[0]
  return {
    reading: auth.reading('builds', panel),
    call: (integrity) =>
      auth.authorize('builds', 'build', {
        integrity,
        endpoint: 'https://incidents.example.org/graphql',
        resource: 'checkout',
        embedded: true,
        body: '{}',
      }),
    standalone: auth.disclose('requests'),
  }
}

test(
  'a protected release updates one embedded API module alongside a manual incident panel',
  mint({
    setup: async (ctx) => {
      const f = await setup(ctx)
      // A YAML alias can share the same detail object between two builds.
      const [build] = f.embedded.configuration.boards.builds.panels
      f.embedded.configuration.boards.builds.panels.push({
        ...build,
        id: 'sibling',
        position: { ...build.position, x: 6 },
      })
      f.embedded.grants.push({ ...f.embedded.grants[1], panel: 'sibling' })
      f.embedded.grants[1].share_reads = true
      const initial = structuredClone(f.embedded)
      const first = await f.job.trigger()
      f.publish(2)
      return { ...f, initial, first }
    },
    exercise: ({ job }) => job.trigger({ board: 'requests', panel: 'checkout' }),
    verify: async (record, { initial, embedded, first, read }) => {
      assert.deepEqual(await read(), record)
      assert.deepEqual(embedded, initial)
      assert.deepEqual(record.board.boards.requests, initial.configuration.boards.requests)
      const current = effective(record)
      assert.equal(current.call(record.integrity).token, 'fixture')
      assert.equal(current.call(first.integrity), undefined)
      assert.equal(current.reading, undefined)
      assert.equal(current.standalone[0].integrity, initial.grants[0].integrity)
      const expected = JSON.parse(JSON.stringify(initial.configuration))
      Object.assign(expected.boards.builds.panels[0].detail_widget.request, {
        integrity: record.integrity,
        manifest: record.board.boards.builds.panels[0].detail_widget.request.manifest,
      })
      assert.deepEqual(record.board, expected)
      initial.grants[1].integrity = record.integrity
      assert.deepEqual(JSON.parse(record.WIDGET_GRANTS), initial.grants)
    },
  }),
)

for (const kind of ['check-progress', 'contributors'])
  test(
    `an approved ${kind} module advances and rolls back with its exact reading grant`,
    mint({
      setup: async (ctx) => {
        const f = await setup(ctx, kind)
        const first = await f.job.trigger()
        f.publish(2)
        return { ...f, first }
      },
      exercise: async ({ job }) => ({
        second: await job.trigger(),
        restored: await job.rollback(1),
      }),
      verify: async ({ second, restored }, { first, read, embedded }) => {
        const panel = second.board.boards.builds.panels[0]
        const module = panel.contributors_widget ?? panel.detail_widget.module
        assert.match(module.url, /\/2\/reading.mjs$/)
        const current = effective(second)
        assert.ok(current.reading)
        assert.ok(effective(first).reading)
        assert.notEqual(current.reading, effective(first).reading)
        assert.equal(current.call(second.integrity), undefined)
        assert.deepEqual(JSON.parse(second.WIDGET_GRANTS), embedded.grants)
        assert.deepEqual(restored, first)
        assert.deepEqual(await read(), first)
      },
    }),
  )

for (const [fault, reason, change] of [
  [
    'withdrawn opt-in',
    /disabled/,
    (f) => {
      delete f.policy.trustFutureReleases
    },
  ],
  [
    'a different panel',
    /Missing embedded widget/,
    (f) => {
      f.embedded.panel = 'other'
    },
  ],
  [
    'an unscoped grant',
    /one approved embedded grant/,
    (f) => {
      delete f.embedded.readings[0].board
    },
  ],
  [
    'a missing check selection',
    /Embedded reading mismatch/,
    (f) => {
      delete f.embedded.readings[0].github_checks
    },
  ],
  [
    'a changed statement',
    /Unapproved disclosure/,
    (f) =>
      f.publish(2, (pkg, put) => {
        pkg.widget.security_policy = put('policy.txt', 'expanded')
      }),
  ],
  [
    'a new disclosure',
    /Unexpected reading disclosure/,
    (f) =>
      f.publish(2, (pkg) => {
        pkg.disclosure = 'contributors'
      }),
  ],
  [
    'a reading import',
    /imports/,
    (f) =>
      f.publish(2, (pkg, put) => {
        pkg.widget.imports = [put('other.mjs', '')]
      }),
  ],
])
  test(
    `the selected checks keep their previous release after ${fault}`,
    mint({
      setup: async (ctx) => {
        const f = await setup(ctx, 'check-progress')
        const first = await f.job.trigger()
        f.publish(2)
        change(f)
        return { ...f, first }
      },
      exercise: ({ job }) => job.trigger().catch((error) => error),
      verify: async (result, { read, first }) => {
        assert.ok(result instanceof Error)
        assert.match(result.message, reason)
        assert.deepEqual(await read(), first)
      },
    }),
  )

test(
  'a request release requires the administrator’s original credential choice',
  mint({
    setup: async (ctx) => {
      const f = await setup(ctx)
      const first = await f.job.trigger()
      f.publish(2)
      delete f.embedded.grants[1].credential
      return { ...f, first }
    },
    exercise: ({ job }) => job.trigger().catch((error) => error),
    verify: async (error, { read, first }) => {
      assert.match(error.message, /approved module request/)
      assert.deepEqual(await read(), first)
    },
  }),
)
