import { mint } from '@continuous-excellence/testmints-js/playwright'
import { startDashboard } from '@continuous-excellence/ze-great-dashboard-client/testing/dashboard.mjs'
import { fixture } from '@continuous-excellence/ze-great-dashboard-client/testing/fixture.mjs'
import { expect, test } from '@playwright/test'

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
  await page.route('https://widgets.example.org/**', (route) =>
    route.fulfill({
      body: files.get(route.request().url()),
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
    }),
  )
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
    bearer: settings.bearers.queue,
  }
}

test.describe('Installed request widget', () => {
  test('shows the private reading and approved logo without exposing the bearer', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        const traffic = []
        page.on('console', (message) => traffic.push(message.text()))
        page.on('request', (request) =>
          traffic.push(JSON.stringify([request.url(), request.headers(), request.postData()])),
        )
        page.on('response', (response) => {
          if (response.url().includes('/api/') || response.request().isNavigationRequest())
            traffic.push(response.text().catch(() => ''))
        })
        return { ...(await queue(scope, page)), traffic }
      },
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api, output, frame, traffic, bearer }) => {
        await expect(output).toHaveText('3 open')
        await expect(frame.getByRole('img', { name: 'Team logo' })).toBeVisible()
        expect(api.calls[0]).toEqual({
          path: '/queue',
          body: '{"queue": "open"}',
          authorized: true,
        })
        expect((await Promise.all(traffic)).join('').includes(bearer)).toBe(false)
      },
    }))
  test('polling replaces the reading', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        const panel = await queue(scope, page)
        await page.goto(panel.host.url)
        await panel.output.getByText('3 open').waitFor()
        return panel
      },
      exercise: ({ api }) => {
        api.count = 7
      },
      verify: async (_, { output }) => {
        await expect(output).toHaveText('7 open')
      },
    }))
  test('credential revocation clears the last reading', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        const panel = await queue(scope, page)
        await page.goto(panel.host.url)
        await panel.output.getByText('3 open').waitFor()
        return panel
      },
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
  for (const [subject, status, calls] of [
    ['member', 200, 1],
    ['outsider', 403, 0],
  ]) {
    test(`proxy checks signed viewer ${subject}`, () =>
      mint({
        setup: async ({ scope }) => {
          const { settings, api, requireViewer } = await fixture(scope)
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
  test('preview off refuses widget grants', () =>
    mint({
      setup: async ({ scope }) => (await fixture(scope)).settings,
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
