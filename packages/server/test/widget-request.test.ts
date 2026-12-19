import { createHash } from 'node:crypto'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { boardContractFor } from '@ze-great-dashboard/shared'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { deriveValidatedAllowlist } from '../src/allowlist.ts'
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
const provider = 'https://avatars.example.org'
function fixture(imageOrigin?: string) {
  const manifest = JSON.stringify({
    widget: {
      url: 'https://widgets.example.org/feed.js',
      integrity: digest('code'),
      imports: [
        {
          name: 'runtime',
          url: 'https://widgets.example.org/runtime.js',
          integrity: digest('dependency'),
        },
      ],
      security_policy: { url: 'https://widgets.example.org/feed.txt', integrity: digest('policy') },
    },
    images: imageOrigin ? { origins: [imageOrigin], reason: 'Show team avatars by ID' } : undefined,
    disclosure: 'full-json',
  })
  const binding = { integrity: digest(manifest), endpoint, resource: 'checkout' }
  const grant = {
    ...binding,
    credential: 'incidents',
    images_integrity: undefined as string | undefined,
  }
  const panel = { id: 'feed', type: 'widget-request', request_widget: { ...binding, manifest } }
  const boardConfig = {
    sources: {},
    boards: {
      ops: { panels: [panel, { ...panel, id: 'second' }] },
      team: { panels: [panel] },
    },
  }
  const call = {
    ...binding,
    body: JSON.stringify({ query, variables: { service: 'checkout', severity: 'critical' } }),
  }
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
  const post = (path: string, body: unknown = f.call, headers: Record<string, string> = {}) =>
    app.request(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  const send = (body: unknown = f.call, headers: Record<string, string> = {}) =>
    post(route, body, headers)
  const security = () =>
    app.request('/api/boards/ops/security', { headers: { authorization: 'Bearer viewer' } })
  return { send, post, fetcher, log, security, app }
}
describe('request image permissions', () => {
  for (const [origin, enabled, accepted] of [
    [provider, true, true],
    [provider, false, false],
    ['https://*.example.org', true, false],
    [`${provider}/path`, true, false],
  ] as const) {
    test(
      `image origin ${origin} with prerelease=${enabled} has acceptance ${accepted}`,
      mint({
        setup: () => fixture(origin),
        exercise: ({ boardConfig }) =>
          boardContractFor(enabled).boardConfigSchema.safeParse(boardConfig),
        verify: (result) => expect(result.success).toBe(accepted),
      }),
    )
  }
  for (const [name, approval, allowed] of [
    ['approved', fixture(provider).grant.integrity, true],
    ['withheld', undefined, false],
    ['repinned with old approval', fixture('https://old.example.org').grant.integrity, false],
  ] as const) {
    test(
      `fresh frame and Security agree when ${name}`,
      mint({
        setup: () => {
          const f = fixture(provider)
          f.grant.images_integrity = approval
          const { app, security } = server(f, undefined, { protectedBoard: true })
          const { credential, images_integrity, ...binding } = f.grant
          const params = new URLSearchParams({
            isolated: '1',
            origin: 'https://widgets.example.org',
            pin: digest('code'),
            binding: JSON.stringify(binding),
            image: 'https://other.example.org',
          })
          return { app, security, params }
        },
        exercise: async ({ app, security, params }) => ({
          frame: await app.request(`/widget/v2?${params}`),
          details: await (await security()).json(),
        }),
        verify: ({ frame, details }) => {
          expect(frame.status).toBe(200)
          const policy = frame.headers.get('content-security-policy')
          expect(policy?.includes(`img-src ${provider}`)).toBe(allowed)
          expect(policy).not.toContain('other.example.org')
          expect(details.widgetRequests[0].imageOrigins).toEqual(allowed ? [provider] : [])
        },
      }),
    )
  }
})
describe('widget request grant', () => {
  for (const [name, path, status, calls] of [
    ['another panel using the same binding', '/api/widget/ops/second', 200, 1],
    ['another board using the same binding', '/api/widget/team/feed', 200, 1],
    ['unknown board', '/api/widget/unknown/feed', 403, 0],
    ['panel configured only on another board', '/api/widget/team/second', 403, 0],
  ] as const)
    test(
      name,
      mint({
        setup: () => server(),
        exercise: ({ post }) => post(path),
        verify: (response, { fetcher }) => {
          expect(response.status).toBe(status)
          expect(fetcher).toHaveBeenCalledTimes(calls)
        },
      }),
    )

  test(
    'Security reports the approved bindings without the credential',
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
          { panel: 'feed', endpoint, resource: 'checkout', integrity },
          { panel: 'second', endpoint, resource: 'checkout', integrity },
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
    'sends the supplied document and server bearer to the exact endpoint',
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
    ['obsolete operation', { name: 'export' }],
    ['obsolete inputs', { inputs: {} }],
    ['missing body', { body: undefined }],
    ['structured body', { body: {} }],
    ['caller headers', { headers: { Authorization: 'override' } }],
    ['stale package', { integrity: digest('other') }],
    ['stale service', { resource: 'billing' }],
    ['stale endpoint', { endpoint: `${endpoint}/other` }],
    ['oversize', { body: 'x'.repeat(8192) }],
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
    ['endpoint', { endpoint: `${endpoint}/` }],
    ['resource', { resource: 'orders' }],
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
  for (const [part, before, after] of [
    ['dependency query', 'runtime.js', 'runtime.js?k=b&k=a%2Fb'],
    ['policy', digest('policy'), digest('replacement')],
    ['code', digest('code'), digest('replacement')],
    ['dependency', digest('dependency'), digest('replacement')],
    ['mapping', '"runtime"', '"library"'],
    ['relative import', '"name":"runtime",', ''],
  ] as const) {
    test(
      `startup refuses changed ${part} under the original pin`,
      mint({
        setup: () => {
          const f = fixture()
          const binding = f.panel.request_widget
          binding.manifest = binding.manifest.replace(before, after)
          return f
        },
        exercise: ({ boardConfig }) => {
          try {
            deriveValidatedAllowlist(boardConfig)
          } catch (error) {
            return error
          }
          throw Error('Accepted stale pin')
        },
        verify: (error) => expect(String(error)).toContain('Widget manifest integrity mismatch'),
      }),
    )
    test(
      `re-pinned ${part}`,
      mint({
        setup: () => {
          const f = fixture()
          const binding = f.panel.request_widget
          binding.manifest = binding.manifest.replace(before, after)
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
  }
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
  for (const [label, count, accepted] of [
    ['accepts 15 dependencies', 15, true],
    ['refuses 16 dependencies', 16, false],
  ] as const)
    test(
      label,
      mint({
        setup: () => {
          const { boardConfig, panel } = fixture()
          const binding = panel.request_widget
          const manifest = JSON.parse(binding.manifest)
          manifest.widget.imports = Array.from({ length: count }, (_, i) => ({
            name: `module-${i}`,
            url: `https://widgets.example.org/module-${i}.js`,
            integrity: digest(String(i)),
          }))
          binding.manifest = JSON.stringify(manifest)
          binding.integrity = digest(binding.manifest)
          return boardConfig
        },
        exercise: (board) => boardContractFor(true).boardConfigSchema.safeParse(board),
        verify: (result) => expect(result.success).toBe(accepted),
      }),
    )

  for (const [name, extra] of [
    ['fragment', { url: 'https://widgets.example.org/lib.js?v=1#part' }],
    ['credentials', { url: 'https://user@widgets.example.org/lib.js?v=1' }],
    ['noncanonical path', { url: 'https://widgets.example.org/a/../lib.js?v=1' }],
    ['duplicate import name', { name: 'runtime', url: 'https://widgets.example.org/other.js' }],
    ['duplicate module URL', { name: 'other', url: 'https://widgets.example.org/runtime.js' }],
    ['entry alias', { name: 'other', url: 'https://widgets.example.org/feed.js' }],
    [
      'obsolete lazy flag',
      { name: 'other', lazy: true, url: 'https://widgets.example.org/other.js' },
    ],
    ['relative specifier', { name: './other', url: 'https://widgets.example.org/other.js' }],
  ] as const)
    test(
      `refuses ${name}`,
      mint({
        setup: () => {
          const { boardConfig, panel } = fixture()
          const binding = panel.request_widget
          const manifest = JSON.parse(binding.manifest)
          manifest.widget.imports.push({ ...extra, integrity: digest('other') })
          binding.manifest = JSON.stringify(manifest)
          binding.integrity = digest(binding.manifest)
          return { boardConfig }
        },
        exercise: ({ boardConfig }) =>
          boardContractFor(true).boardConfigSchema.safeParse(boardConfig),
        verify: (result) =>
          expect(result.error?.issues[0]?.message).toContain('valid JSON widget manifest'),
      }),
    )

  test(
    'refuses a query on the endpoint',
    mint({
      setup: () => {
        const { panel, boardConfig } = fixture()
        panel.request_widget.endpoint += '?v=1'
        return { boardConfig }
      },
      exercise: ({ boardConfig }) =>
        boardContractFor(true).boardConfigSchema.safeParse(boardConfig),
      verify: (result) => expect(result.error?.issues[0]?.path.at(-1)).toBe('endpoint'),
    }),
  )
  test(
    'refuses a query on the policy',
    mint({
      setup: () => {
        const { panel, boardConfig } = fixture()
        const binding = panel.request_widget
        binding.manifest = binding.manifest.replace('feed.txt', 'feed.txt?v=1')
        binding.integrity = digest(binding.manifest)
        return { boardConfig }
      },
      exercise: ({ boardConfig }) =>
        boardContractFor(true).boardConfigSchema.safeParse(boardConfig),
      verify: (result) =>
        expect(result.error?.issues[0]?.message).toContain('valid JSON widget manifest'),
    }),
  )

  test(
    'only prerelease boards accept a binding with exact entry and dependency queries',
    mint({
      setup: () => {
        const { panel, boardConfig } = fixture()
        const binding = panel.request_widget
        const manifest = JSON.parse(binding.manifest)
        manifest.widget.url += '?v=1'
        manifest.widget.imports[0].url += '?k=b&k=a%2Fb'
        delete manifest.widget.imports[0].name
        binding.manifest = JSON.stringify(manifest)
        binding.integrity = digest(binding.manifest)
        return { boardConfig }
      },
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
    'direct viewer can send unrelated text verbatim with the approved credential',
    mint({
      setup: () => {
        const f = fixture()
        const body = '  { "service": "orders", "action": "change" }  '
        return { ...server(f, undefined, { protectedBoard: true }), call: { ...f.call, body } }
      },
      exercise: ({ send, call }) => send(call, { authorization: 'Bearer viewer' }),
      verify: (response, { fetcher, call }) => {
        expect(response.status).toBe(200)
        const init = fetcher.mock.calls[0]?.[1]
        expect(init?.body).toBe(call.body)
        expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${token}`)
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

describe('widget grant migration', () => {
  for (const field of ['board', 'panel', 'operation'] as const)
    test(
      `rejects the old ${field} restriction instead of silently widening access`,
      mint({
        setup: () => {
          const f = fixture()
          const grant = { ...f.grant, [field]: field === 'board' ? 'ops' : 'feed' }
          return { f, grant }
        },
        exercise: ({ f, grant }) => {
          try {
            server(f, undefined, { grants: [grant] })
          } catch (error) {
            return error
          }
          throw new Error('Accepted obsolete grant')
        },
        verify: (error) => {
          expect(error).toBeInstanceOf(Error)
          expect(String(error)).toContain(field)
        },
      }),
    )
})
