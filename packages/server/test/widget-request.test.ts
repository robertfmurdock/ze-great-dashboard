import { createHash } from 'node:crypto'
import { mint } from '@continuous-excellence/testmints-js/vitest'
import { type BoardConfig, boardContractFor } from '@ze-great-dashboard/shared'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { previewFetcher } from '../../../examples/widget-test/fixture.mjs'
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
  return requestFixture(manifest)
}

function requestFixture(manifest: string, page_origin?: string) {
  const binding = { integrity: digest(manifest), endpoint, resource: 'checkout' }
  const grant = {
    ...binding,
    credential: 'incidents',
    page_origin,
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
  f: Omit<ReturnType<typeof fixture>, 'boardConfig'> & { boardConfig: BoardConfig } = fixture(),
  fetcher = vi.fn<typeof fetch>(async () => Response.json(result)),
  {
    enabled = true,
    protectedBoard = false,
    grants = [f.grant],
    readings = [],
  }: { enabled?: boolean; protectedBoard?: boolean; grants?: unknown[]; readings?: unknown[] } = {},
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
      if (value === 'outsider') {
        throw Object.assign(new Error(), { name: 'AccessDeniedError' })
      }
      if (value !== 'viewer') throw new Error()
      return { subject: 'viewer' }
    },
    fetcher,
    logger: { log },
    widgetSettings: {
      grants: JSON.stringify(grants),
      readings: JSON.stringify(readings),
      bearers: JSON.stringify({ incidents: token, also: token }),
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
function anonymousGrant(f: ReturnType<typeof fixture>) {
  const { credential, ...binding } = f.grant
  return { ...binding, anonymous: true }
}

describe('anonymous widget request', () => {
  test(
    'forwards only the supplied body and JSON headers for an admitted viewer',
    mint({
      setup: () => {
        const f = fixture()
        return {
          ...server(f, undefined, { protectedBoard: true, grants: [anonymousGrant(f)] }),
          call: f.call,
        }
      },
      exercise: ({ send, call }) =>
        send(call, { authorization: 'Bearer viewer', cookie: 'session=private' }),
      verify: async (response, { fetcher, call }) => {
        expect(await response.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledExactlyOnceWith(
          endpoint,
          expect.objectContaining({
            method: 'POST',
            body: call.body,
            redirect: 'error',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
          }),
        )
      },
    }),
  )
  test(
    'Security identifies anonymous access',
    mint({
      setup: () => {
        const f = fixture()
        return server(f, undefined, { protectedBoard: true, grants: [anonymousGrant(f)] })
      },
      exercise: ({ security }) => security(),
      verify: async (response) => {
        expect((await response.json()).widgetRequests[0]).toMatchObject({
          endpoint,
          anonymous: true,
        })
      },
    }),
  )
  for (const [name, change] of [
    ['package', { integrity: digest('other') }],
    ['destination', { endpoint: `${endpoint}/other` }],
    ['resource', { resource: 'Checkout' }],
    ['caller-selected access', { anonymous: true }],
  ] as const)
    test(
      `refuses a direct change to ${name}`,
      mint({
        setup: () => {
          const f = fixture()
          return {
            ...server(f, undefined, { grants: [anonymousGrant(f)] }),
            call: { ...f.call, ...change },
          }
        },
        exercise: ({ send, call }) => send(call),
        verify: (response, { fetcher }) => {
          expect(response.status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const [name, grants] of [
    ['missing bearer', [{ ...fixture().grant, credential: 'removed' }]],
    ['conflicting approvals', [anonymousGrant(fixture()), fixture().grant]],
    ['duplicate approvals', [anonymousGrant(fixture()), anonymousGrant(fixture())]],
  ] as const)
    test(
      `denies ${name}`,
      mint({
        setup: () => server(fixture(), undefined, { grants: [...grants] }),
        exercise: ({ send }) => send(),
        verify: (response, { fetcher }) => {
          expect(response.status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const [name, change] of [
    ['omitted access', { credential: undefined }],
    ['empty credential', { credential: '' }],
    ['mixed access', { anonymous: true }],
    ['false anonymous flag', { credential: undefined, anonymous: false }],
  ] as const)
    test(
      `rejects ${name}`,
      mint({
        setup: () => fixture(),
        exercise: (f) => {
          try {
            server(f, undefined, { grants: [{ ...f.grant, ...change }] })
          } catch (error) {
            return error
          }
          throw Error('Accepted invalid grant')
        },
        verify: (error) => expect(error).toMatchObject({ name: 'ZodError' }),
      }),
    )
})

describe('widget frame script origins', () => {
  for (const [count, status] of [
    [17, 200],
    [18, 400],
  ] as const)
    test(
      `isolated frame returns ${status} for ${count} script origins`,
      mint({
        setup: () => {
          const params = new URLSearchParams({ isolated: '1', pin: digest('code') })
          for (let i = 0; i < count; i++) params.append('origin', `https://m${i}.example.org`)
          return { app: server().app, params }
        },
        exercise: ({ app, params }) => app.request(`/widget/v2?${params}`),
        verify: (response) => expect(response.status).toBe(status),
      }),
    )
})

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
        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledOnce()
      },
    }),
  )
  test(
    'verifier denial prevents a bearer-backed request',
    mint({
      setup: () => server(fixture(), undefined, { protectedBoard: true }),
      exercise: ({ send }) => send(undefined, { authorization: 'Bearer outsider' }),
      verify: (response, { fetcher }) => {
        expect(response.status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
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
    ['mapping', '"runtime"', '"@team/runtime/client"'],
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
  test(
    'a viewer body naming another panel reaches the approved endpoint verbatim with its credential',
    mint({
      setup: () => {
        const f = fixture()
        const body = '  { "panel": "second", "service": "orders", "action": "change" }  '
        const second = { ...f.grant, endpoint: 'https://other.example.org/graphql' }
        const panels = f.boardConfig.boards.ops.panels
        panels[1] = {
          ...f.panel,
          id: 'second',
          request_widget: { ...f.panel.request_widget, endpoint: second.endpoint },
        }
        return {
          ...server(f, undefined, { protectedBoard: true, grants: [f.grant, second] }),
          call: { ...f.call, body },
        }
      },
      exercise: ({ send, call }) => send(call, { authorization: 'Bearer viewer' }),
      verify: (response, { fetcher, call }) => {
        expect(response.status).toBe(200)
        expect(fetcher).toHaveBeenCalledExactlyOnceWith(
          call.endpoint,
          expect.objectContaining({ body: call.body }),
        )
        const init = fetcher.mock.calls[0]?.[1]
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
    'the proxy aborts a stalled preview reply at five seconds',
    mint({
      setup: async () => {
        vi.useFakeTimers()
        const respond = vi.fn(() => new Promise(() => {}))
        const onFailure = vi.fn()
        const fetcher = vi.fn<typeof fetch>(previewFetcher(endpoint, token, respond, onFailure))
        const pending = server(fixture(), fetcher).send()
        await vi.advanceTimersByTimeAsync(4999)
        const signal = fetcher.mock.calls[0]?.[1]?.signal
        const beforeDeadline = {
          callback: respond.mock.settledResults[0]?.type,
          transport: fetcher.mock.settledResults[0]?.type,
          aborted: signal?.aborted,
        }
        return { pending, fetcher, signal, onFailure, beforeDeadline }
      },
      exercise: () => vi.advanceTimersByTimeAsync(1),
      verify: async (_, { pending, fetcher, signal, onFailure, beforeDeadline }) => {
        expect(beforeDeadline).toEqual({
          callback: 'incomplete',
          transport: 'incomplete',
          aborted: false,
        })
        expect(signal?.aborted).toBe(true)
        expect(fetcher.mock.settledResults[0]?.type).toBe('rejected')
        expect(onFailure).not.toHaveBeenCalled()
        const response = await pending
        expect(response.status).toBe(200)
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

const publisher = 'https://pages.example.org'
function pageRelease(version = 'v1') {
  return {
    mode: 'page',
    url: `${publisher}/${version}.html`,
    integrity: digest(version),
    security_policy: { url: `${publisher}/policy`, integrity: digest('policy') },
  }
}

function pageFixture(widget: Record<string, unknown> = pageRelease()) {
  return requestFixture(JSON.stringify({ widget, disclosure: 'full-json' }), publisher)
}

describe('publisher page authority', () => {
  const viewer = { authorization: 'Bearer viewer' }
  test(
    'authorized viewer submits a custom body directly',
    mint({
      setup: () => {
        const f = pageFixture()
        const call = { ...f.call, body: '{"custom":"submitted by viewer"}' }
        return { ...server(f, undefined, { protectedBoard: true }), call }
      },
      exercise: ({ send, call }) => send(call, viewer),
      verify: async (response, { fetcher, call }) => {
        expect(await response.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledExactlyOnceWith(
          call.endpoint,
          expect.objectContaining({ body: call.body }),
        )
      },
    }),
  )
  for (const [name, change] of [
    ['mode', { mode: undefined }],
    ['publisher', { url: 'https://other.test/v1.html' }],
    ['URL', { url: `${publisher}/other.html` }],
    ['HTML', { integrity: digest('other') }],
    ['policy', { security_policy: { url: `${publisher}/policy`, integrity: digest('other') } }],
  ] as const)
    test(
      `refuses a re-pinned change to ${name}`,
      mint({
        setup: () => {
          const original = pageFixture()
          const replacement = pageFixture({ ...pageRelease(), ...change })
          return server(replacement, undefined, { grants: [original.grant] })
        },
        exercise: ({ send }) => send(),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const [name, grant, call] of [
    ['missing publisher', { page_origin: undefined }, {}],
    ['old tab', {}, { integrity: pageFixture(pageRelease('old')).call.integrity }],
    ['endpoint', {}, { endpoint: `${endpoint}/other` }],
    ['resource', {}, { resource: 'orders' }],
  ] as const)
    test(
      `refuses ${name}`,
      mint({
        setup: () => {
          const f = pageFixture()
          return {
            ...server(f, undefined, { grants: [{ ...f.grant, ...grant }] }),
            body: { ...f.call, ...call },
          }
        },
        exercise: ({ send, body }) => send(body),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  const page = pageFixture()
  const grant = page.grant
  test(
    'a publisher page cannot opt into shared reads',
    mint({
      setup: () => ({ ...grant, share_reads: true }),
      exercise: (approval) => () => server(page, undefined, { grants: [approval] }),
      verify: (create) => expect(create).toThrow('Only request modules can share reads'),
    }),
  )
  for (const [name, grants] of [
    ['withdrawn', []],
    ['duplicate', [grant, grant]],
    ['conflicting', [grant, { ...grant, credential: 'missing' }]],
    ['wrong origin', [{ ...grant, page_origin: 'https://other.test' }]],
    ['wrong pin', [{ ...grant, integrity: digest('other') }]],
    ['wrong endpoint', [{ ...grant, endpoint: `${endpoint}/other` }]],
    ['wrong resource', [{ ...grant, resource: 'orders' }]],
  ] as const) {
    test(
      `${name} grant withholds page approval`,
      mint({
        setup: () => server(page, undefined, { grants: [...grants] }),
        exercise: ({ app }) => app.request('/api/boards/ops'),
        verify: async (response) => {
          const { panels } = await response.json()
          expect(panels[0].request_widget.pageApproved).not.toBe(true)
        },
      }),
    )
    test(
      `${name} grant blocks an open tab`,
      mint({
        setup: () => server(page, undefined, { grants: [...grants] }),
        exercise: ({ send }) => send(),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  }
  for (const credential of ['missing', 'constructor']) {
    test(
      `denies direct page POST without own bearer ${credential}`,
      mint({
        setup: () =>
          server(page, undefined, { protectedBoard: true, grants: [{ ...grant, credential }] }),
        exercise: ({ send }) => send(page.call, viewer),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  }
  test(
    'Security omits data access for a page without its bearer',
    mint({
      setup: () =>
        server(page, undefined, {
          protectedBoard: true,
          grants: [{ ...grant, credential: 'missing' }],
        }),
      exercise: ({ security }) => security(),
      verify: async (response) => {
        expect((await response.json()).widgetRequests).toEqual([])
      },
    }),
  )
  test(
    'rejects an anonymous viewer',
    mint({
      setup: () => server(pageFixture(), undefined, { protectedBoard: true }),
      exercise: ({ send }) => send(),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(401)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
})

describe('display-only authority', () => {
  function lobby({
    change,
    withdraw = false,
    bearer = true,
    duplicate = false,
  }: {
    change?: {
      integrity?: string | undefined
      url?: string
      policy_url?: string | undefined
      credential?: string
    }
    withdraw?: boolean
    bearer?: boolean
    duplicate?: boolean
  } = {}) {
    const request = pageFixture()
    const { url, integrity, security_policy } = pageRelease()
    const display = { id: 'weather', type: 'publisher-page', page: { url } }
    const grant = { display_only: true, url, integrity, policy_url: security_policy.url, ...change }
    const fetcher = vi.fn<typeof fetch>(async () => Response.json(result))
    const app = createApp({
      config: loadConfig({ ASSET_PATH: 'https://assets.test', ENABLE_PRERELEASE_FEATURES: 'true' }),
      boardConfig: { sources: {}, boards: { ops: { panels: [display, request.panel] } } },
      widgetSettings: {
        grants: JSON.stringify([
          request.grant,
          ...(withdraw ? [] : [grant]),
          ...(duplicate ? [{ ...grant, integrity: undefined }] : []),
        ]),
        bearers: bearer ? JSON.stringify({ incidents: token }) : undefined,
      },
      fetcher,
    })
    return { app, fetcher, call: request.call, grant }
  }
  for (const [name, change, path] of [
    ['malformed HTML pin', { integrity: 'not-a-pin' }, [1, 'integrity']],
    ['missing policy', { policy_url: undefined }, [1]],
    ['insecure policy', { policy_url: 'http://pages.example.org/policy' }, [1, 'policy_url']],
    ['credential on a display', { credential: 'incidents' }, [1]],
  ] as const)
    test(
      `rejects ${name} at startup`,
      mint({
        setup: () => ({ change }),
        exercise: (settings) => {
          try {
            lobby(settings)
          } catch (error) {
            return error
          }
          throw new Error('accepted invalid grant')
        },
        verify: (error) =>
          expect(error).toMatchObject({
            issues: expect.arrayContaining([expect.objectContaining({ path })]),
          }),
      }),
    )
  for (const [name, settings, display, request] of [
    ['independent approvals', {}, true, true],
    ['unpinned display', { change: { integrity: undefined } }, true, true],
    ['changed path', { change: { url: `${publisher}/v2.html` } }, false, true],
    ['changed query', { change: { url: `${publisher}/v1.html?x=1` } }, false, true],
    ['changed origin', { change: { url: 'https://elsewhere.example.org/v1.html' } }, false, true],
    ['withdrawal', { withdraw: true }, false, true],
    ['duplicate', { duplicate: true }, false, true],
    ['missing bearer', { bearer: false }, true, true],
  ] as const)
    test(
      name,
      mint({
        setup: () => lobby(settings),
        exercise: ({ app }) => app.request('/api/boards/ops'),
        verify: async (response, { grant }) => {
          const { panels } = await response.json()
          expect(panels[0].page.approval).toEqual(display ? grant : undefined)
          expect(panels[1].request_widget.pageApproved === true).toBe(request)
        },
      }),
    )
  for (const [name, id, status, calls] of [
    ['request', 'feed', 200, 1],
    ['display', 'weather', 403, 0],
  ] as const)
    test(
      `${name} route with the same credentialed body`,
      mint({
        setup: () => lobby(),
        exercise: ({ app, call }) =>
          app.request(`/api/widget/ops/${id}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(call),
          }),
        verify: (response, { fetcher }) => {
          expect(response.status).toBe(status)
          expect(fetcher).toHaveBeenCalledTimes(calls)
        },
      }),
    )
})

describe('request inside a build', () => {
  const viewer = { authorization: 'Bearer viewer' }
  const embeddedHeaders = { ...viewer, 'X-Dashboard-Request-Details': '2' }
  function build({
    change = {},
    anonymous = false,
    enabled = true,
    extra = [],
  }: {
    change?: Record<string, unknown>
    anonymous?: boolean
    enabled?: boolean
    extra?: unknown[]
  } = {}) {
    const f = fixture(provider)
    const source = { type: 'github-actions', repo: 'team/project' }
    const native = { type: 'pipeline-status', source: 'ci', pipeline: '42' }
    const detail_widget = { label: 'Incidents', request: f.panel.request_widget }
    const buildPanel = { ...native, id: 'feed', detail_widget }
    const config = {
      sources: { ci: source },
      boards: {
        ops: {
          panels: [buildPanel, { ...buildPanel, id: 'feed-2' }, { ...native, id: 'ordinary' }],
        },
        team: { panels: [buildPanel] },
      },
    }
    const approved = anonymous ? anonymousGrant(f) : f.grant
    const grants = [
      { ...approved, images_integrity: f.grant.integrity, board: 'ops', panel: 'feed', ...change },
      ...extra,
    ]
    const boardConfig = boardContractFor(true).boardConfigSchema.parse(config)
    const call = { ...f.call, embedded: true }
    const app = server({ ...f, call, boardConfig }, undefined, {
      enabled,
      protectedBoard: true,
      grants,
    })
    return { ...app, standaloneCall: f.call, detail_widget, boardConfig }
  }
  test(
    'sends a build widget request through its dedicated bearer grant',
    mint({
      setup: () => build(),
      exercise: ({ send }) => send(undefined, viewer),
      verify: async (response, { fetcher, standaloneCall }) => {
        expect(await response.json()).toEqual({ state: 'received', result })
        expect(fetcher).toHaveBeenCalledExactlyOnceWith(
          endpoint,
          expect.objectContaining({
            body: standaloneCall.body,
            headers: expect.objectContaining({ authorization: `Bearer ${token}` }),
          }),
        )
      },
    }),
  )
  test(
    'anonymous build request carries no bearer',
    mint({
      setup: () => build({ anonymous: true }),
      exercise: ({ send }) => send(undefined, viewer),
      verify: async (response, { fetcher }) => {
        expect(response.status).toBe(200)
        expect(fetcher).toHaveBeenCalledExactlyOnceWith(
          endpoint,
          expect.objectContaining({ body: fixture().call.body }),
        )
        expect(fetcher.mock.calls[0]?.[1]?.headers).not.toHaveProperty('authorization')
      },
    }),
  )
  test(
    'board and disclosure show only the independent binding and approved images',
    mint({
      setup: () => build(),
      exercise: async ({ app, security }) => ({
        board: await app.request('/api/boards/ops', { headers: embeddedHeaders }),
        disclosure: await security(),
      }),
      verify: async ({ board, disclosure }, { detail_widget, standaloneCall }) => {
        const [panel, copy] = (await board.json()).panels
        expect(panel.detail_widget).toEqual({
          ...detail_widget,
          approved: expect.stringMatching(/^sha256-/),
        })
        expect(copy.detail_widget.approved).toBe(false)
        expect(panel.readingBinding).toBeUndefined()
        expect(board.headers.get('x-dashboard-request-details')).toBe('2')
        expect((await disclosure.json()).widgetRequests).toEqual([
          {
            panel: 'feed',
            resource: standaloneCall.resource,
            endpoint,
            integrity: standaloneCall.integrity,
            imageOrigins: [provider],
          },
        ])
      },
    }),
  )
  test(
    'the second approved panel receives its own request authority without image access',
    mint({
      setup: async () => {
        const { app, post, fetcher, standaloneCall } = build({
          extra: [{ ...fixture(provider).grant, board: 'ops', panel: 'feed-2' }],
        })
        const board = await (
          await app.request('/api/boards/ops', { headers: embeddedHeaders })
        ).json()
        const { body, ...binding } = standaloneCall
        function frame(approved?: string) {
          const params = new URLSearchParams({
            isolated: '1',
            origin: 'https://widgets.example.org',
            pin: digest('code'),
            binding: JSON.stringify({ ...binding, approved }),
          })
          return app.request(`/widget/v2?${params}`)
        }
        return {
          frame,
          post,
          fetcher,
          first: board.panels[0].detail_widget.approved,
          second: board.panels[1].detail_widget.approved,
        }
      },
      exercise: async ({ frame, post, first, second }) => ({
        response: await post('/api/widget/ops/feed-2', undefined, viewer),
        approved: await frame(first),
        restricted: await frame(second),
        standalone: await frame(),
      }),
      verify: ({ response, approved, restricted, standalone }, { fetcher, first, second }) => {
        expect(response.status).toBe(200)
        expect(fetcher).toHaveBeenCalledTimes(1)
        expect(second).toMatch(/^sha256-/)
        expect(second).not.toBe(first)
        expect(approved.headers.get('content-security-policy')).toContain(`img-src ${provider}`)
        for (const other of [restricted, standalone])
          expect(other.headers.get('content-security-policy')).not.toContain(provider)
      },
    }),
  )
  test(
    'a build grant cannot authorize a standalone widget on the same route',
    mint({
      setup: () => {
        const f = fixture(provider)
        return server(f, undefined, { grants: [{ ...f.grant, board: 'ops', panel: 'feed' }] })
      },
      exercise: ({ send }) => send(),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'an old standalone tab cannot use a build grant after the panel type changes',
    mint({
      setup: () => build(),
      exercise: ({ send, standaloneCall }) => send(standaloneCall, viewer),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'an old build tab cannot use a standalone grant after the panel type changes',
    mint({
      setup: () => {
        const f = fixture(provider)
        return { ...server(f), call: f.call }
      },
      exercise: ({ send, call }) => send({ ...call, embedded: true }),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'disabled build request cannot call upstream',
    mint({
      setup: () => build({ enabled: false }),
      exercise: ({ send }) => send(undefined, viewer),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(404)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'checks the nested manifest pin before startup',
    mint({
      setup: () => {
        const { boardConfig } = build()
        const detail = boardConfig.boards.ops?.panels[0]?.detail_widget
        if (!detail || !('request' in detail)) throw Error('Expected request')
        detail.request.manifest += ' '
        return boardConfig
      },
      exercise: (config) => {
        try {
          return deriveValidatedAllowlist(config)
        } catch (error) {
          return error
        }
      },
      verify: (error) => expect(String(error)).toContain('Widget manifest integrity mismatch'),
    }),
  )
  test(
    'older clients get the built-in panel alone',
    mint({
      setup: () => build(),
      exercise: ({ app }) =>
        app.request('/api/boards/ops', {
          headers: { ...viewer, 'x-dashboard-request-details': '1', 'x-dashboard-readings': '1' },
        }),
      verify: async (response) =>
        expect((await response.json()).panels[0].detail_widget).toBeUndefined(),
    }),
  )
  for (const [label, patch, path, auth] of [
    ['copy to another board', {}, '/api/widget/team/feed', viewer],
    ['copy to another panel', {}, '/api/widget/ops/feed-2', viewer],
    ['board case change', { board: 'Ops' }, route, viewer],
    ['panel case change', { panel: 'Feed' }, route, viewer],
    ['untargeted grant', { board: undefined, panel: undefined }, route, viewer],
    ['changed package', { integrity: digest('other') }, route, viewer],
    ['changed endpoint', { endpoint: `${endpoint}/other` }, route, viewer],
    ['changed resource', { resource: 'other' }, route, viewer],
    ['missing bearer', { credential: 'removed' }, route, viewer],
    ['wrong audience', {}, route, { authorization: 'Bearer outsider' }],
    ['native pipeline', {}, '/api/widget/ops/ordinary', viewer],
  ] as const)
    test(
      `denies ${label}`,
      mint({
        setup: () => build({ change: patch }),
        exercise: ({ post }) => post(path, undefined, auth),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
})

describe('crew artwork transfer', () => {
  const viewer = { authorization: 'Bearer viewer' }
  const headers = {
    ...viewer,
    'x-dashboard-request-details': '2',
    'x-dashboard-transfer': '1',
    'x-dashboard-watch': '1',
  }
  const source = { type: 'github-actions', repo: 'team/app', branch: 'main' }
  const transfer = { projection: 'contributors-v1', source, pipeline: '42' }
  const target = { board: 'ops', panel: 'feed' }
  const widget = {
    url: 'https://widgets.example.org/crew.mjs',
    integrity: digest('crew module'),
    security_policy: {
      url: 'https://widgets.example.org/crew.txt',
      integrity: digest('crew policy'),
    },
  }
  const f = requestFixture(JSON.stringify({ widget, disclosure: 'full-json' }))
  const grant = { ...f.grant, ...target, transfer }
  const body = JSON.stringify({ name: 'Alex' })
  const call = { ...f.call, body, embedded: true }
  const head_sha = 'a'.repeat(40)
  const run = {
    id: 1,
    name: 'Build',
    status: 'completed',
    conclusion: 'success',
    html_url: 'https://github.com/team/app',
    head_sha,
    head_commit: { id: head_sha, author: { name: 'Alex' }, message: 'Build' },
  }
  function crew({
    grants = [grant],
    readings = [],
    enabled = true,
    branch = 'main',
    independent = false,
    projection = 'contributors-v1',
    otherBranch = branch,
    contributors = true,
    request = f.panel.request_widget,
  }: {
    grants?: unknown[]
    readings?: unknown[]
    enabled?: boolean
    branch?: string
    independent?: boolean
    projection?: string | readonly string[]
    otherBranch?: string
    contributors?: boolean
    request?: typeof f.panel.request_widget
  } = {}) {
    const detail = {
      label: 'Crew',
      request,
      transfer: independent ? undefined : projection,
    }
    const panel = {
      id: 'feed',
      type: 'pipeline-status',
      source: 'ci',
      pipeline: '42',
      contributors,
      detail_widget: detail,
    }
    const boardConfig = boardContractFor(true).boardConfigSchema.parse({
      sources: { ci: { ...source, branch }, other: { ...source, branch: otherBranch } },
      boards: { ops: { panels: [panel, { ...panel, id: 'other', source: 'other' }] } },
    })
    const fetcher = vi.fn<typeof fetch>(async (url) =>
      String(url) === endpoint ? Response.json(result) : Response.json({ workflow_runs: [run] }),
    )
    const s = server({ ...f, boardConfig }, fetcher, {
      enabled,
      grants,
      readings,
      protectedBoard: true,
    })
    const board = () => s.app.request('/api/boards/ops', { headers })
    const poll = () =>
      s.app.request(
        contributors ? '/api/panel/ops/feed?contributors=names' : '/api/panel/ops/feed',
        { headers },
      )
    return { ...s, board, poll }
  }
  async function currentApproval() {
    const response = await crew().board()
    return (await response.json()).panels[0].detail_widget.approved
  }
  async function subscriptions(otherBranch = 'main', shareOther = true) {
    const shared = { ...grant, share_reads: true }
    const other = {
      ...grant,
      panel: 'other',
      transfer: { ...transfer, source: { ...source, branch: otherBranch } },
      share_reads: shareOther ? true : undefined,
    }
    const dashboard = crew({ grants: [shared, other], otherBranch })
    const board = await (await dashboard.board()).json()
    const [feed, sibling] = board.panels
    return {
      ...dashboard,
      feed: { ...call, transfer: feed.detail_widget.approved },
      sibling: { ...call, transfer: sibling.detail_widget.approved },
      group: board.watchGroups.feed,
      otherGroup: board.watchGroups.other,
    }
  }
  const siblingRoute = '/api/widget/ops/other'
  const artwork = fixture(provider)
  async function withArtwork(images_integrity?: string) {
    const dashboard = crew({
      request: artwork.panel.request_widget,
      grants: [{ ...artwork.grant, ...target, transfer, images_integrity }],
    })
    const [panel] = (await (await dashboard.board()).json()).panels
    const { body, ...binding } = artwork.call
    const approval = panel.detail_widget.approved
    const params = new URLSearchParams({
      isolated: '1',
      origin: 'https://widgets.example.org',
      pin: digest('code'),
      binding: JSON.stringify({ ...binding, approved: approval }),
    })
    return { ...dashboard, params, lookup: { ...call, ...binding, transfer: approval } }
  }
  test(
    'a sibling cannot borrow the image-approved transfer',
    mint({
      setup: () => withArtwork(artwork.grant.integrity),
      exercise: ({ post, lookup }) => post(siblingRoute, lookup, viewer),
      verify: (response, { fetcher }) => {
        expect(response.status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  for (const [label, pin, approved] of [
    ['current', artwork.grant.integrity, [provider]],
    ['absent', undefined, []],
    ['stale', grant.integrity, []],
  ] as const)
    test(
      `names transfer keeps its own service when image approval is ${label}`,
      mint({
        setup: () => withArtwork(pin),
        exercise: async ({ app, send, params, lookup }) => {
          const reply = await send(lookup, viewer)
          const frame = await app.request(`/widget/v2?${params}`)
          const details = await app.request('/api/boards/ops/security', { headers })
          return { reply, frame, details }
        },
        verify: async ({ reply, frame, details }, { fetcher }) => {
          expect(await reply.json()).toEqual({ state: 'received', result })
          expect(fetcher).toHaveBeenCalledOnce()
          expect(frame.status).toBe(200)
          const policy = frame.headers.get('content-security-policy')
          expect(
            policy?.split('; ').filter((directive) => directive.startsWith('img-src')),
          ).toEqual(approved.map((origin) => `img-src ${origin}`))
          expect((await details.json()).widgetRequests).toMatchObject([
            { panel: 'feed', imageOrigins: approved },
          ])
        },
      }),
    )
  test(
    'two names transfers share a schedule while each initiator needs its own transfer approval',
    mint({
      setup: () => subscriptions(),
      exercise: async ({ post, send, feed, sibling, group }) => ({
        first: await send({ ...feed, watch: group }, viewer),
        second: await post(siblingRoute, { ...sibling, watch: group }, viewer),
        borrowed: await post(siblingRoute, { ...feed, watch: group }, viewer),
      }),
      verify: async ({ first, second, borrowed }, { group, otherGroup, fetcher }) => {
        expect(group).toMatch(/^sha256-/)
        expect(otherGroup).toBe(group)
        for (const response of [first, second])
          expect(await response.json()).toEqual({ state: 'received', result, watch: group })
        expect(borrowed.status).toBe(403)
        expect(fetcher).toHaveBeenCalledTimes(2)
      },
    }),
  )
  for (const [change, branch, share] of [
    ['a sibling branch change', 'release', true],
    ['withdrawal of sibling sharing', 'main', false],
  ] as const)
    test(
      `both hosts lose their old schedule after ${change} but keep individual access`,
      mint({
        setup: async () => ({
          old: await subscriptions(),
          current: await subscriptions(branch, share),
        }),
        exercise: async ({ old, current }) => {
          const first = await current.send({ ...old.feed, watch: old.group }, viewer)
          const second = await current.post(
            siblingRoute,
            { ...old.sibling, watch: old.group },
            viewer,
          )
          const deniedCalls = current.fetcher.mock.calls.length
          const individual = await current.post(siblingRoute, current.sibling, viewer)
          const active = await current.send({ ...current.feed, watch: current.group }, viewer)
          return { first, second, deniedCalls, individual, active }
        },
        verify: async ({ first, second, deniedCalls, individual, active }, { old, current }) => {
          expect(old.feed.transfer).toBe(current.feed.transfer)
          expect(first.status).toBe(403)
          expect(second.status).toBe(403)
          expect(deniedCalls).toBe(0)
          expect(await individual.json()).toEqual({ state: 'received', result })
          expect(await active.json()).toEqual({ state: 'received', result, watch: current.group })
          expect(current.fetcher).toHaveBeenCalledTimes(2)
        },
      }),
    )
  const sha = ['headSha']
  const combined = ['headSha', 'author', 'coAuthors']
  const shaGrant = { ...grant, transfer: { ...transfer, projection: sha } }
  const combinedGrant = {
    ...grant,
    transfer: { ...transfer, projection: ['author', 'coAuthors', 'headSha'] },
  }
  for (const [projection, contributors, selection] of [
    [sha, false, shaGrant],
    [combined, true, combinedGrant],
  ] as const)
    test(
      `the displayed SHA reaches the approved service with ${projection}`,
      mint({
        setup: async () => {
          const dashboard = crew({ projection, contributors, grants: [selection] })
          const board = await (await dashboard.board()).json()
          const response = await dashboard.poll()
          const { signal } = await response.json()
          dashboard.fetcher.mockClear()
          return {
            ...dashboard,
            approval: board.panels[0].detail_widget.approved,
            pollApproval: response.headers.get('x-dashboard-transfer'),
            signal,
          }
        },
        exercise: ({ send, approval, signal }) =>
          send(
            { ...call, body: JSON.stringify({ commit: signal.sourceCommit }), transfer: approval },
            viewer,
          ),
        verify: async (response, { approval, pollApproval, signal, fetcher }) => {
          expect(approval).toMatch(/^sha256-/)
          expect(pollApproval).toBe(approval)
          expect(Boolean(signal.contributors)).toBe(contributors)
          expect(await response.json()).toEqual({ state: 'received', result })
          expect(fetcher).toHaveBeenCalledExactlyOnceWith(
            endpoint,
            expect.objectContaining({ body: JSON.stringify({ commit: head_sha }) }),
          )
        },
      }),
    )
  for (const [change, substitute] of [
    ['a names-only grant', grant],
    ['a SHA-only grant', shaGrant],
    ['an independent grant', { ...f.grant, ...target }],
    ['another panel', { ...combinedGrant, panel: 'other' }],
  ] as const)
    test(
      `cannot transfer SHA and names with ${change}`,
      mint({
        setup: async () => {
          const accepted = crew({ projection: combined, grants: [combinedGrant] })
          const board = await (await accepted.board()).json()
          return {
            ...crew({ projection: combined, grants: [substitute] }),
            approval: board.panels[0].detail_widget.approved,
          }
        },
        exercise: async ({ board, send, approval }) => ({
          current: (await (await board()).json()).panels[0].detail_widget.approved,
          response: await send({ ...call, transfer: approval }, viewer),
        }),
        verify: ({ response, current }, { approval, fetcher }) => {
          expect(approval).toMatch(/^sha256-/)
          expect(current).toBe(false)
          expect(response.status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  test(
    'changing the branch replaces the SHA poll approval and denies a previous lookup',
    mint({
      setup: async () => {
        const old = crew({ projection: sha, grants: [shaGrant] })
        const previous = (await (await old.board()).json()).panels[0].detail_widget.approved
        const branch = 'next'
        const next = crew({
          branch,
          projection: sha,
          grants: [
            { ...shaGrant, transfer: { ...shaGrant.transfer, source: { ...source, branch } } },
          ],
        })
        return { ...next, previous }
      },
      exercise: async ({ poll, send, previous }) => ({
        current: (await poll()).headers.get('x-dashboard-transfer'),
        response: await send({ ...call, transfer: previous }, viewer),
      }),
      verify: ({ current, response }, { previous, fetcher }) => {
        expect(previous).toMatch(/^sha256-/)
        expect(current).toMatch(/^sha256-/)
        expect(current).not.toBe(previous)
        expect(response.status).toBe(403)
        expect(fetcher).toHaveBeenCalledTimes(1)
        expect(String(fetcher.mock.calls[0]?.[0])).toContain('/actions/workflows/42/runs')
      },
    }),
  )
  test(
    'the configured crew, poll and Security agree on the transfer while ordinary readers see no grant',
    mint({
      setup: () => crew(),
      exercise: async ({ board, poll, app, security }) => ({
        board: await board(),
        poll: await poll(),
        current: await app.request('/api/boards/ops/security', { headers }),
        legacy: await security(),
      }),
      verify: async ({ board, poll, current, legacy }) => {
        const config = await board.json()
        const [crew, copy] = config.panels
        const approved = crew.detail_widget.approved
        expect(approved).toMatch(/^sha256-/)
        expect(copy.detail_widget.approved).toBe(false)
        expect(config.watchGroups).toBeUndefined()
        expect(board.headers.get('x-dashboard-transfer')).toBe('1')
        expect(poll.headers.get('x-dashboard-transfer')).toBe(approved)
        expect(poll.headers.get('x-dashboard-reading')).toBeNull()
        expect(poll.headers.get('cache-control')).toBe('no-store')
        expect((await poll.json()).signal.contributors.author).toBe('Alex')
        expect((await current.json()).widgetRequests).toEqual([
          {
            panel: 'feed',
            endpoint,
            integrity: grant.integrity,
            resource: grant.resource,
            transfer: approved,
          },
        ])
        expect((await legacy.json()).widgetRequests).toEqual([])
      },
    }),
  )
  for (const [mode, approval, expected] of [
    ['anonymous', { ...anonymousGrant(f), ...target, transfer }, null],
    ['bearer', grant, `Bearer ${token}`],
  ] as const)
    test(
      `an approved ${mode} transfer posts the module body to its service`,
      mint({
        setup: async () => {
          const dashboard = crew({ grants: [approval] })
          const board = await (await dashboard.board()).json()
          return { ...dashboard, approval: board.panels[0].detail_widget.approved }
        },
        exercise: ({ send, approval }) => send({ ...call, transfer: approval }, viewer),
        verify: async (response, { fetcher }) => {
          expect(await response.json()).toEqual({ state: 'received', result })
          expect(fetcher).toHaveBeenCalledExactlyOnceWith(
            endpoint,
            expect.objectContaining({ body }),
          )
          expect(new Headers(fetcher.mock.calls[0]?.[1]?.headers).get('authorization')).toBe(
            expected,
          )
        },
      }),
    )
  for (const [change, patch] of [
    ['branch', { transfer: { ...transfer, source: { ...source, branch: 'next' } } }],
    [
      'credential reference',
      { transfer: { ...transfer, source: { ...source, token_env: 'GITHUB_TOKEN' } } },
    ],
    ['workflow', { transfer: { ...transfer, pipeline: '420' } }],
    ['package', { integrity: digest('other') }],
    ['resource', { resource: 'other' }],
    ['endpoint', { endpoint: `${endpoint}/other` }],
    ['bearer reference', { credential: 'removed' }],
  ] as const)
    test(
      `changed ${change} blocks the frame and stale POST`,
      mint({
        setup: async () => ({
          ...crew({ grants: [{ ...grant, ...patch }] }),
          approval: await currentApproval(),
        }),
        exercise: async ({ send, board, approval }) => ({
          config: await (await board()).json(),
          response: await send({ ...call, transfer: approval }, viewer),
        }),
        verify: ({ config, response }, { fetcher }) => {
          expect(config.panels[0].detail_widget.approved).toBe(false)
          expect(response.status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const [name, patch] of [
    ['another projection', { transfer: { ...transfer, projection: 'full' } }],
    ['duplicate fields', { transfer: { ...transfer, projection: ['headSha', 'headSha'] } }],
    ['page origin', { page_origin: 'https://example.org' }],
    ['no target', { board: undefined, panel: undefined }],
  ] as const)
    test(
      `startup refuses a transfer grant with ${name}`,
      mint({
        setup: () => ({ ...grant, ...patch }),
        exercise: (approval) => {
          try {
            crew({ grants: [approval] })
          } catch (error) {
            return error
          }
          throw Error('Accepted invalid transfer grant')
        },
        verify: (error) =>
          expect(String(error)).toMatch(
            /contributors-v1|build transfer|each build field only once/,
          ),
      }),
    )
  for (const [name, patch, path, auth] of [
    ['no transfer marker', { transfer: undefined }, route, viewer],
    ['no embedded marker', { embedded: undefined }, route, viewer],
    ['a shared read', { watch: digest('group') }, route, viewer],
    ['another panel', {}, '/api/widget/ops/other', viewer],
    ['another viewer', {}, route, { authorization: 'Bearer outsider' }],
  ] as const)
    test(
      `denies transfer with ${name}`,
      mint({
        setup: async () => ({ ...crew(), approval: await currentApproval() }),
        exercise: ({ post, approval }) =>
          post(path, { ...call, transfer: approval, ...patch }, auth),
        verify: ({ status }, { fetcher }) => {
          expect(status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  for (const [change, settings] of [
    [
      'branch change',
      {
        branch: 'next',
        grants: [{ ...grant, transfer: { ...transfer, source: { ...source, branch: 'next' } } }],
      },
    ],
    ['switch to anonymous', { grants: [{ ...anonymousGrant(f), ...target, transfer }] }],
  ] as const)
    test(
      `a ${change} refuses an old tab even at the same target and package`,
      mint({
        setup: async () => ({
          ...crew({ ...settings, grants: [...settings.grants] }),
          previous: await currentApproval(),
        }),
        exercise: async ({ send, board, previous }) => ({
          current: (await (await board()).json()).panels[0].detail_widget.approved,
          response: await send({ ...call, transfer: previous }, viewer),
        }),
        verify: ({ current, response }, { previous, fetcher }) => {
          expect(current).toMatch(/^sha256-/)
          expect(current).not.toBe(previous)
          expect(response.status).toBe(403)
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  test(
    'withdrawal leaves native credits but no transfer binding',
    mint({
      setup: () => crew({ grants: [] }),
      exercise: ({ poll }) => poll(),
      verify: async (response) => {
        expect((await response.json()).signal.contributors.author).toBe('Alex')
        expect(response.headers.has('x-dashboard-transfer')).toBe(false)
      },
    }),
  )
  test(
    'a transfer grant cannot approve an independent widget on the same build',
    mint({
      setup: () => crew({ independent: true }),
      exercise: async ({ send, board }) => ({
        config: await (await board()).json(),
        response: await send(call, viewer),
      }),
      verify: ({ config, response }, { fetcher }) => {
        expect(config.panels[0].detail_widget.approved).toBe(false)
        expect(response.status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'disabled preview hides the transfer and closes the route',
    mint({
      setup: async () => ({ ...crew({ enabled: false }), approval: await currentApproval() }),
      exercise: async ({ send, board, approval }) => ({
        config: await (await board()).json(),
        response: await send({ ...call, transfer: approval }, viewer),
      }),
      verify: ({ config, response }, { fetcher }) => {
        expect(config.panels[0].detail_widget).toBeUndefined()
        expect(response.status).toBe(404)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'legacy request clients cannot mount the transfer as an ordinary request',
    mint({
      setup: () => crew({ grants: [{ ...f.grant, ...target }] }),
      exercise: ({ app }) =>
        app.request('/api/boards/ops', {
          headers: { ...viewer, 'x-dashboard-request-details': '2' },
        }),
      verify: async (response) =>
        expect((await response.json()).panels[0]).not.toHaveProperty('detail_widget'),
    }),
  )
  test(
    'a request grant and a names grant do not approve transferring contributors',
    mint({
      setup: () =>
        crew({
          grants: [{ ...f.grant, ...target }],
          readings: [
            {
              ...target,
              type: 'pipeline-status',
              source,
              pipeline: '42',
              contributors: true,
              detail_widget: {
                reading: 'contributors',
                module: widget,
              },
            },
          ],
        }),
      exercise: async ({ board, send }) => ({
        config: await (await board()).json(),
        response: await send(call, viewer),
      }),
      verify: ({ config, response }, { fetcher }) => {
        expect(response.status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
        expect(config.panels[0].detail_widget.approved).toBe(false)
      },
    }),
  )
})

describe('one shared read per approved group', () => {
  test(
    'disabled preview exposes neither the group nor a route',
    mint({
      setup: () => {
        const f = fixture()
        return {
          ...server(f, undefined, { enabled: false, grants: [{ ...f.grant, share_reads: true }] }),
          call: f.call,
        }
      },
      exercise: async ({ send, app, call }) => ({
        board: await app.request('/api/boards/ops', { headers: { 'x-dashboard-watch': '1' } }),
        response: await send({ ...call, watch: digest('group') }),
      }),
      verify: async ({ response, board }, { fetcher }) => {
        expect(board.status).toBe(200)
        expect(board.headers.has('x-dashboard-watch')).toBe(false)
        expect((await board.json()).watchGroups).toBeUndefined()
        expect(response.status).toBe(404)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  const viewer = { authorization: 'Bearer viewer' }
  const watchHeaders = { ...viewer, 'x-dashboard-watch': '1' }
  function dashboard(
    change: Record<string, unknown> = {},
    sharing = true,
    replacement: Record<string, unknown> = {},
  ) {
    const f = fixture()
    const grant = { ...f.grant, ...(sharing ? { share_reads: true } : {}) }
    const target = { board: 'ops', panel: 'build' }
    const request = { ...f.panel.request_widget, ...replacement }
    const second = { ...grant, ...target, ...replacement, manifest: undefined, ...change }
    const build = {
      id: 'build',
      type: 'pipeline-status',
      source: 'ci',
      pipeline: '42',
      detail_widget: { label: 'Incidents', request },
    }
    const boardConfig = boardContractFor(true).boardConfigSchema.parse({
      sources: { ci: { type: 'github-actions', repo: 'team/project' } },
      boards: {
        ops: { panels: [f.panel, build], watchGroups: { forged: 'not authority' } },
        team: { panels: [f.panel] },
      },
    })
    const s = server({ ...f, boardConfig }, undefined, {
      protectedBoard: true,
      grants: [grant, second],
    })
    async function groups(board = 'ops') {
      const response = await s.app.request(`/api/boards/${board}`, { headers: watchHeaders })
      return (await response.json()).watchGroups
    }
    return {
      ...s,
      groups,
      call: f.call,
      embedded: { ...f.call, ...replacement, manifest: undefined, embedded: true },
    }
  }
  const changedManifest = `${fixture().panel.request_widget.manifest} `
  for (const [name, change, replacement] of [
    ['another resource', {}, { resource: 'other' }],
    ['another endpoint', {}, { endpoint: `${endpoint}/two` }],
    ['another manifest', {}, { manifest: changedManifest, integrity: digest(changedManifest) }],
    ['a second credential name holding the same token', { credential: 'also' }, {}],
    ['anonymous access', { credential: undefined, anonymous: true }, {}],
  ] as const)
    test(
      `approved separately with ${name}`,
      mint({
        setup: async () => {
          const d = dashboard(change, true, replacement)
          return { ...d, markers: await d.groups() }
        },
        exercise: ({ markers, send, call, post, embedded }) =>
          Promise.all([
            send({ ...call, watch: markers.feed }, viewer),
            post('/api/widget/ops/build', { ...embedded, watch: markers.build }, viewer),
          ]),
        verify: (replies, { markers, fetcher }) => {
          expect(markers.build).toMatch(/^sha256-/)
          expect(markers.build).not.toEqual(markers.feed)
          expect(replies.map((reply) => reply.status)).toEqual([200, 200])
          expect(fetcher).toHaveBeenCalledTimes(2)
        },
      }),
    )
  test(
    'an unapproved build cannot use the standalone watch before, during or after its request',
    mint({
      setup: async () => {
        const d = dashboard({ panel: 'missing' })
        const markers = await d.groups()
        const started = gate(),
          hold = gate()
        d.fetcher.mockImplementationOnce(async () => {
          started.resolve()
          await hold.promise
          return Response.json(result)
        })
        return { ...d, markers, hold, started }
      },
      exercise: async ({ markers, post, embedded, send, call, started, hold }) => {
        const denied = () =>
          post('/api/widget/ops/build', { ...embedded, watch: markers.feed }, viewer)
        const before = await denied()
        const pending = send({ ...call, watch: markers.feed }, viewer)
        await started.promise
        const during = await denied()
        hold.resolve()
        const allowed = await pending
        const after = await denied()
        return { allowed, replies: [before, during, after] }
      },
      verify: async ({ allowed, replies }, { fetcher, markers }) => {
        expect(markers.build).toBeUndefined()
        expect(await allowed.json()).toEqual({ state: 'received', result, watch: markers.feed })
        for (const reply of replies) {
          expect(reply.status).toBe(403)
          expect(await reply.json()).toEqual({ state: 'error' })
        }
        expect(fetcher).toHaveBeenCalledTimes(1)
      },
    }),
  )
  test(
    'watched calls share the ordinary per-minute budget and recover after timeout',
    mint({
      setup: async () => {
        vi.useFakeTimers()
        const d = dashboard()
        const watch = (await d.groups()).feed
        const read = () => d.send({ ...d.call, watch }, viewer)
        d.fetcher.mockImplementationOnce(
          (_, init) =>
            new Promise((_, reject) =>
              init?.signal?.addEventListener('abort', () => reject(Error())),
            ),
        )
        const pending = read()
        await vi.advanceTimersByTimeAsync(5000)
        const timeout = await pending
        for (let i = 0; i < 59; i++) await d.send(d.call, viewer)
        return { ...d, read, watch, timeout }
      },
      exercise: async ({ read }) => {
        const busy = await read()
        vi.advanceTimersByTime(55000)
        return { busy, retry: await read() }
      },
      verify: async ({ busy, retry }, { timeout, watch, fetcher }) => {
        expect(await timeout.json()).toEqual({ state: 'error', reason: 'unavailable', watch })
        expect(await busy.json()).toEqual({ state: 'error', reason: 'busy', watch })
        expect(await retry.json()).toEqual({ state: 'received', result, watch })
        expect(fetcher).toHaveBeenCalledTimes(61)
      },
    }),
  )
  test(
    'the same approved request in two placements shares a marker inside one board',
    mint({
      setup: () => dashboard(),
      exercise: async ({ groups }) => ({ ops: await groups(), team: await groups('team') }),
      verify: ({ ops, team }) => {
        expect(ops.feed).toMatch(/^sha256-/)
        expect(ops).toEqual({ feed: ops.feed, build: ops.feed })
        expect(team.feed).toMatch(/^sha256-/)
        expect(team.feed).not.toBe(ops.feed)
      },
    }),
  )
  test(
    'each current route admits the group marker without forwarding it to the service',
    mint({
      setup: async () => {
        const d = dashboard()
        return { ...d, watch: (await d.groups()).feed }
      },
      exercise: async ({ send, post, call, watch }) =>
        Promise.all([
          send({ ...call, watch }, viewer),
          post('/api/widget/ops/build', { ...call, watch, embedded: true }, viewer),
        ]),
      verify: async (responses, { fetcher, call, watch }) => {
        for (const response of responses) {
          expect(response.headers.get('cache-control')).toBe('no-store')
          expect(await response.json()).toEqual({ state: 'received', result, watch })
        }
        expect(fetcher.mock.calls.map(([, init]) => init?.body)).toEqual([call.body, call.body])
      },
    }),
  )
  for (const [name, change] of [
    ['revoked sharing', { share_reads: undefined }],
    ['changed host', { panel: 'elsewhere' }],
    ['changed package', { integrity: digest('other') }],
    ['another endpoint', { endpoint: `${endpoint}/other` }],
    ['another resource', { resource: 'orders' }],
    ['different credential', { credential: 'also' }],
    ['anonymous access', { credential: undefined, anonymous: true }],
  ] as const)
    test(
      `stale group denied before fetching after ${name}`,
      mint({
        setup: async () => {
          const old = dashboard()
          const watch = (await old.groups()).feed
          return { ...dashboard(change), watch }
        },
        exercise: async ({ send, post, call, watch }) =>
          Promise.all([
            send({ ...call, watch }, viewer),
            post('/api/widget/ops/build', { ...call, watch, embedded: true }, viewer),
          ]),
        verify: (responses, { fetcher }) => {
          expect(responses.map((r) => r.status)).toEqual([403, 403])
          expect(fetcher).not.toHaveBeenCalled()
        },
      }),
    )
  test(
    'a known marker cannot approve an unrelated viewer',
    mint({
      setup: async () => {
        const d = dashboard()
        return { ...d, watch: (await d.groups()).feed }
      },
      exercise: ({ send, call, watch }) =>
        send({ ...call, watch }, { authorization: 'Bearer outsider' }),
      verify: ({ status }, { fetcher }) => {
        expect(status).toBe(403)
        expect(fetcher).not.toHaveBeenCalled()
      },
    }),
  )
  test(
    'authored markers cannot enable sharing without administrator approval',
    mint({
      setup: () => dashboard({}, false),
      exercise: ({ groups }) => groups(),
      verify: (groups) => expect(groups).toBeUndefined(),
    }),
  )
})
