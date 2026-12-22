import { createHash } from 'node:crypto'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type JSHandle, type Page, test } from '@playwright/test'
import { build } from 'vite'
import { stubDashboard } from './client-support'
import { marker, observeEvaluation, observeScriptRefusals, probeModule } from './widget-probe'

test.use({
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})

const digest = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
const url = 'https://widgets.example.org/incidents.mjs'
const policy = 'Displays incident results to all viewers.'
const cors = { 'access-control-allow-origin': '*' }

const incidents = `
export async function render({container, request}) {
  const result = document.createElement('output')
  const button = document.createElement('button')
  button.textContent = 'Critical'
  container.append(button, result)
  if (!request) { result.textContent = 'No request capability'; return }
  async function load(severity) {
    const response = await request(JSON.stringify({severity}))
    result.textContent = JSON.stringify(response)
  }
  button.onclick = () => load('critical')
  await load('all')
}`

async function bundleSession() {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      lib: { entry: 'packages/client/src/widget-session.ts', formats: ['iife'], name: 'session' },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!bundle || !('output' in bundle)) throw Error('Expected one browser bundle')
  return bundle.output[0].code
}

let browserSession: Promise<string> | undefined

function requestSession(page: Page, source = incidents, integrity?: string) {
  return packagedSession(page, source, { mode: 'request', integrity })
}

const policyUrl = `${url}.txt`
type Protocol =
  { mode: 'request'; integrity?: string } | { mode: 'push'; integrity?: never; connect?: string[] }

async function serveModule(page: Page, source: string) {
  await page.route(url, (route) =>
    route.fulfill({ headers: cors, contentType: 'text/javascript', body: source }),
  )
  await page.route(policyUrl, (route) => route.fulfill({ headers: cors, body: policy }))
}

async function packagedSession(page: Page, source: string, protocol: Protocol) {
  await serveModule(page, source)
  await page.goto('/api/client')
  await page.setContent('<iframe sandbox="allow-scripts"></iframe>')
  browserSession ??= bundleSession()
  await page.addScriptTag({ content: await browserSession })
  const { mode, integrity = digest(source), ...settings } = protocol
  const widget = {
    url,
    ...settings,
    integrity,
    security_policy: { url: policyUrl, integrity: digest(policy) },
  }
  return {
    frame: page.frameLocator('iframe'),
    mount: (exchange?: JSHandle<(body: string, signal: AbortSignal) => Promise<unknown>>) =>
      page.evaluate(
        ({ widget, mode, exchange }) => {
          const status = document.body.appendChild(document.createElement('output'))
          window.liveWidget = window.session.startWidget(
            document.querySelector('iframe'),
            widget,
            (evidence) => {
              status.textContent = evidence.failure ?? evidence.state
            },
            exchange ??
              (mode === 'request'
                ? async (body, signal) => {
                    const response = await fetch('/exchange', {
                      method: 'POST',
                      body,
                      signal,
                    })
                    return response.json()
                  }
                : undefined),
          )
        },
        { widget, mode, exchange },
      ),
  }
}

test.describe('push session with packaged frame', () => {
  test('acknowledging a busy reading delivers only the latest queued update', ({ page }) =>
    mint({
      setup: async () => {
        const { frame, mount } = await packagedSession(
          page,
          `export function render({container,onData}) {
            const finish = document.createElement('button')
            finish.textContent = 'Finish reading'
            const history = []
            const output = document.createElement('output')
            container.append(output)
            onData(async reading => {
              history.push(reading)
              if (history.length === 1) {
                container.append(finish)
                await new Promise(resolve => { finish.onclick = resolve })
                history.push('acknowledged')
              }
              output.textContent = JSON.stringify(history)
            })
          }`,
          { mode: 'push' },
        )
        const first = { author: 'First', coAuthors: [] }
        const latest = { author: 'Latest', coAuthors: ['Peer'] }
        await mount()
        await page.getByText('ready', { exact: true }).waitFor()
        await page.evaluate((reading) => window.liveWidget.push(reading), first)
        const finish = frame.getByRole('button', { name: 'Finish reading' })
        await finish.waitFor()
        await page.evaluate((reading) => {
          window.liveWidget.push({ author: 'Superseded', coAuthors: [] })
          window.liveWidget.push(reading)
        }, latest)
        return { first, latest, finish, frame }
      },
      exercise: ({ finish }) => finish.click(),
      verify: async (_, { first, latest, frame }) => {
        await expect(page.getByRole('status')).toHaveText('ready')
        const history = await frame.getByRole('status').textContent()
        expect(JSON.parse(history)).toEqual([first, 'acknowledged', latest])
      },
    }))

  const source = probeModule('container.textContent = "ready"')
  const denied = { 'access-control-allow-origin': 'https://elsewhere.example.org' }
  for (const scenario of [
    {
      name: 'policy CORS',
      target: policyUrl,
      response: { headers: denied, body: policy },
      reason: 'policyDownload',
      requests: [policyUrl],
    },
    {
      name: 'policy redirect',
      target: policyUrl,
      response: { status: 302, headers: { ...cors, location: url } },
      reason: 'policyDownload',
      requests: [policyUrl],
    },
    {
      name: 'module CORS',
      target: url,
      response: { headers: denied, contentType: 'text/javascript', body: source },
      reason: 'download',
      requests: [policyUrl, url],
    },
  ] as const) {
    test(`refuses ${scenario.name} before evaluation`, ({ page }) =>
      mint({
        setup: async () => {
          const { mount } = await packagedSession(page, source, { mode: 'push' })
          await page.route(scenario.target, (route) => route.fulfill(scenario.response))
          const requests: string[] = []
          const evaluations = observeEvaluation(page)
          page.on('request', (request) => {
            if ([policyUrl, url].includes(request.url())) requests.push(request.url())
          })
          return { mount, requests, evaluations }
        },
        exercise: ({ mount }) => mount(),
        verify: async (_, { requests, evaluations }) => {
          await expect(page.getByRole('status')).toHaveText(scenario.reason)
          expect(requests).toEqual(scenario.requests)
          expect(evaluations).toEqual([])
        },
      }))
  }
  const origin = new URL(url).origin
  const other = 'https://metrics.example.org'
  for (const scenario of [
    {
      name: 'module origin by default',
      target: origin,
      expected: 'received',
      requests: [`${origin}/reading`],
    },
    {
      name: 'explicit additional origin',
      target: other,
      connect: [origin, other],
      expected: 'received',
      requests: [`${other}/reading`],
    },
    {
      name: 'unlisted CORS-enabled origin',
      target: other,
      connect: [origin],
      expected: `connect-src ${other}/reading`,
      requests: [],
    },
  ]) {
    test(`widget read from ${scenario.name}`, ({ page }) =>
      mint({
        setup: async () => {
          const target = `${scenario.target}/reading`
          const requests: string[] = []
          await page.route(target, (route) => {
            requests.push(route.request().url())
            return route.fulfill({ headers: cors, body: 'received' })
          })
          const { frame, mount } = await packagedSession(
            page,
            probeModule(`
              const violation = new Promise(resolve => {
                document.addEventListener("securitypolicyviolation", event => {
                  resolve(event.effectiveDirective + " " + event.blockedURI)
                }, { once: true })
              })
              return fetch("${target}")
                .then(response => response.text(), () => violation)
                .then(result => { container.textContent = result })
            `),
            { mode: 'push', connect: scenario.connect },
          )
          return { frame, requests, mount, events: observeEvaluation(page) }
        },
        exercise: ({ mount }) => mount(),
        verify: async (_, { frame, requests, events }) => {
          await expect(frame.getByRole('main')).toHaveText(scenario.expected)
          expect(events).toEqual([marker])
          expect(requests).toEqual(scenario.requests)
          const origins = await frame
            .owner()
            .evaluate((el: HTMLIFrameElement) => new URL(el.src).searchParams.getAll('origin'))
          expect(origins).toEqual(scenario.connect ?? [origin])
        },
      }))
  }
})

test.describe('private request session with packaged frame', () => {
  test('mount loads all incidents before selection returns the complete error on the initiating port', ({
    page,
  }) =>
    mint({
      setup: async () => {
        const { frame, mount } = await requestSession(page)
        const calls: unknown[] = []
        const error = {
          data: null,
          errors: [{ message: 'Incident feed unavailable' }],
          extensions: { trace: 12 },
        }
        await page.route('**/exchange', (route) => {
          const call = route.request().postDataJSON()
          calls.push(call)
          return route.fulfill({ json: call.severity === 'all' ? { count: 4 } : error })
        })
        await mount()
        await page.getByText('ready', { exact: true }).waitFor()
        const initial = await frame.getByRole('status').textContent()
        return { frame, calls, error, initial }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'Critical' }).click(),
      verify: async (_, { frame, calls, error, initial }) => {
        expect(initial).toBe('{"count":4}')
        await expect(frame.getByRole('status')).toHaveText(JSON.stringify(error))
        expect(calls).toEqual(['all', 'critical'].map((severity) => ({ severity })))
      },
    }))
  test('closing a session aborts its request and suppresses a late result while the replacement mounts', ({
    page,
  }) =>
    mint({
      setup: async () => {
        const { mount } = await requestSession(page)
        const pending = Promise.withResolvers<void>()
        const release = Promise.withResolvers<void>()
        await page.route(
          '**/exchange',
          async (route) => {
            pending.resolve()
            await release.promise
            await route.fulfill({ json: { count: 99 } })
          },
          { times: 1 },
        )
        const old = await page.evaluateHandle(() => {
          const messages: { url?: string; reply?: number }[] = []
          // Chromium silently drops sends after close. Observe attempts on the actual port.
          window.addEventListener(
            'message',
            ({ ports: [port] }) => {
              const send = port.postMessage.bind(port)
              port.postMessage = (message) => {
                messages.push(message)
                send(message)
              }
            },
            { once: true },
          )
          let completion: Promise<unknown>
          return {
            exchange(body: string, signal: AbortSignal) {
              completion = fetch('/exchange', { method: 'POST', body, signal }).then(
                (response) => response.json(),
                () => ({ count: 99 }),
              )
              return completion
            },
            async sentMessages() {
              // The session subscribed first, so its reply handler has run when this resumes.
              await completion
              return messages
            },
          }
        })
        await mount(await old.getProperty('exchange'))
        await pending.promise
        const aborted = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/exchange'))
        await page.route('**/exchange', (route) => route.fulfill({ json: { count: 2 } }))
        return { mount, aborted, release, old }
      },
      exercise: async ({ mount }) => {
        await page.evaluate(() => {
          window.liveWidget.close()
          const replacement = document.createElement('iframe')
          replacement.setAttribute('sandbox', 'allow-scripts')
          document.querySelector('iframe').replaceWith(replacement)
        })
        await mount()
      },
      verify: async (_, { aborted, release, old }) => {
        try {
          expect((await aborted).failure()?.errorText).toContain('ABORTED')
        } finally {
          release.resolve()
        }
        await expect(page.frameLocator('iframe').getByRole('status')).toHaveText('{"count":2}')
        const messages = await old.evaluate((session) => session.sentMessages())
        expect(messages[0]).toMatchObject({ url })
        expect(messages.filter((message) => message.reply !== undefined)).toEqual([])
      },
    }))
  test('changed module bytes cannot start a request', ({ page }) =>
    mint({
      setup: async () => {
        const calls: string[] = []
        await page.route('**/exchange', (route) => {
          calls.push(route.request().url())
          return route.fulfill({ json: { count: 4 } })
        })
        return { ...(await requestSession(page, `${incidents} `, digest(incidents))), calls }
      },
      exercise: ({ mount }) => mount(),
      verify: async (_, { calls }) => {
        await expect(page.getByRole('status')).toHaveText('module')
        expect(calls).toEqual([])
      },
    }))

  test('overlapping requests resolve to their own callers in reverse completion order', ({
    page,
  }) =>
    mint({
      setup: async () => {
        const release = Promise.withResolvers<void>()
        await page.route('**/exchange', async (route) => {
          const { name } = route.request().postDataJSON()
          if (name === 'first') await release.promise
          await route.fulfill({ json: { name } })
        })
        const { frame, mount } = await requestSession(
          page,
          `export async function render({container,request}) {
        const first=request(JSON.stringify({name:'first'}))
        const second=await request(JSON.stringify({name:'second'}))
        container.textContent=second.name
        container.textContent+=' then '+(await first).name
      }`,
        )
        return { frame, mount, release }
      },
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame, release }) => {
        try {
          await expect(frame.locator('main')).toHaveText('second')
        } finally {
          release.resolve()
        }
        await expect(frame.locator('main')).toHaveText('second then first')
      },
    }))

  test('transport rejection keeps private failure details out of the frame', ({ page }) =>
    mint({
      setup: async () => {
        const calls: string[] = []
        await page.route('**/exchange', (route) => {
          calls.push(route.request().postData() ?? '')
          return route.fulfill({ body: 'private failure diagnostics' })
        })
        return {
          calls,
          ...(await requestSession(
            page,
            `export async function render({container,request}) {
        try { container.textContent=await request('{}') }
        catch(error) { container.textContent=error.message }
      }`,
          )),
        }
      },
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame, calls }) => {
        await expect(frame.locator('main')).toHaveText('Request failed')
        expect(calls).toEqual(['{}'])
      },
    }))

  test('the isolated document refuses other publishers even with the bootstrap nonce', ({ page }) =>
    mint({
      setup: async () => {
        const attempts: string[] = []
        await page.route(url, (route) => {
          attempts.push(route.request().url())
          return route.fulfill({ contentType: 'text/javascript', body: 'void 0' })
        })
        await page.goto(
          `/widget/v2?isolated=1&origin=https://other.example.org&pin=${encodeURIComponent(digest(incidents))}`,
        )
        return { attempts }
      },
      exercise: () =>
        page.evaluate(
          (src) =>
            new Promise((resolve) => {
              const script = document.createElement('script')
              script.src = src
              script.nonce = document.querySelector('script').nonce
              script.onload = () => resolve('loaded')
              script.onerror = () => resolve('blocked')
              document.head.append(script)
            }),
          url,
        ),
      verify: (outcome, { attempts }) => {
        expect(outcome).toBe('blocked')
        expect(attempts).toEqual([])
      },
    }))

  for (const [name, code, failure] of [
    ['undeclared import', "import 'https://widgets.example.org/unlisted.mjs'", 'module'],
    [
      'external script using the bootstrap nonce',
      `export async function render({container}){
    const script=document.createElement('script')
    script.src='https://widgets.example.org/unlisted.mjs'
    script.nonce=document.querySelector('script').nonce
    await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)})
    container.textContent='Loaded'
  }`,
      'render',
    ],
  ] as const)
    test(`blocks ${name} before contact`, ({ page }) =>
      mint({
        setup: async () => {
          const attempts: string[] = []
          await page.route('https://widgets.example.org/unlisted.mjs', (route) => {
            attempts.push(route.request().url())
            return route.fulfill({ headers: cors, contentType: 'text/javascript', body: 'void 0' })
          })
          return {
            ...(await requestSession(page, code)),
            attempts,
            blocked: await observeScriptRefusals(page),
          }
        },
        exercise: ({ mount }) => mount(),
        verify: async (_, { attempts, blocked }) => {
          await expect(page.getByRole('status')).toHaveText(failure)
          await expect.poll(() => blocked).toContain('https://widgets.example.org/unlisted.mjs')
          expect(attempts).toEqual([])
        },
      }))

  test('the import map nonce cannot run inline widget scripts', ({ page }) =>
    mint({
      setup: async () => ({
        blocked: await observeScriptRefusals(page),
        ...(await requestSession(
          page,
          `export function render({container}){
        container.textContent='Blocked'
        const script=document.createElement('script')
        script.nonce=document.querySelector('script').nonce
        script.textContent="document.querySelector('main').textContent='Executed'"
        document.head.append(script)
      }`,
        )),
      }),
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame, blocked }) => {
        await expect(page.getByRole('status')).toHaveText('ready')
        await expect(frame.getByRole('main')).toHaveText('Blocked')
        await expect.poll(() => blocked).toContain('inline')
      },
    }))

  test('module cannot fetch from its own origin', ({ page }) =>
    mint({
      setup: async () => {
        const attempts: string[] = []
        await page.route(`${url}/direct`, (route) => {
          attempts.push(route.request().url())
          return route.fulfill({ headers: cors, body: 'allowed' })
        })
        return {
          ...(await requestSession(
            page,
            `export async function render({container}) {
      try { container.textContent=await (await fetch('${url}/direct')).text() }
      catch { container.textContent='blocked' }
    }`,
          )),
          attempts,
        }
      },
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame, attempts }) => {
        await expect(frame.locator('main')).toHaveText('blocked')
        expect(attempts).toEqual([])
      },
    }))
})

test('a body naming orders keeps the checkout route and binding', ({ page }) =>
  mint({
    setup: async () => {
      const body = JSON.stringify({ panel: 'orders' })
      const code = `export async function render({container, request}) {
          container.textContent = await request('${body}')
        }`
      const manifest = JSON.stringify({
        widget: {
          url,
          integrity: digest(code),
          security_policy: { url: policyUrl, integrity: digest(policy) },
        },
        disclosure: 'full-json',
      })
      const binding = {
        integrity: digest(manifest),
        endpoint: 'https://api.example.org/graphql',
        resource: 'checkout-feed',
      }
      const checkout = {
        id: 'checkout',
        type: 'widget-request',
        request_widget: { ...binding, manifest },
      }
      await stubDashboard(page, { panels: [checkout] }, 'requests', undefined, true)
      await serveModule(page, code)
      const calls: unknown[] = []
      await page.route('**/api/widget/**', (route) => {
        const request = route.request()
        calls.push({
          method: request.method(),
          path: new URL(request.url()).pathname,
          payload: request.postDataJSON(),
        })
        return route.fulfill({ json: { state: 'received', result: 'Delivered' } })
      })
      return { binding, body, calls }
    },
    exercise: () => page.goto('/boards/requests'),
    verify: async (_, { binding, body, calls }) => {
      await expect(page.frameLocator('iframe').getByRole('main')).toHaveText('Delivered')
      expect(calls).toEqual([
        { method: 'POST', path: '/api/widget/requests/checkout', payload: { ...binding, body } },
      ])
    },
  }))

async function showcase(page: Page) {
  for (const file of ['incidents.mjs', 'incidents.txt']) {
    await page.route(`https://widgets.example.org/${file}`, (route) =>
      route.fulfill({ headers: cors, path: `examples/widgets/${file}` }),
    )
  }
  await page.goto('/boards/requests')
  const checkout = page.frameLocator('iframe[title="Widget for checkout"]')
  const orders = page.frameLocator('iframe[title="Widget for orders"]')
  await checkout.getByText('checkout stalled · checkout delayed').waitFor({ timeout: 6000 })
  await orders.getByText('orders stalled · orders delayed').waitFor({ timeout: 6000 })
  return { checkout, orders }
}

test.describe('packaged incident service', () => {
  test('a service redirect cannot supply a result from its target', ({ page }) =>
    mint({
      setup: () => showcase(page),
      exercise: ({ orders }) =>
        orders.getByRole('combobox', { name: 'Severity' }).selectOption('warning'),
      verify: async (_, { orders }) => {
        await expect(orders.getByRole('status')).toHaveText('⚠ Incidents unavailable')
        await expect(page.locator('#panel-orders')).toContainText('⚠ Request failed')
      },
    }))
  test('a lost exchange discloses the failure alongside the previous response age', ({ page }) =>
    mint({
      setup: async () => {
        const { checkout } = await showcase(page)
        await page.route('**/api/widget/requests/checkout', (route) => route.abort())
        return { checkout }
      },
      exercise: ({ checkout }) =>
        checkout.getByRole('combobox', { name: 'Severity' }).selectOption('critical'),
      verify: async (_, { checkout }) => {
        await expect(page.locator('#panel-checkout')).toContainText('⚠ Request failed')
        await expect(page.locator('#panel-checkout')).toContainText('Response just now')
        await expect(checkout.getByRole('status')).toHaveText('⚠ Incidents unavailable')
      },
    }))
  for (const width of [390, 1920])
    test(`keyboard severity filter at ${width}px`, ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width, height: width === 390 ? 844 : 1080 })
          const { checkout } = await showcase(page)
          const control = checkout.getByRole('combobox', { name: 'Severity' })
          await control.focus()
          return { checkout, control }
        },
        exercise: ({ control }) => control.press('ArrowDown'),
        verify: async (_, { checkout, control }) => {
          await expect(checkout.getByRole('status')).toHaveText('checkout stalled')
          await expect(control).toBeInViewport({ ratio: 1 })
          await expect(checkout.getByRole('status')).toBeInViewport({ ratio: 1 })
          await expect(
            page.locator('#panel-checkout').getByRole('button', { name: 'Details' }),
          ).toBeInViewport({ ratio: 1 })
        },
      }))
  test('downloaded diagnostics exclude the bearer and service response', ({ page }) =>
    mint({
      setup: async () => {
        await showcase(page)
        await page.getByRole('button', { name: /Diagnostics/ }).click()
      },
      exercise: async () => {
        const download = page.waitForEvent('download')
        await page.getByRole('button', { name: 'Download' }).click()
        return text(await (await download).createReadStream())
      },
      verify: (file) => {
        expect(JSON.parse(file).events.length).toBeGreaterThan(0)
        expect(file).not.toContain('fixture-incident-bearer')
        expect(file).not.toContain('public fixture detail')
      },
    }))
  test('severity selection updates only checkout while orders is pending', ({ page }) =>
    mint({
      setup: async () => {
        const { checkout, orders } = await showcase(page)
        const release = Promise.withResolvers<void>()
        const held = Promise.withResolvers<void>()
        await page.route('**/api/widget/requests/orders', async (route) => {
          const response = await route.fetch()
          held.resolve()
          await release.promise
          await route.fulfill({ response })
        })
        await orders.getByRole('combobox', { name: 'Severity' }).selectOption('critical')
        await held.promise
        return { checkout, orders, release }
      },
      exercise: ({ checkout }) =>
        checkout.getByRole('combobox', { name: 'Severity' }).selectOption('critical'),
      verify: async (_, { checkout, orders, release }) => {
        try {
          await expect(checkout.getByRole('status')).toHaveText('checkout stalled')
          await expect(orders.getByRole('status')).toHaveText('… Loading incidents')
        } finally {
          release.resolve()
        }
        await expect(orders.getByRole('status')).toHaveText('orders stalled')
      },
    }))
  test('domain error retains full JSON and neutral transport evidence', ({ page }) =>
    mint({
      setup: () => showcase(page),
      exercise: async ({ checkout }) => {
        const response = page.waitForResponse('**/api/widget/requests/checkout')
        await checkout.getByRole('combobox', { name: 'Severity' }).selectOption('warning')
        return (await response).json()
      },
      verify: async (reply, { checkout }) => {
        expect(reply).toEqual({
          state: 'received',
          result: {
            errors: [{ message: 'Incident feed incomplete' }],
            extensions: { trace: 'public fixture detail' },
          },
        })
        await expect(checkout.getByRole('status')).toHaveText('⚠ Incident feed incomplete')
        await expect(page.locator('#panel-checkout')).toContainText('Response just now')
        await expect(page.locator('#panel-checkout')).not.toContainText('Request failed')
      },
    }))
})
