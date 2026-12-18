import { createHash } from 'node:crypto'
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
    const response = await request('incidents', {severity})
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
  await page.route(url, (route) => route.fulfill({ headers: cors, body: source }))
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
        window.session.startWidget(
          document.querySelector('iframe'),
          widget,
          (evidence) => {
            status.textContent = evidence.failure ?? evidence.state
          },
          async (name, inputs, signal) => {
            const response = await fetch('/exchange', {
              method: 'POST',
              body: JSON.stringify({ name, inputs }),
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
          return route.fulfill({ json: call.inputs.severity === 'all' ? { count: 4 } : error })
        })
        await mount()
        await frame.getByText('{"count":4}').waitFor({ timeout: 4000 })
        return { frame, calls, error }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'Critical' }).click(),
      verify: async (_, { frame, calls, error }) => {
        await expect(frame.getByRole('status')).toHaveText(JSON.stringify(error))
        expect(calls).toEqual(
          ['all', 'critical'].map((severity) => ({ name: 'incidents', inputs: { severity } })),
        )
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
        await expect(page.getByRole('status')).toHaveText('integrity')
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
        const first=request('first',{})
        const second=await request('second',{})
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
        try { container.textContent=await request('incidents',{severity:'all'}) }
        catch(error) { container.textContent=error.message }
      }`,
        )
      },
      exercise: ({ mount }) => mount(),
      verify: async (_, { frame }) => {
        await expect(frame.locator('main')).toHaveText('Request failed')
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
