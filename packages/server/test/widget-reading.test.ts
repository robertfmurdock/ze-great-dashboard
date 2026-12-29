import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { boardContractFor } from '@ze-great-dashboard/shared'
import { describe, expect, test, vi } from 'vitest'
import { createApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'
import { startup } from '../src/startup.ts'

const pin = (text: string) => `sha256-${createHash('sha256').update(text).digest('base64')}`
const protocol = { 'X-Dashboard-Readings': '1', 'X-Dashboard-Details': '2' }
function fixture(change = '', slot = false, azure = false) {
  const source = azure
    ? { type: 'azure-devops', organization: 'team', project: 'app', entra_token_file_env: 'ENTRA' }
    : { type: 'github-actions', repo: 'team/app', token_env: 'TOKEN' }
  const widget = {
    url: 'https://example.org/widget.js',
    integrity: pin('original'),
    security_policy: { url: 'https://example.org/policy', integrity: pin('policy') },
  }
  const pipeline = azure ? 42 : '42'
  const binding = slot ? { contributors: true, contributors_widget: widget } : { widget }
  const grant = {
    type: 'pipeline-status',
    source,
    pipeline,
    ...binding,
    ...(slot ? { board: 'ops', panel: 'build' } : {}),
  }
  const panel = { id: 'build', type: 'pipeline-status', source: 'ci', pipeline, ...binding }
  if (change.startsWith('public')) delete source.token_env
  const grants = change === 'missing' || change === 'public' ? [] : [structuredClone(grant)]
  if (change === 'code') widget.integrity = pin('replacement')
  if (change === 'policy') widget.security_policy.integrity = pin('replacement')
  if (change === 'resource') panel.pipeline = '43'
  if (change === 'source') source.repo = 'team/other'
  if (change === 'connect') Object.assign(widget, { connect: ['https://other.test'] })
  if (change === 'scope')
    Object.assign(panel, { contributors_widget: undefined, contributors: false, widget })
  const fetcher = vi.fn<typeof fetch>(async () =>
    Response.json({
      workflow_runs: [
        {
          name: 'private',
          status: 'completed',
          conclusion: 'failure',
          html_url: 'https://github.com/team/app',
        },
      ],
    }),
  )
  const rollback = change === 'rollback'
  if (rollback) Object.assign(panel, { widget: undefined })
  const widgetSettings = rollback ? undefined : { readings: JSON.stringify(grants), grants: '[]' }
  const credentials = {
    token: 'original',
    get() {
      return this.token
    },
  }
  const app = createApp({
    config: loadConfig({
      ASSET_PATH: 'https://assets.test',
      ENABLE_PRERELEASE_FEATURES: String(!rollback),
    }),
    boardConfig: {
      sources: { ci: source },
      boards: { ops: { panels: [panel, { ...panel, id: 'moved' }] } },
    },
    widgetSettings,
    fetcher,
    credentials,
  })
  return { app, fetcher, credentials }
}
describe('widget reading grants', () => {
  test(
    'public contributor artwork stays on its approved build',
    mint({
      setup: () => fixture('public approved', true),
      exercise: async ({ app }) =>
        (await app.request('/api/boards/ops', { headers: protocol })).json(),
      verify: (board) => {
        expect(board.panels[0].readingBinding).toMatch(/^sha256-/)
        expect(board.panels[1].readingBinding).toBeNull()
      },
    }),
  )
  test(
    'public contributor artwork needs an explicit panel grant',
    mint({
      setup: () => fixture('public', true),
      exercise: async ({ app }) =>
        (await app.request('/api/boards/ops', { headers: protocol })).json(),
      verify: (board) => expect(board.panels[0].readingBinding).toBeNull(),
    }),
  )
  for (const slot of [true, false]) {
    for (const change of [
      'code',
      'policy',
      'resource',
      'source',
      'missing',
      ...(slot ? ['scope'] : ['connect']),
    ])
      test(
        `${slot ? 'names' : 'whole'} denied after ${change}`,
        mint({
          setup: () => fixture(change, slot),
          exercise: async ({ app }) =>
            (await app.request('/api/boards/ops', { headers: protocol })).json(),
          verify: (board, { fetcher }) => {
            expect(board.panels[0].readingBinding).toBeNull()
            expect(fetcher).not.toHaveBeenCalled()
          },
        }),
      )
  }
  for (const azure of [false, true])
    test(
      `placement preserves ${azure ? 'Azure' : 'GitHub'} approval`,
      mint({
        setup: () => fixture('', false, azure),
        exercise: async ({ app }) =>
          (await app.request('/api/boards/ops', { headers: protocol })).json(),
        verify: (board) => {
          expect(board.panels[0].readingBinding).toEqual(expect.any(String))
          expect(board.panels[1].readingBinding).toEqual(board.panels[0].readingBinding)
        },
      }),
    )
  test(
    'token rotation preserves disclosure for the same recipient',
    mint({
      setup: async () => {
        const { app, fetcher, credentials } = fixture()
        const original = await app.request('/api/panel/ops/build', { headers: protocol })
        credentials.token = 'rotated'
        return { app, fetcher, original }
      },
      exercise: ({ app }) => app.request('/api/panel/ops/build', { headers: protocol }),
      verify: async (response, { fetcher, original }) => {
        expect(
          fetcher.mock.calls.map(([, init]) => new Headers(init?.headers).get('authorization')),
        ).toEqual(['Bearer original', 'Bearer rotated'])
        const binding = original.headers.get('x-dashboard-reading')
        expect(binding).toEqual(expect.any(String))
        expect(response.headers.get('x-dashboard-reading')).toBe(binding)
        expect(await response.json()).toMatchObject({ state: 'ok', signal: { name: 'private' } })
      },
    }),
  )
  for (const [change, authorization, approved] of [
    ['code', 'Bearer original', null],
    ['public', null, expect.any(String)],
  ] as const)
    test(
      `host polling after ${change} change matches board disclosure`,
      mint({
        setup: async () => {
          const { app, fetcher } = fixture(change)
          const board = await (await app.request('/api/boards/ops', { headers: protocol })).json()
          return { app, fetcher, binding: board.panels[0].readingBinding }
        },
        exercise: ({ app }) => app.request('/api/panel/ops/build', { headers: protocol }),
        verify: async (response, { fetcher, binding }) => {
          expect(response.status).toBe(200)
          expect(response.headers.get('cache-control')).toBe('no-store')
          expect(fetcher).toHaveBeenCalledTimes(1)
          expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).get('authorization')).toBe(
            authorization,
          )
          expect(await response.json()).toMatchObject({ state: 'ok', signal: { name: 'private' } })
          expect(response.headers.get('x-dashboard-reading')).toEqual(approved)
          expect(response.headers.get('x-dashboard-reading')).toEqual(binding)
        },
      }),
    )
  test(
    'old clients see the built-in panel only',
    mint({
      setup: () => fixture(),
      exercise: async ({ app }) => (await app.request('/api/boards/ops')).json(),
      verify: (board) => {
        expect(board.panels[0]).not.toHaveProperty('widget')
      },
    }),
  )
  for (const [mode, change] of [
    ['preview', ''],
    ['rollback', 'rollback'],
  ] as const) {
    for (const [client, headers, status] of [
      ['old dashboard', { 'x-dashboard-client-version': 'old' }, 409],
      ['opaque frame', { origin: 'null' }, 403],
    ] as const) {
      test(
        `${mode} refuses an ${client} before fetching`,
        mint({
          setup: () => fixture(change),
          exercise: ({ app }) => app.request('/api/panel/ops/build', { headers }),
          verify: (response, { fetcher }) => {
            expect(response.status).toBe(status)
            expect(fetcher).not.toHaveBeenCalled()
          },
        }),
      )
    }
  }
})

describe('reading grants at startup', () => {
  function deployment() {
    const root = new URL('../../../', import.meta.url)
    return {
      env: {
        HOST: '0.0.0.0',
        ALLOW_UNPROTECTED_DASHBOARD: 'true',
        APPROVED_VIEWER_POLICY: 'public',
        ASSET_PATH: 'https://public-assets.zegreatrob.com/dashboard/0.18.0',
        BOARD_CONFIG_URL: new URL('boards/contributors.yaml', root).pathname,
        ENABLE_PRERELEASE_FEATURES: 'true',
        WIDGET_READING_GRANTS: readFileSync(
          new URL('examples/widgets/contributors-grants.json', root),
          'utf8',
        ),
      },
      fetcher: async () => new Response('<html><head></head></html>'),
      logger: { log: vi.fn() },
    }
  }
  test(
    'example administrator grant admits the contributor showcase',
    mint({
      setup: deployment,
      exercise: async (input) =>
        (await startup(input)).app.request('/api/boards/builds', { headers: protocol }),
      verify: async (response) =>
        expect((await response.json()).panels[0].readingBinding).toEqual(expect.any(String)),
    }),
  )
  test(
    'supported mode refuses reading grants',
    mint({
      setup: () => {
        const input = deployment()
        return {
          ...input,
          env: {
            ...input.env,
            ENABLE_PRERELEASE_FEATURES: 'false',
            APPROVED_VIEWER_POLICY: undefined,
          },
        }
      },
      exercise: async (input) => {
        try {
          await startup(input)
        } catch (error) {
          return error
        }
        throw Error('Disabled grant accepted')
      },
      verify: (error) =>
        expect(error).toMatchObject({
          message: expect.stringContaining('WIDGET_READING_GRANTS requires'),
        }),
    }),
  )
})

describe('reading bindings across configuration reloads', () => {
  async function openPage() {
    const source = { type: 'github-actions', repo: 'team/app', branch: 'main', token_env: 'TOKEN' }
    const widget = {
      url: 'https://example.org/widget.js',
      integrity: pin('code'),
      security_policy: { url: 'https://example.org/policy', integrity: pin('policy') },
      config: { title: 'Release', compact: true },
      connect: ['https://one.test', 'https://two.test'],
    }
    const panel = {
      id: 'build',
      type: 'pipeline-status',
      pipeline: 'release.yml',
      source: 'ci',
      widget,
    }
    const widgetSettings = {
      readings: JSON.stringify([{ type: panel.type, pipeline: panel.pipeline, source, widget }]),
    }
    const sources = { ci: source }
    const boot = () =>
      createApp({
        config: loadConfig({
          ASSET_PATH: 'https://assets.test',
          ENABLE_PRERELEASE_FEATURES: 'true',
        }),
        boardConfig: boardContractFor(true).boardConfigSchema.parse({
          sources,
          boards: { ops: { panels: [panel] } },
        }),
        widgetSettings,
        credentials: { get: () => 'token' },
        fetcher: async () => Response.json({ workflow_runs: [] }),
        logger: { log: vi.fn() },
      })
    const response = await boot().request('/api/boards/ops', { headers: protocol })
    const binding = (await response.json()).panels[0].readingBinding
    return { sources, widget, boot, binding }
  }

  for (const [name, edit] of [
    [
      'source keys',
      ({ sources }) => {
        const { repo, branch, ...other } = sources.ci
        sources.ci = { ...other, branch, repo }
      },
    ],
    [
      'nested widget settings',
      ({ widget }) => {
        const { title, compact } = widget.config
        widget.config = { compact, title }
      },
    ],
  ] satisfies [string, (page: Awaited<ReturnType<typeof openPage>>) => void][])
    test(
      `reordering ${name} preserves the open page's approval`,
      mint({
        setup: async () => {
          const page = await openPage()
          edit(page)
          return { app: page.boot(), binding: page.binding }
        },
        exercise: ({ app }) => app.request('/api/panel/ops/build', { headers: protocol }),
        verify: (response, { binding }) => {
          expect(binding).toEqual(expect.any(String))
          expect(response.headers.get('x-dashboard-reading')).toBe(binding)
        },
      }),
    )
  test(
    'reordering a connection list still requires an exact grant',
    mint({
      setup: async () => {
        const { widget, boot, binding } = await openPage()
        widget.connect.reverse()
        return { app: boot(), binding }
      },
      exercise: ({ app }) => app.request('/api/panel/ops/build', { headers: protocol }),
      verify: (response, { binding }) => {
        expect(binding).toEqual(expect.any(String))
        expect(response.status).toBe(200)
        expect(response.headers.get('x-dashboard-reading')).toBeNull()
      },
    }),
  )
})

describe('selected build readings', () => {
  test(
    'a duplicate in a reading grant cannot collapse into a valid SHA selection',
    mint({
      setup: () => ({ fields: ['headSha'], approval: ['headSha', 'headSha'] }),
      exercise: ({ fields, approval }) => {
        try {
          detailApp('', fields, approval)
        } catch (error) {
          return error
        }
        throw Error('Accepted a duplicate field')
      },
      verify: (error) => expect(String(error)).toContain('Choose each build field only once'),
    }),
  )
  const headers = protocol
  const commit = 'a'.repeat(40)
  const buildPaths = [
    '/repos/team/app/actions/workflows/42/runs',
    `/repos/team/app/commits/${commit}/check-runs`,
  ]
  function detailApp(
    change = '',
    reading: string | string[] = 'check-progress',
    approvedReading = reading,
  ) {
    const source = {
      type: 'github-actions',
      repo: 'team/app',
      token_env: change.startsWith('public') ? undefined : 'TOKEN',
    }
    const selection = {
      type: 'pipeline-status',
      pipeline: '42',
      source,
      contributors: true,
      github_checks: { names: ['Gradle'] },
      detail_widget: {
        reading,
        module: {
          url: 'https://example.org/checks.js',
          integrity: pin('checks'),
          security_policy: { url: 'https://example.org/policy', integrity: pin('policy') },
        },
      },
    }
    const panel = {
      ...structuredClone(selection),
      id: 'build',
      source: 'ci',
      readingBinding: 'forged',
    }
    if (change === 'module') panel.detail_widget.module.integrity = pin('other')
    if (change === 'projection') panel.detail_widget.reading = 'contributors'
    if (change === 'selection') panel.github_checks.names = ['Test']
    const boardConfig = boardContractFor(true).boardConfigSchema.parse({
      sources: { ci: source },
      boards: { ops: { panels: [panel, { ...panel, id: 'other' }] }, team: { panels: [panel] } },
    })
    const fetcher = vi.fn<typeof fetch>(async (url) =>
      new URL(String(url)).pathname === buildPaths[1]
        ? Response.json({ total_count: 0, check_runs: [] })
        : Response.json({
            workflow_runs: [
              {
                name: 'Build',
                status: 'completed',
                conclusion: 'failure',
                html_url: 'https://github.com/team/app',
                head_sha: commit,
              },
            ],
          }),
    )
    const transfer = {
      integrity: pin(
        JSON.stringify({ widget: selection.detail_widget.module, disclosure: 'full-json' }),
      ),
      endpoint: 'https://example.org/art',
      resource: 'theme',
    }
    const grant = {
      ...selection,
      board: 'ops',
      panel: 'build',
      detail_widget: { ...selection.detail_widget, reading: approvedReading },
    }
    const approvals = [grant]
    if (change === 'multiple')
      approvals.push({ ...grant, panel: 'other' }, { ...grant, board: 'team' })
    const app = createApp({
      boardConfig,
      config: loadConfig({ ASSET_PATH: 'https://assets.test', ENABLE_PRERELEASE_FEATURES: 'true' }),
      widgetSettings: {
        grants: JSON.stringify([{ ...transfer, anonymous: true, board: 'ops', panel: 'build' }]),
        readings: JSON.stringify(
          change === 'public' ? [] : change === 'untargeted' ? [selection] : approvals,
        ),
      },
      credentials: { get: () => 'token' },
      fetcher,
    })
    return { app, fetcher, transfer }
  }
  test(
    'a matching independent request grant cannot open a POST on a reading block',
    mint({
      setup: () => detailApp(),
      exercise: ({ app, transfer }) =>
        app.request('/api/widget/ops/build', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...transfer, embedded: true, body: '{}' }),
        }),
      verify: (response, { fetcher }) => {
        expect(response.status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  for (const source of ['public approved', 'private approved'])
    test(
      `${source} projection receives a binding on both board and poll`,
      mint({
        setup: () => detailApp(source),
        exercise: async ({ app }) => ({
          board: await app.request('/api/boards/ops', { headers }),
          poll: await app.request('/api/panel/ops/build', { headers }),
        }),
        verify: async ({ board, poll }, { fetcher }) => {
          const panel = (await board.json()).panels[0]
          expect(panel.detail_widget.reading).toBe('check-progress')
          expect(panel.readingBinding).toMatch(/^sha256-/)
          expect(board.headers.get('x-dashboard-details')).toBe('2')
          expect(poll.headers.get('x-dashboard-reading')).toBe(panel.readingBinding)
          expect(fetcher.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(
            buildPaths,
          )
        },
      }),
    )
  for (const change of ['module', 'projection', 'selection', 'public', 'untargeted'])
    test(
      `no inherited approval after ${change}`,
      mint({
        setup: () => detailApp(change),
        exercise: async ({ app }) => ({
          board: await app.request('/api/boards/ops', { headers }),
          poll: await app.request('/api/panel/ops/build', { headers }),
        }),
        verify: async ({ board, poll }, { fetcher }) => {
          expect((await board.json()).panels[0].readingBinding).toBeNull()
          expect(poll.headers.get('x-dashboard-reading')).toBeNull()
          expect(fetcher.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual(
            buildPaths,
          )
        },
      }),
    )
  for (const [scope, count] of [
    ['one', 1],
    ['multiple', 3],
  ] as const)
    test(
      `each approved board and panel receives a distinct poll binding with ${scope} grant scope`,
      mint({
        setup: () => detailApp(scope),
        exercise: async ({ app }) =>
          Promise.all(
            ['ops/build', 'ops/other', 'team/build'].map(async (path) =>
              (await app.request(`/api/panel/${path}`, { headers })).headers.get(
                'x-dashboard-reading',
              ),
            ),
          ),
        verify: (bindings) => {
          expect(bindings[0]).toMatch(/^sha256-/)
          expect(bindings.filter(Boolean)).toHaveLength(count)
          expect(new Set(bindings.filter(Boolean)).size).toBe(count)
        },
      }),
    )
  test(
    'an older client receives just the built-in build',
    mint({
      setup: () => detailApp(),
      exercise: async ({ app }) =>
        (
          await app.request('/api/boards/ops', {
            headers: { ...protocol, 'X-Dashboard-Details': '1' },
          })
        ).json(),
      verify: (board) => expect(board.panels[0]).not.toHaveProperty('detail_widget'),
    }),
  )
})
