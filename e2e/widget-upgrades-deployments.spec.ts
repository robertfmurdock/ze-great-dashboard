import { readFileSync, writeFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page } from '@playwright/test'
import { reuseDashboardModules } from './dashboard-modules'
import { expectWidgetHeader, expectWidgetSpace, sizeWidget } from './widget-space'
import { file, test, transfers } from './widget-upgrade-support'

test.describe('packaged reading grants', () => {
  test.beforeEach(() => {
    writeFileSync(file('pipeline-status'), 'failed')
  })
  test('a new deployment without the grant withdraws the frame on the next poll', ({
    page,
    request,
  }) =>
    mint({
      setup: async () => {
        await page.clock.install()
        await page.goto('/boards/readings')
        await page
          .frameLocator('iframe[title="Widget for release"]')
          .getByText('Private release')
          .waitFor()
        await page.getByText('✕ Failed', { exact: true }).waitFor()
        writeFileSync(file('pipeline-status'), 'success')
        // Keep the same browser origin and open session across two independently booted configurations.
        await page.route('**/api/panel/readings/release', async (route) => {
          const response = await request.get(
            `${process.env.PW_TEST_HTTP_ORIGIN}/api/panel/readings/release`,
            {
              headers: { ...route.request().headers(), host: 'ungranted.dashboard.test' },
            },
          )
          await route.fulfill({ response })
        })
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async () => {
        await expect(page.getByText('⚠ Widget access denied')).toBeVisible()
        await expect(page.locator('iframe')).toHaveCount(0)
        await expect(page.getByText('Passed', { exact: true })).toBeVisible()
      },
    }))
  test('the current client can poll the private pipeline with incubation off', ({ page }) =>
    mint({
      setup: () => `${process.env.PW_TEST_ORIGIN}/boards/readings`,
      exercise: (url) => page.goto(url),
      verify: async () => {
        await expect(page.getByText('Failed', { exact: true })).toBeVisible()
      },
    }))
})

test.describe('directory image access', () => {
  test.beforeEach(async ({ page }) => {
    writeFileSync(file('avatars'), '')
    await reuseDashboardModules(page)
    const headers = { 'access-control-allow-origin': '*' }
    await page.route('https://directory.example.org/team.mjs', (route) =>
      route.fulfill({
        headers,
        path: 'examples/widgets/directory.mjs',
        contentType: 'text/javascript',
      }),
    )
    await page.route('https://directory.example.org/team.txt', (route) =>
      route.fulfill({ headers, body: 'Display an avatar using the member ID.' }),
    )
  })
  function traffic() {
    return readFileSync(file('avatars'), 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((row) => JSON.parse(row))
  }
  function approvedTeam(baseURL: string | undefined) {
    return new URL('/boards/team', baseURL?.replace('preview.', 'avatars.')).href
  }
  function directoryReading(frame: ReturnType<Page['frameLocator']>) {
    return frame.getByText(/Ada Chen · ⚠ Build failed/)
  }
  test('withdrawing avatar access restores the initial without contacting the provider again', ({
    page,
    baseURL,
  }) =>
    mint({
      setup: async () => {
        const frame = await openBoardAt(page, approvedTeam(baseURL))
        await directoryReading(frame).waitFor()
        await frame.getByRole('img', { name: 'Avatar for Ada Chen' }).waitFor()
        return traffic()
      },
      exercise: () => openBoardAt(page, '/boards/team'),
      verify: async (frame, approvedRequests) => {
        expect(approvedRequests).toEqual([{ path: '/avatar/7', privateHeaders: [] }])
        await expect(directoryReading(frame)).toBeVisible()
        await expect(frame.getByLabel('Initial for Ada Chen')).toHaveText('A')
        expect(traffic()).toEqual(approvedRequests)
      },
    }))
  test('redirect to an undeclared provider keeps the initial', ({ page, baseURL }) =>
    mint({
      setup: async () => {
        await page.route('**/api/widget/team/feed', async (route) => {
          const response = await route.fetch()
          const json = await response.json()
          json.result.avatar = json.result.avatar.replace('/7', '/redirect')
          await route.fulfill({ response, json })
        })
        return approvedTeam(baseURL)
      },
      exercise: (target) => openBoardAt(page, target),
      verify: async (frame) => {
        await expect(directoryReading(frame)).toBeVisible()
        await expect(frame.getByLabel('Initial for Ada Chen')).toHaveText('A')
        expect(traffic()).toEqual([{ path: '/avatar/redirect', privateHeaders: [] }])
      },
    }))
  test('an image grant cannot fetch, run scripts or load another host', ({ page, baseURL }) =>
    mint({
      setup: async () => {
        const frame = await openBoardAt(page, approvedTeam(baseURL))
        const avatar = frame.getByRole('img', { name: 'Avatar for Ada Chen' })
        await avatar.waitFor()
        const board = await page.evaluate(async () => (await fetch('/api/boards/team')).json())
        return { avatar, other: new URL(board.panels[0].request_widget.endpoint).origin }
      },
      exercise: ({ avatar, other }) =>
        avatar.evaluate(async (element, target) => {
          const provider = new URL((element as HTMLImageElement).src).origin
          const outcome = (node: HTMLImageElement | HTMLScriptElement, url: string) =>
            new Promise<string>((resolve) => {
              node.onload = () => resolve('loaded')
              node.onerror = () => resolve('blocked')
              node.src = url
              document.body.append(node)
            })
          return Promise.all([
            fetch(`${provider}/avatar/fetch`).then(
              () => 'loaded',
              () => 'blocked',
            ),
            outcome(document.createElement('script'), `${provider}/avatar/script`),
            outcome(new Image(), `${target}/avatar/direct`),
          ])
        }, other),
      verify: (results) => {
        expect(results).toEqual(['blocked', 'blocked', 'blocked'])
        expect(traffic()).toEqual([{ path: '/avatar/7', privateHeaders: [] }])
      },
    }))
  test('a redirected image frame cannot start an exchange', ({ page, baseURL }) =>
    mint({
      setup: async () => {
        const exchanges: string[] = []
        page.on('request', (request) => {
          if (request.url().includes('/api/widget/')) exchanges.push(request.url())
        })
        await page.route(
          '**/widget/v2?**',
          (route) =>
            route.fulfill({
              status: 302,
              headers: { location: `${route.request().url()}&image=https://other.example.org` },
            }),
          { times: 1 },
        )
        return {
          exchanges,
          target: approvedTeam(baseURL),
        }
      },
      exercise: ({ target }) => page.goto(target),
      verify: async (_, { exchanges }) => {
        await expect(page.getByText(/Widget navigated away/)).toBeVisible()
        expect(exchanges).toEqual([])
        expect(traffic()).toEqual([])
      },
    }))
  async function openBoardAt(page: Page, target: string) {
    await page.goto(target)
    return page.frameLocator('iframe[title="Widget for feed"]')
  }
})

test.describe('display-only publisher', () => {
  test.beforeEach(() => {
    writeFileSync(file('display-mode'), '')
    writeFileSync(file('display-transfers'), '')
    writeFileSync(file('pipeline-status'), 'failed')
  })
  for (const width of [796, 360])
    test(`display header leaves most of a ${width}px panel for the widget`, ({ page }) =>
      mint({
        setup: async () => {
          await page.goto('/boards/lobby')
          const panel = page.locator('#panel-weather')
          await panel.evaluate((node) => {
            node.style.gridColumn = '1 / -1'
            node.style.gridRow = 'auto'
          })
          const reading = page.frameLocator('iframe[title="Display for weather"]').getByText(/24°C/)
          await reading.waitFor()
          return { panel, reading }
        },
        exercise: ({ panel, reading }) => sizeWidget(panel, reading, width),
        verify: async (_, { panel, reading }) => {
          await expectWidgetSpace(panel, reading)
          const evidence = panel.getByText('External display · Content unverified')
          await expectWidgetHeader(panel, evidence, width)
        },
      }))
  const display = 'iframe[title="Display for weather"]'
  for (const width of [1280, 3840])
    test(`weather beside a failed pipeline at ${width}`, ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width, height: (width * 9) / 16 })
          await page.context().addCookies([
            {
              name: 'viewer',
              value: 'viewer-3841',
              url: new URL('/', process.env.PW_TEST_ORIGIN?.replace('public.', 'preview.')).href,
            },
          ])
          return '/boards/lobby'
        },
        exercise: (url) => page.goto(url),
        verify: async () => {
          const weather = page.frameLocator(display)
          await expect(weather.getByText(/Sample forecast/)).toBeVisible()
          await expect(page.getByText('Failed', { exact: true })).toBeVisible()
          await expect(page.getByText('External display · Content unverified')).toBeVisible()
          expect(
            await weather
              .locator('html')
              .evaluate((el) => [
                el.ownerDocument.title,
                el.ownerDocument.referrer,
                el.scrollHeight <= el.clientHeight,
              ]),
          ).toEqual(['Weather sample', '', true])
          expect(transfers('display-transfers').map((t) => [t.target, t.privateHeaders])).toEqual([
            ['/pages/weather.html', []],
          ])
        },
      }))
  test('withdrawal blocks publisher contact on reload', ({ page, request }) =>
    mint({
      setup: async () => {
        await page.goto('/boards/lobby')
        await page
          .frameLocator(display)
          .getByText(/Sample forecast/)
          .waitFor()
        await page.route('**/api/boards/lobby', async (route) => {
          const response = await request.get(
            `${process.env.PW_TEST_HTTP_ORIGIN}/api/boards/lobby`,
            { headers: { ...route.request().headers(), host: 'ungranted.dashboard.test' } },
          )
          await route.fulfill({ response })
        })
        writeFileSync(file('display-transfers'), '')
      },
      exercise: () => page.reload(),
      verify: async () => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Page approval unconfirmed' }),
        ).toBeVisible()
        await expect(page.locator(display)).toHaveCount(0)
        expect(readFileSync(file('display-transfers'), 'utf8')).toBe('')
      },
    }))
  test('publisher cannot post to the proxy', ({ page, request }) =>
    mint({
      setup: async () => {
        await page.goto('/boards/lobby')
        const weather = page.frameLocator(display).getByText(/Sample forecast/)
        await weather.waitFor()
        writeFileSync(file('display-upstream'), '')
        const path = '/api/widget/lobby/weather'
        const url = `https://preview.dashboard.test${path}`
        // Terminate HTTPS at the test boundary, preserving the browser's cross-site headers.
        await page.route(url, async (route) => {
          const response = await request.post(process.env.PW_TEST_HTTP_ORIGIN + path, {
            headers: { ...(await route.request().allHeaders()), host: 'preview.dashboard.test' },
            data: route.request().postData() ?? '',
          })
          await route.fulfill({ response })
        })
        return { weather, url, response: page.waitForResponse(url, { timeout: 4000 }) }
      },
      exercise: ({ weather, url }) =>
        weather.evaluate(async (_, url) => {
          await fetch(url, { method: 'POST', mode: 'no-cors', body: '{}' })
        }, url),
      verify: async (_, { response }) => {
        // A simple cross-origin POST cannot carry the proxy's application/json content type.
        expect((await response).status()).toBe(415)
        expect(readFileSync(file('display-upstream'), 'utf8')).toBe('')
      },
    }))
  test('an administrator pin checks HTML but gives the display no Dashboard channel', ({ page }) =>
    mint({
      setup: async () => {
        const exchanges: string[] = []
        page.on('request', (request) => {
          if (new URL(request.url()).pathname.startsWith('/api/widget/'))
            exchanges.push(request.url())
        })
        await page.addInitScript(() => {
          if (window === parent) return
          const direct: unknown[] = []
          Object.assign(window, { displayMessages: direct })
          window.addEventListener('message', ({ data }) => direct.push(data))
        })
        await page.goto('/boards/checked')
        const forecast = page.frameLocator(display).getByText(/Sample forecast/)
        await forecast.waitFor()
        // Register last, so each marker follows any synchronous reply on its own channel.
        await page.evaluate(() =>
          window.addEventListener('message', (event) => {
            if (event.data !== 'widget-page-v1') return
            const child = event.source as Window
            child.postMessage('window done', event.origin)
            event.ports[0].postMessage('port done')
          }),
        )
        return { exchanges, forecast }
      },
      exercise: ({ forecast }) =>
        forecast.evaluate(async () => {
          const { port1, port2 } = new MessageChannel()
          const replies: unknown[] = []
          const portDone = new Promise<void>((resolve) => {
            port1.onmessage = ({ data }) => (data === 'port done' ? resolve() : replies.push(data))
          })
          const windowDone = new Promise<void>((resolve) => {
            window.addEventListener('message', ({ data }) => {
              if (data === 'window done') resolve()
            })
          })
          parent.postMessage('widget-page-v1', '*', [port2])
          await Promise.all([portDone, windowDone])
          const { displayMessages } = window as Window & { displayMessages: unknown[] }
          return { direct: displayMessages, replies }
        }),
      verify: async (messages, { exchanges, forecast }) => {
        await expect(forecast).toBeVisible()
        expect(messages).toEqual({ direct: ['window done'], replies: [] })
        expect(exchanges).toEqual([])
        expect(transfers('display-transfers').map((t) => [t.target, t.privateHeaders])).toEqual([
          ['/pages/weather.html?pinned', []],
          ['/pages/weather.html?pinned', []],
        ])
      },
    }))
  for (const mode of ['weatherHtml', 'html'])
    test(`blocks ${mode} before navigation`, ({ page }) =>
      mint({
        setup: () => writeFileSync(file('display-mode'), mode),
        exercise: () => page.goto('/boards/checked'),
        verify: async () => {
          await expect(
            page.getByRole('alert').filter({ hasText: 'Page verification failed' }),
          ).toBeVisible()
          expect(transfers('display-transfers').filter((t) => t.name === 'html')).toHaveLength(1)
          await expect(page.locator(display)).toHaveCount(0)
        },
      }))
})

test.describe('administrator-approved releases', () => {
  for (const [from, to, before, after] of [
    ['page-restored', 'page-fixed', 'No incidents', 'Incident feed incomplete'],
    ['page-fixed', 'page-restored', 'Incident feed incomplete', 'No incidents'],
    ['restored', 'fixed', 'No incidents', 'Incident feed incomplete'],
    ['fixed', 'restored', 'Incident feed incomplete', 'No incidents'],
  ] as const) {
    test(`reloads the ${to} deployment with its exact grant`, ({ page, request: proxy }) =>
      mint({
        setup: async () => {
          await page.goto(
            process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', `${from}.dashboard.test`) +
              '/boards/requests',
          )
          const frame = page.frameLocator('iframe[title="Widget for checkout"]')
          await frame.getByText(before, { exact: true }).waitFor({ timeout: 12000 })
          await page.route('**/api/**', async (route) => {
            const request = route.request()
            const url = new URL(request.url())
            const response = await proxy.fetch(
              process.env.PW_TEST_HTTP_ORIGIN + url.pathname + url.search,
              {
                method: request.method(),
                data: request.postDataBuffer() ?? undefined,
                headers: { ...request.headers(), host: `${to}.dashboard.test` },
              },
            )
            await route.fulfill({ response })
          })
          return frame
        },
        exercise: async (frame) => {
          await page.reload()
          return frame
        },
        verify: async (frame) => {
          await expect(frame.getByText(after, { exact: true })).toBeVisible()
        },
      }))
  }
})

test.describe('administrator-approved production release cache', () => {
  test.afterEach(() => {
    writeFileSync(file('withdrawal'), '')
  })
  const message = 'Incident feed incomplete'
  async function warmRelease(page: Page) {
    await page.goto(
      process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'fixed.dashboard.test') +
        '/boards/requests',
    )
    const reading = page
      .frameLocator('iframe[title="Widget for checkout"]')
      .getByText(message, { exact: true })
    await reading.waitFor({ timeout: 12000 })
    writeFileSync(file('release-log'), '')
    return reading
  }
  const validator = expect.stringMatching(/^".+"$/)
  const policy = { name: 'policy.txt', status: 200 }
  const entry = { name: 'entry.mjs', validator, status: 304 }
  test('reload a retained release', ({ page }) =>
    mint({
      setup: () => warmRelease(page),
      exercise: () => page.reload(),
      verify: async (_, reading) => {
        await expect(reading).toBeVisible()
        expect(transfers('release-log')).toEqual([
          policy,
          entry,
          { name: 'error.mjs', validator, status: 304 },
        ])
      },
    }))
  for (const [name, warning, requests] of [
    [
      'error.mjs',
      'Widget module unavailable',
      [policy, entry, { name: 'error.mjs', validator, status: 404 }],
    ],
    ['policy.txt', 'Widget policy download failed', [{ name: 'policy.txt', status: 404 }]],
  ] as const) {
    test(`reload after withdrawing ${name}`, ({ page }) =>
      mint({
        setup: async () => {
          const reading = await warmRelease(page)
          writeFileSync(file('withdrawal'), `/incidents/2/${name}`)
          return reading
        },
        exercise: () => page.reload(),
        verify: async (_, reading) => {
          await expect(page.getByRole('alert')).toContainText(warning)
          await expect(reading).toHaveCount(0)
          expect(transfers('release-log')).toEqual(requests)
        },
      }))
  }
})
