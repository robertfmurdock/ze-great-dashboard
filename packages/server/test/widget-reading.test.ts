import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { describe, expect, test, vi } from 'vitest'
import { createApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'
import { startup } from '../src/startup.ts'

const pin = (text: string) => `sha256-${createHash('sha256').update(text).digest('base64')}`
const protocol = { 'X-Dashboard-Readings': '1' }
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
  const grant = { type: 'pipeline-status', source, pipeline, ...binding }
  const panel = { id: 'build', type: 'pipeline-status', source: 'ci', pipeline, ...binding }
  if (change === 'public') delete source.token_env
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
  const widgetSettings = { readings: JSON.stringify(grants), grants: '[]' }
  const app = createApp({
    config: loadConfig({ ASSET_PATH: 'https://assets.test', ENABLE_PRERELEASE_FEATURES: 'true' }),
    boardConfig: {
      sources: { ci: source },
      boards: { ops: { panels: [panel, { ...panel, id: 'moved' }] } },
    },
    widgetSettings,
    fetcher,
    credentials: { get: () => 'rotated' },
  })
  return { app, fetcher }
}
describe('widget reading grants', () => {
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
  for (const [change, approved] of [
    ['', true],
    ['code', false],
    ['public', true],
  ] as const)
    test(
      `host polling survives ${change || 'token rotation'} with matching disclosure`,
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
          const auth = new Headers(fetcher.mock.calls[0]?.[1]?.headers).get('authorization')
          expect(auth).toBe(change === 'public' ? null : 'Bearer rotated')
          expect(await response.json()).toMatchObject({ state: 'ok', signal: { name: 'private' } })
          expect(response.headers.get('x-dashboard-reading')).toEqual(
            approved ? expect.any(String) : null,
          )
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
  test(
    'old dashboard cannot forward a new credentialed poll',
    mint({
      setup: () => fixture(),
      exercise: ({ app }) =>
        app.request('/api/panel/ops/build', { headers: { 'x-dashboard-client-version': 'old' } }),
      verify: (response, { fetcher }) => {
        expect(response.status).toBe(409)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'opaque frame cannot read the panel directly',
    mint({
      setup: () => fixture(),
      exercise: ({ app }) => app.request('/api/panel/ops/build', { headers: { origin: 'null' } }),
      verify: (response, { fetcher }) => {
        expect(response.status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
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
