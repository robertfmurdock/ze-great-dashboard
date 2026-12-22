import { execFileSync } from 'node:child_process'
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { showWidget, startDashboard } from '@continuous-excellence/ze-great-dashboard-tools'
import {
  prepareWidget,
  publishFiles,
} from '@continuous-excellence/ze-great-dashboard-tools/testing/fixture.mjs'
import { test as base, expect } from '@playwright/test'

const test = base.extend({ showWidget })

test.describe('Widget preview', () => {
  test('passes the selected resource to the widget and grants its request', ({ showWidget }) =>
    mint({
      setup: () => ({ widget: './queue.mjs', resource: 'orders', respond: () => ({ count: 4 }) }),
      exercise: (options) => showWidget(options),
      verify: async (panel, { resource }) => {
        await expect(panel.getByText(`Review ${resource}`)).toBeVisible()
        await expect(panel.getByRole('status')).toHaveText('4 open')
      },
    }))

  test('a broken reply fails the fixture even when the widget handles the outage', ({ page }) =>
    mint({
      setup: () => new TypeError('invalid sample data'),
      exercise: async (failure) => {
        try {
          await showWidget({ page }, async (preview) => {
            const panel = await preview({
              widget: './queue.mjs',
              respond: async () => {
                throw failure
              },
            })
            await panel.getByText('⚠ Unavailable').waitFor()
          })
        } catch (error) {
          return error
        }
        throw Error('The fixture swallowed the callback error')
      },
      verify: (error, failure) => expect(error).toBe(failure),
    }))

  test('the proxy times out a stalled fixture reply', ({ showWidget, page }) =>
    mint({
      setup: () => {
        const replies = []
        page.on('response', (response) => {
          if (response.url().endsWith('/api/widget/team/open')) replies.push(response)
        })
        return { replies, options: { widget: './queue.mjs', respond: () => new Promise(() => {}) } }
      },
      exercise: ({ options }) => showWidget(options),
      verify: async (panel, { replies }) => {
        await expect(panel.getByRole('status')).toHaveText('⚠ Unavailable', { timeout: 9500 })
        expect(replies).toHaveLength(1)
        expect(await replies[0].json()).toEqual({ state: 'error', reason: 'unavailable' })
      },
    }))

  test('passes the original request text to the reply function', ({ showWidget }) =>
    mint({
      setup: () => {
        const bodies = []
        return {
          bodies,
          options: {
            widget: './queue.mjs',
            respond: (body) => {
              bodies.push(body)
              return { count: 7 }
            },
          },
        }
      },
      exercise: ({ options }) => showWidget(options),
      verify: async (panel, { bodies }) => {
        await expect(panel.getByRole('status')).toHaveText('7 open')
        expect(bodies).toEqual(['{"queue": "open"}'])
      },
    }))

  for (const [size, minimum, maximum] of [
    [[3, 4], 0.19, 0.28],
    [[9, 6], 0.69, 0.78],
  ]) {
    test(`uses ${size[0]} of twelve dashboard columns`, ({ showWidget, page }) =>
      mint({
        setup: () => ({
          widget: './queue.mjs',
          size,
          respond: () => ({ count: 7 }),
        }),
        exercise: (options) => showWidget(options),
        verify: async (panel) => {
          await expect(panel.owner()).toBeVisible()
          const box = await panel.owner().boundingBox()
          const ratio = box.width / page.viewportSize().width
          expect(ratio).toBeGreaterThan(minimum)
          expect(ratio).toBeLessThan(maximum)
        },
      }))
  }
})

async function localApi(resources, handler) {
  const directory = resources.use(await mkdtempDisposable(join(tmpdir(), 'widget-')))
  const caFile = join(directory.path, 'ca.pem')
  const config = join(directory.path, 'openssl.cnf')
  await writeFile(
    config,
    `[req]
prompt=no
distinguished_name=dn
x509_extensions=ext
[dn]
CN=127.0.0.1
[ext]
subjectAltName=IP:127.0.0.1
basicConstraints=critical,CA:TRUE
`,
  )
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const key = privateKey.export({ type: 'pkcs8', format: 'pem' })
  await writeFile(join(directory.path, 'key.pem'), key, { mode: 0o600 })
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-days',
      '1',
      '-config',
      config,
      '-key',
      join(directory.path, 'key.pem'),
      '-out',
      caFile,
    ],
    { stdio: 'pipe', env: { ...process.env, PATH: process.env.WIDGET_OPENSSL_PATH } },
  )
  const server = createServer({ key, cert: await readFile(caFile) }, handler)
  resources.use(server)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return { origin: `https://127.0.0.1:${server.address().port}`, caFile, privateKey, publicKey }
}

async function fixture(scope) {
  const resources = new AsyncDisposableStack()
  scope.defer('service', () => resources.disposeAsync())
  const bearer = randomUUID()
  const api = { count: 3, revoked: false, calls: [] }
  const {
    origin: issuer,
    caFile,
    privateKey,
    publicKey,
  } = await localApi(resources, async (req, res) => {
    res.setHeader('content-type', 'application/json')
    if (req.url === '/.well-known/openid-configuration')
      return res.end(JSON.stringify({ issuer, jwks_uri: `${issuer}/keys` }))
    if (req.url === '/keys')
      return res.end(JSON.stringify({ keys: [publicKey.export({ format: 'jwk' })] }))
    const authorized = req.headers.authorization === `Bearer ${bearer}`
    api.calls.push({
      path: req.url,
      authorized,
      body: await text(req),
      authorization: req.headers.authorization,
      cookie: req.headers.cookie,
    })
    if (api.redirect) return res.writeHead(307, { location: `${issuer}/other` }).end()
    if (api.public) return res.end(JSON.stringify({ count: api.count }))
    if (!authorized || api.revoked) return res.writeHead(401).end()
    res.end(JSON.stringify({ count: api.count }))
  })
  const { settings, files, binding } = await prepareWidget({
    widget: './node_modules/@continuous-excellence/ze-great-dashboard-tools/testing/widget.mjs',
    imports: ['format.mjs'],
    images: { origins: ['https://images.example.org'], reason: 'Team logo' },
    endpoint: `${issuer}/queue`,
    caFile,
    bearer,
  })
  function requireViewer() {
    const policy = {
      issuer,
      audience: 'queue',
      authorization: { mode: 'subjects', subjects: ['member'] },
    }
    settings.board.auth = { ...policy, client_id: 'fixture' }
    settings.viewerApproval = `v1:sha256:${createHash('sha256').update(JSON.stringify(policy)).digest('hex')}`
    return (url, sub) => {
      const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
      const jwt =
        encode({ alg: 'RS256' }) +
        '.' +
        encode({ iss: issuer, aud: policy.audience, sub, exp: Math.floor(Date.now() / 1000) + 60 })
      const token = `${jwt}.${sign('sha256', Buffer.from(jwt), privateKey).toString('base64url')}`
      return fetch(`${url}/api/widget/team/open`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ ...binding, body: '{"queue": "open"}' }),
      })
    }
  }
  return { settings, api, files, requireViewer }
}

async function dashboard(scope, settings) {
  return scope.using(
    'dashboard',
    () => startDashboard(settings),
    (host) => host.close(),
  )
}

async function queue(scope, page, configure = () => {}) {
  const inputs = await fixture(scope)
  configure(inputs)
  const { settings, api, files } = inputs
  const host = await dashboard(scope, settings)
  const images = []
  await publishFiles(page, files)
  await page.route('https://images.example.org/**', (route) => {
    images.push(route.request().url())
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',
    })
  })
  const frame = page.frameLocator('iframe')
  return {
    host,
    api,
    images,
    frame,
    output: frame.getByRole('status'),
    bearer: settings.bearers?.queue,
  }
}

function publicQueue({ settings, api }) {
  api.public = true
  const { credential, ...grant } = settings.grants[0]
  settings.grants = [{ ...grant, anonymous: true }]
  delete settings.bearers
}

async function publicPage(scope, page, approved) {
  const html = `<output></output><script>
    const {port1, port2} = new MessageChannel()
    port1.onmessage = () => {
      port1.onmessage = ({data}) => document.querySelector('output').textContent = data.result.count
      port1.postMessage('ready')
      port1.postMessage({type:'request', id:1, body:'{"queue": "open"}'})
    }
    parent.postMessage('widget-page-v1','*',[port2])
  </script>`
  const url = 'https://pages.example.org/queue.html'
  const pin = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`
  await page.route(url, (route) =>
    route.fulfill({
      body: html,
      contentType: 'text/html',
      headers: { 'access-control-allow-origin': '*' },
    }),
  )
  return queue(scope, page, (inputs) => {
    publicQueue(inputs)
    const { settings } = inputs
    const request = settings.board.boards.team.panels[0].request_widget
    const { security_policy } = JSON.parse(request.manifest).widget
    request.manifest = JSON.stringify({
      widget: { mode: 'page', url, integrity: pin(html), security_policy },
      disclosure: 'full-json',
    })
    request.integrity = pin(request.manifest)
    const grant = settings.grants[0]
    grant.integrity = request.integrity
    delete grant.images_integrity
    if (approved) grant.page_origin = new URL(url).origin
  })
}

function observeBrowserTraffic(page) {
  const messages = []
  const requests = []
  const responses = []
  page.on('console', (message) => messages.push(message.text()))
  page.on('request', (request) => requests.push(request))
  page.on('response', (response) => responses.push(response))
  return async (bearer) => {
    const traffic = await Promise.all([
      ...requests.map(async (request) => [
        request.url(),
        await request.allHeaders(),
        request.postData(),
      ]),
      ...responses.map(async (response) => [
        await response.allHeaders(),
        response.url().includes('/api/') || response.request().isNavigationRequest()
          ? await response.text()
          : undefined,
      ]),
    ])
    return JSON.stringify([messages, traffic]).includes(bearer)
  }
}

async function loadedQueue(scope, page) {
  const panel = await queue(scope, page)
  await page.goto(panel.host.url)
  await panel.output.getByText('3 open', { exact: true }).waitFor()
  return panel
}

test.describe('Installed request widget', () => {
  test('shows the private reading and approved logo without exposing the bearer', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        const exposed = observeBrowserTraffic(page)
        return { ...(await queue(scope, page)), exposed }
      },
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api, output, frame, exposed, bearer }) => {
        await expect(output).toHaveText('3 open')
        await expect(frame.getByRole('img', { name: 'Team logo' })).toBeVisible()
        expect(api.calls[0]).toEqual({
          path: '/queue',
          body: '{"queue": "open"}',
          authorized: true,
          authorization: `Bearer ${bearer}`,
        })
        expect(await exposed(bearer)).toBe(false)
      },
    }))
  test('anonymous module renders a changed reply without forwarding viewer credentials', ({
    page,
  }) =>
    mint({
      setup: async ({ scope }) => {
        const panel = await queue(scope, page, publicQueue)
        await page.context().addCookies([{ url: panel.host.url, name: 'viewer', value: 'private' }])
        await page.goto(panel.host.url)
        await expect(panel.output).toHaveText('3 open')
        return panel
      },
      exercise: ({ api }) => {
        api.count = 9
      },
      verify: async (_, { api, output }) => {
        await expect(output).toHaveText('9 open')
        expect(api.calls.length).toBeGreaterThanOrEqual(2)
        for (const call of api.calls)
          expect(call).toStrictEqual({
            path: '/queue',
            body: '{"queue": "open"}',
            authorized: false,
            authorization: undefined,
            cookie: undefined,
          })
      },
    }))
  test('anonymous redirect fails visibly without following it', ({ page }) =>
    mint({
      setup: ({ scope }) =>
        queue(scope, page, (inputs) => {
          publicQueue(inputs)
          inputs.api.redirect = true
        }),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api, output }) => {
        await expect(page.getByText('⚠ Request failed')).toBeVisible()
        await expect(output).toHaveText('Queue unavailable')
        expect(new Set(api.calls.map((call) => call.path))).toEqual(new Set(['/queue']))
      },
    }))
  test('approved publisher page reads the public queue', ({ page }) =>
    mint({
      setup: ({ scope }) => publicPage(scope, page, true),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api, output }) => {
        await expect(output).toHaveText('3')
        expect(api.calls).toEqual([
          { path: '/queue', body: '{"queue": "open"}', authorized: false },
        ])
      },
    }))
  test('anonymous access alone cannot frame a publisher page', ({ page }) =>
    mint({
      setup: ({ scope }) => publicPage(scope, page, false),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api }) => {
        await expect(page.getByText(/Page approval unconfirmed/).first()).toBeVisible()
        await expect(page.locator('iframe')).toHaveCount(0)
        expect(api.calls).toHaveLength(0)
      },
    }))
  test('polling replaces the reading', ({ page }) =>
    mint({
      setup: ({ scope }) => loadedQueue(scope, page),
      exercise: ({ api }) => {
        api.count = 7
      },
      verify: async (_, { output }) => {
        await expect(output).toHaveText('7 open')
      },
    }))
  test('credential revocation clears the last reading', ({ page }) =>
    mint({
      setup: ({ scope }) => loadedQueue(scope, page),
      exercise: ({ api }) => {
        api.revoked = true
      },
      verify: async (_, { output }) => {
        await expect(output).toHaveText('Queue unavailable')
      },
    }))
  for (const [name, change, message] of [
    [
      'changed static dependency',
      ({ files }) =>
        files.set('https://widgets.example.org/format.mjs', 'export const format = String'),
      'Widget module unavailable',
    ],
    [
      'removed bearer',
      ({ settings }) => {
        delete settings.bearers
      },
      'Request failed',
    ],
    [
      'wrong grant',
      ({ settings }) => {
        settings.grants[0].resource = 'other'
      },
      'Request failed',
    ],
    [
      'untrusted certificate',
      ({ settings }) => {
        delete settings.caFile
      },
      'Request failed',
    ],
  ]) {
    test(`${name} prevents delivery`, ({ page }) =>
      mint({
        setup: ({ scope }) => queue(scope, page, change),
        exercise: ({ host }) => page.goto(host.url),
        verify: async (_, { api }) => {
          await expect(page.getByText(message, { exact: false })).toBeVisible()
          expect(api.calls).toEqual([])
        },
      }))
  }
  test('withdrawing image approval keeps the reading', ({ page }) =>
    mint({
      setup: ({ scope }) =>
        queue(scope, page, ({ settings }) => {
          delete settings.grants[0].images_integrity
        }),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { images, output, frame }) => {
        await expect(output).toHaveText('3 open')
        await expect(frame.getByText('Logo unavailable')).toBeVisible()
        expect(images).toEqual([])
      },
    }))
  for (const [access, configure] of [
    ['bearer', () => {}],
    ['anonymous', publicQueue],
  ])
    for (const [subject, status, calls] of [
      ['member', 200, 1],
      ['outsider', 403, 0],
    ]) {
      test(`${access} proxy checks signed viewer ${subject}`, () =>
        mint({
          setup: async ({ scope }) => {
            const inputs = await fixture(scope)
            configure(inputs)
            const { settings, api, requireViewer } = inputs
            const request = requireViewer()
            return { host: await dashboard(scope, settings), request, api }
          },
          exercise: ({ request, host }) => request(host.url, subject),
          verify: (response, { api }) => {
            expect(response.status).toBe(status)
            expect(api.calls).toHaveLength(calls)
          },
        }))
    }
  test('a failing scenario releases its dashboard listener', () =>
    mint({
      setup: async ({ scope }) => ({
        settings: (await fixture(scope)).settings,
        failure: new Error('scenario failed'),
      }),
      exercise: async ({ settings, failure }) => {
        let url
        try {
          await using host = await startDashboard(settings)
          url = host.url
          await fetch(url)
          throw failure
        } catch (error) {
          return { url, error }
        }
      },
      verify: async ({ url, error }, { failure }) => {
        expect(error).toBe(failure)
        await expect(fetch(url)).rejects.toMatchObject({ cause: { code: 'ECONNREFUSED' } })
      },
    }))
  for (const [access, configure] of [
    ['bearer', () => {}],
    ['anonymous', publicQueue],
  ])
    test(`preview off refuses ${access} widget grants`, () =>
      mint({
        setup: async ({ scope }) => {
          const inputs = await fixture(scope)
          configure(inputs)
          return inputs.settings
        },
        exercise: async (settings) => {
          try {
            const host = await startDashboard({ ...settings, prerelease: false })
            await host.close()
          } catch (error) {
            return error
          }
          throw Error('Started with preview off')
        },
        verify: (error) => expect(error.message).toContain('(configuration)'),
      }))
})
