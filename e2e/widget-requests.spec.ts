import { createHash } from 'node:crypto'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { build } from 'vite'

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

let browserSession: string
test.beforeAll(async () => {
  browserSession = await bundleSession()
})

async function session(page: Page, source = incidents, integrity = digest(source)) {
  await page.route(url, (route) =>
    route.fulfill({ headers: cors, contentType: 'text/javascript', body: source }),
  )
  await page.route(`${url}.txt`, (route) => route.fulfill({ headers: cors, body: policy }))
  await page.goto('/api/client')
  await page.setContent('<iframe sandbox="allow-scripts"></iframe>')
  await page.addScriptTag({ content: browserSession })
  const widget = {
    url,
    integrity,
    security_policy: { url: `${url}.txt`, integrity: digest(policy) },
  }
  return {
    frame: page.frameLocator('iframe'),
    mount: () =>
      page.evaluate((widget) => {
        const status = document.body.appendChild(document.createElement('output'))
        window.liveWidget = window.session.startWidget(
          document.querySelector('iframe'),
          widget,
          (evidence) => {
            status.textContent = evidence.failure ?? evidence.state
          },
          async (body, signal) => {
            const response = await fetch('/exchange', {
              method: 'POST',
              body,
              signal,
            })
            return response.json()
          },
        )
      }, widget),
  }
}

test.describe('private request session with packaged frame', () => {
  test('mount requests incidents without a pushed reading', ({ page }) =>
    mint({
      setup: async () => {
        await page.route('**/exchange', (route) => route.fulfill({ json: { count: 4 } }))
        return session(page)
      },
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame }) => {
        await expect(frame.getByRole('status')).toHaveText('{"count":4}')
      },
    }))
  test('selection returns the complete application error on the initiating port', ({ page }) =>
    mint({
      setup: async () => {
        const { frame, mount } = await session(page)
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
        await frame.getByText('{"count":4}').waitFor({ timeout: 4000 })
        return { frame, calls, error }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'Critical' }).click(),
      verify: async (_, { frame, calls, error }) => {
        await expect(frame.getByRole('status')).toHaveText(JSON.stringify(error))
        expect(calls).toEqual(['all', 'critical'].map((severity) => ({ severity })))
      },
    }))
  test('closing a session aborts its pending request while the replacement mounts', ({ page }) =>
    mint({
      setup: async () => {
        const { mount } = await session(page)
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
        await mount()
        await pending.promise
        const aborted = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/exchange'))
        await page.route('**/exchange', (route) => route.fulfill({ json: { count: 2 } }))
        return { mount, aborted, release }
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
      verify: async (_, { aborted, release }) => {
        try {
          expect((await aborted).failure()?.errorText).toContain('ABORTED')
        } finally {
          release.resolve()
        }
        await expect(page.frameLocator('iframe').getByRole('status')).toHaveText('{"count":2}')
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
        return { ...(await session(page, `${incidents} `, digest(incidents))), calls }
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
        const { frame, mount } = await session(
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
        await page.route('**/exchange', (route) =>
          route.fulfill({ body: 'private failure diagnostics' }),
        )
        return session(
          page,
          `export async function render({container,request}) {
        try { container.textContent=await request('{}') }
        catch(error) { container.textContent=error.message }
      }`,
        )
      },
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame }) => {
        await expect(frame.locator('main')).toHaveText('Request failed')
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
          return { ...(await session(page, code)), attempts }
        },
        exercise: ({ mount }) => mount(),
        verify: async (_, { attempts }) => {
          await expect(page.getByRole('status')).toHaveText(failure)
          expect(attempts).toEqual([])
        },
      }))

  test('the import map nonce cannot run inline widget scripts', ({ page }) =>
    mint({
      setup: () =>
        session(
          page,
          `export function render({container}){
        container.textContent='Blocked'
        const script=document.createElement('script')
        script.nonce=document.querySelector('script').nonce
        script.textContent="document.querySelector('main').textContent='Executed'"
        document.head.append(script)
      }`,
        ),
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame }) => {
        await expect(frame.getByRole('main')).toHaveText('Blocked')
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
          ...(await session(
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
  test('an attempted panel override stays on the initiating route', ({ page }) =>
    mint({
      setup: async () => {
        const code = `export async function render({container,request}){
       try { await request(JSON.stringify({panel:'orders'}));container.textContent='Accepted' }
       catch { container.textContent='Denied' }
      }`
        await page.route('**/api/boards/requests', async (route) => {
          const board = await (await route.fetch()).json()
          const [checkout] = board.panels
          const binding = checkout.request_widget
          const manifest = JSON.parse(binding.manifest)
          manifest.widget.integrity = digest(code)
          binding.manifest = JSON.stringify(manifest)
          binding.integrity = digest(binding.manifest)
          await route.fulfill({ json: { panels: [checkout] } })
        })
        await page.route(url, (route) =>
          route.fulfill({ headers: cors, contentType: 'text/javascript', body: code }),
        )
        await page.route('https://widgets.example.org/incidents.txt', (route) =>
          route.fulfill({ headers: cors, path: 'examples/widgets/incidents.txt' }),
        )
        const paths: string[] = []
        page.on('request', (r) => {
          if (r.url().includes('/api/widget/')) paths.push(new URL(r.url()).pathname)
        })
        return { paths }
      },
      exercise: () => page.goto('/boards/requests'),
      verify: async (_, { paths }) => {
        await expect(page.frameLocator('iframe').locator('main')).toHaveText('Denied')
        expect(paths).toEqual(['/api/widget/requests/checkout'])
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
  test('silent widget exchanges become stale after two minutes', ({ page }) =>
    mint({
      setup: async () => {
        await page.clock.install()
        await showcase(page)
        return { panel: page.locator('#panel-checkout') }
      },
      exercise: () => page.clock.fastForward(130000),
      verify: async (_, { panel }) => {
        await expect(panel).toContainText('⚠ Exchange stale')
        await expect(panel).toContainText('Response 2m ago')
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
            page.locator('#panel-checkout').getByText('◇ Widget interpretation'),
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
        await expect(page.getByText('Widget interpretation', { exact: false })).toHaveCount(2)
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
