import { createHash } from 'node:crypto'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { boardContractFor } from '@ze-great-dashboard/shared'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { createApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'

const digest = (s: string) => `sha256-${createHash('sha256').update(s).digest('base64')}`
const query =
  'query Incidents($service:String!,$severity:String!){ incidents(service:$service,severity:$severity){id} }'
const result = { data: null, errors: [{ message: 'offline' }], extensions: { id: 12 } }
const endpoint = 'https://api.example.org/graphql'
const route = '/api/widget/ops/feed'
const token = 'private-test-token'
function gate() {
  let resolve: () => void = () => {}
  const promise = new Promise<void>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
function fixture() {
  const manifest = JSON.stringify({
    widget: {
      url: 'https://widgets.example.org/feed.js',
      integrity: digest('code'),
      security_policy: { url: 'https://widgets.example.org/feed.txt', integrity: digest('policy') },
    },
    operations: [
      {
        name: 'incidents',
        method: 'POST',
        body: { query },
        parameters: 'variables',
        resource: 'service',
        inputs: { severity: ['all', 'critical'] },
        disclosure: 'full-json',
      },
      {
        name: 'search',
        method: 'POST',
        body: { format: 'simple' },
        parameters: 'filters',
        resource: 'project',
        inputs: { severity: ['all'] },
        disclosure: 'full-json',
      },
    ],
  })
  const binding = { integrity: digest(manifest), endpoint, resource: 'checkout' }
  const grant = {
    ...binding,
    board: 'ops',
    panel: 'feed',
    operation: 'incidents',
    credential: 'incidents',
  }
  const panel = { id: 'feed', type: 'widget-request', request_widget: { ...binding, manifest } }
  const boardConfig = { sources: {}, boards: { ops: { panels: [panel] } } }
  const call = { ...binding, name: 'incidents', inputs: { severity: 'critical' } }
  return { grant, boardConfig, call, panel }
}
function server(
  f = fixture(),
  fetcher = vi.fn<typeof fetch>(async () => Response.json(result)),
  {
    enabled = true,
    protectedBoard = false,
    grants = [f.grant],
  }: { enabled?: boolean; protectedBoard?: boolean; grants?: (typeof f.grant)[] } = {},
) {
  const log = vi.fn()
  const app = createApp({
    config: loadConfig({
      ASSET_PATH: 'https://assets.test',
      ENABLE_PRERELEASE_FEATURES: String(enabled),
    }),
    boardConfig: protectedBoard
      ? {
          ...f.boardConfig,
          auth: {
            issuer: 'https://issuer.test',
            client_id: 'app',
            audience: 'api',
            authorization: { mode: 'authenticated' },
          },
        }
      : f.boardConfig,
    accessTokenVerifier: async (value) => {
      if (value !== 'viewer') throw new Error()
      return { subject: 'viewer' }
    },
    fetcher,
    logger: { log },
    widgetSettings: {
      grants: JSON.stringify(grants),
      bearers: JSON.stringify({ incidents: token }),
    },
  })
  const send = (body: unknown = f.call, headers: Record<string, string> = {}) =>
    app.request(route, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  const security = () =>
    app.request('/api/boards/ops/security', { headers: { authorization: 'Bearer viewer' } })
  return { send, fetcher, log, security }
}
describe('widget request grant', () => {
  test(
    'Security reports the approved operation without the credential or unapproved search',
    mint({
      setup: () => {
        const f = fixture()
        const { security } = server(f, undefined, { protectedBoard: true })
        return { security, integrity: f.call.integrity }
      },
      exercise: ({ security }) => security(),
      verify: async (response, { integrity }) => {
        const details = await response.json()
        expect(details.widgetRequests).toEqual([
          { panel: 'feed', endpoint, resource: 'checkout', integrity, operation: 'incidents' },
        ])
        expect(JSON.stringify(details)).not.toContain(token)
      },
    }),
  )
  test(
    'authorized viewer can use the grant',
    mint({
      setup: () => server(fixture(), undefined, { protectedBoard: true }),
      exercise: ({ send }) => send(undefined, { authorization: 'Bearer viewer' }),
      verify: async (response, { fetcher }) => {
        expect(await response.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledOnce()
      },
    }),
  )
  test(
    'grant cannot bypass board authentication',
    mint({
      setup: () => server(fixture(), undefined, { protectedBoard: true }),
      exercise: ({ send }) => send(),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(401)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'cross-origin simple POST cannot trigger an exchange',
    mint({
      setup: () => server(),
      exercise: ({ send }) => send(undefined, { 'content-type': 'text/plain' }),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(415)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'sends only the pinned document, structural variables and server bearer',
    mint({
      setup: () => server(),
      exercise: ({ send }) => send(),
      verify: async (response, { fetcher, log }) => {
        expect(response.status).toBe(200)
        expect(JSON.stringify(log.mock.calls)).not.toContain(token)
        expect(response.headers.get('cache-control')).toBe('no-store')
        expect(await response.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledTimes(1)
        const [url, init] = fetcher.mock.calls[0] ?? []
        expect(url).toBe(endpoint)
        expect(init?.method).toBe('POST')
        expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${token}`)
        expect(JSON.parse(String(init?.body))).toEqual({
          query,
          variables: { service: 'checkout', severity: 'critical' },
        })
        expect(init?.redirect).toBe('error')
      },
    }),
  )
})

describe('widget grant refusals', () => {
  for (const count of [0, 2])
    test(
      `denies ${count} matching grants`,
      mint({
        setup: () => {
          const f = fixture()
          return server(f, undefined, { grants: Array.from({ length: count }, () => f.grant) })
        },
        exercise: ({ send }) => send(),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const [label, patch] of [
    ['undeclared operation', { name: 'export' }],
    ['ungranted declared operation', { name: 'search', inputs: { severity: 'all' } }],
    ['fixed override', { inputs: { severity: 'critical', service: 'billing' } }],
    ['extra field', { inputs: { severity: 'critical', url: endpoint } }],
    ['array', { inputs: { severity: ['critical'] } }],
    ['reserved extra key', { inputs: { severity: 'critical', ['__proto__']: 'other' } }],
    ['case', { inputs: { severity: 'Critical' } }],
    ['missing input', { inputs: {} }],
    ['caller headers', { headers: { Authorization: 'override' } }],
    ['stale package', { integrity: digest('other') }],
    ['stale service', { resource: 'billing' }],
    ['stale endpoint', { endpoint: `${endpoint}/other` }],
    ['oversize', { inputs: { severity: 'x'.repeat(8192) } }],
  ] as const)
    test(
      label,
      mint({
        setup: () => {
          const f = fixture()
          return { ...server(f), body: { ...f.call, ...patch } }
        },
        exercise: ({ send, body }) => send(body),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const [label, patch] of [
    ['board', { board: 'Ops' }],
    ['panel', { panel: 'Feed' }],
    ['endpoint', { endpoint: `${endpoint}/` }],
    ['resource', { resource: 'orders' }],
    ['operation', { operation: 'search' }],
    ['credential', { credential: 'missing' }],
    ['package', { integrity: digest('prior') }],
  ] as const)
    test(
      `different grant ${label}`,
      mint({
        setup: () => {
          const f = fixture()
          Object.assign(f.grant, patch)
          return server(f)
        },
        exercise: ({ send }) => send(),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const part of ['policy', 'code'])
    test(
      `re-pinned ${part}`,
      mint({
        setup: () => {
          const f = fixture()
          const binding = f.panel.request_widget
          binding.manifest = binding.manifest.replace(digest(part), digest('replacement'))
          binding.integrity = digest(binding.manifest)
          f.call.integrity = binding.integrity
          return server(f)
        },
        exercise: ({ send }) => send(),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  test(
    'disabled route',
    mint({
      setup: () => server(fixture(), undefined, { enabled: false }),
      exercise: ({ send }) => send(),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(404)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'source cannot borrow the widget credential map',
    mint({
      setup: () => {
        const fetcher = vi.fn<typeof fetch>(async () => Response.json([]))
        const app = createApp({
          config: loadConfig({ ASSET_PATH: 'https://assets.test' }),
          logger: { log: vi.fn() },
          fetcher,
          credentials: { get: () => token },
          boardConfig: {
            sources: {
              ci: { type: 'github-actions', repo: 'org/repo', token_env: 'WIDGET_BEARERS' },
            },
            boards: {
              ops: {
                panels: [
                  { id: 'build', type: 'pipeline-status', source: 'ci', pipeline: 'ci.yml' },
                ],
              },
            },
          },
        })
        return { app, fetcher }
      },
      exercise: ({ app }) => app.request('/api/panel/ops/build'),
      verify: async (response, { fetcher }) => {
        expect(await response.json()).toMatchObject({ state: 'error' })
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
})

describe('widget request admission', () => {
  test(
    'only prerelease boards accept the binding',
    mint({
      setup: () => fixture(),
      exercise: ({ boardConfig }) =>
        [false, true].map(
          (enabled) => boardContractFor(enabled).boardConfigSchema.safeParse(boardConfig).success,
        ),
      verify: (outcomes) => {
        expect(outcomes).toEqual([false, true])
      },
    }),
  )
  test(
    'ordinary JSON uses author-defined field names',
    mint({
      setup: () => {
        const f = fixture()
        f.call.name = f.grant.operation = 'search'
        f.call.inputs.severity = 'all'
        return server(f)
      },
      exercise: ({ send }) => send(),
      verify: async (response, { fetcher }) => {
        expect(response.status).toBe(200)
        expect(JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body))).toEqual({
          format: 'simple',
          filters: { project: 'checkout', severity: 'all' },
        })
      },
    }),
  )
})
describe('widget transport bounds', () => {
  afterEach(() => vi.useRealTimers())
  for (const [name, response] of [
    ['redirect', () => Response.redirect('https://elsewhere.test')],
    ['oversize', () => Response.json('x'.repeat(256 * 1024))],
    ['invalid JSON', () => new Response('private diagnostics')],
    ['upstream denied', () => new Response(token, { status: 403 })],
  ] as const)
    test(
      name,
      mint({
        setup: () =>
          server(
            fixture(),
            vi.fn<typeof fetch>(async () => response()),
          ),
        exercise: ({ send }) => send(),
        verify: async (response, { fetcher }) => {
          expect(response.status).toBe(200)
          expect(await response.json()).toEqual({ state: 'error', reason: 'unavailable' })
          expect(fetcher).toHaveBeenCalledTimes(1)
        },
      }),
    )
  test(
    'timeout aborts the pending request',
    mint({
      setup: async () => {
        vi.useFakeTimers()
        const started = gate()
        const fetcher = vi.fn<typeof fetch>(
          (_, init) =>
            new Promise((resolve, reject) => {
              setTimeout(() => resolve(Response.json(result)), 5000)
              init?.signal?.addEventListener('abort', () => reject(new Error(token)))
              started.resolve()
            }),
        )
        const pending = server(fixture(), fetcher).send()
        await started.promise
        return { pending, fetcher }
      },
      exercise: async ({ pending }) => {
        await vi.advanceTimersByTimeAsync(5000)
        return pending
      },
      verify: async (response, { fetcher }) => {
        expect(fetcher.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
        expect(await response.json()).toEqual({ state: 'error', reason: 'unavailable' })
      },
    }),
  )
  test(
    'rejects the fifth concurrent call and admits a retry after completion',
    mint({
      setup: async () => {
        const hold = gate()
        const full = gate()
        let count = 0
        const fetcher = vi.fn<typeof fetch>(async () => {
          if (++count === 4) full.resolve()
          if (count <= 4) await hold.promise
          return Response.json(result)
        })
        const { send } = server(fixture(), fetcher)
        const pending = Promise.all(Array.from({ length: 4 }, () => send()))
        await full.promise
        return { send, hold, pending, fetcher }
      },
      exercise: async ({ send, hold, pending }) => {
        const busy = await send()
        hold.resolve()
        await pending
        return { busy, retry: await send() }
      },
      verify: async ({ busy, retry }, { fetcher }) => {
        expect(await busy.json()).toEqual({ state: 'error', reason: 'busy' })
        expect(await retry.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledTimes(5)
      },
    }),
  )
  test(
    'rolling minute budget recovers',
    mint({
      setup: async () => {
        vi.useFakeTimers()
        const s = server()
        for (let i = 0; i < 60; i++) await s.send()
        return s
      },
      exercise: async ({ send }) => {
        const busy = await send()
        vi.advanceTimersByTime(60000)
        return { busy, retry: await send() }
      },
      verify: async ({ busy, retry }, { fetcher }) => {
        expect(await busy.json()).toEqual({ state: 'error', reason: 'busy' })
        expect(await retry.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledTimes(61)
      },
    }),
  )
})
