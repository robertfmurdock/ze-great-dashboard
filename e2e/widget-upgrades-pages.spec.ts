import { readFileSync, writeFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Locator, type Page, type Route } from '@playwright/test'
import { reuseDashboardModules } from './dashboard-modules'
import { observeScriptRefusals } from './widget-probe'
import { expectWidgetSpace, sizeWidget, sizeWidgetSlot } from './widget-space'
import {
  file,
  openBoard,
  transfers as readTransfers,
  test,
  watchForTampering,
} from './widget-upgrade-support'

const transfers = () => readTransfers('pages-transfers')
test.beforeEach(() => {
  writeFileSync(file('pages-mode'), '')
  writeFileSync(file('pages-transfers'), '')
})

test.describe('pinned imports', () => {
  test('rejects an unmapped sibling without fetching it', ({ page }) =>
    mint({
      setup: async () => {
        const entry = page.waitForRequest('**/names.js')
        const frame = await openBoard(page, 'names')
        const publisher = new URL((await entry).url()).origin
        const button = frame.getByRole('button', { name: 'simple style local jsx client' })
        await button.waitFor()
        const requests: string[] = []
        page.on('request', (request) => {
          if (new URL(request.url()).origin === publisher) requests.push(request.url())
        })
        return { frame, button, requests }
      },
      exercise: ({ button }) => button.click(),
      verify: async (_, { frame, requests }) => {
        await expect(frame.getByRole('button', { name: 'unresolved' })).toBeVisible()
        expect(requests).toEqual([])
      },
    }))
  test('entry, static and deferred imports preserve exact public queries', ({ page }) =>
    mint({
      setup: async () => {
        const frame = await openBoard(page, 'variants')
        return { frame }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'static' }).click(),
      verify: async (_, { frame }) => {
        await expect(frame.getByRole('button', { name: 'deferred' })).toBeVisible()
        expect(transfers().map((t) => t.target)).toEqual([
          '/policy-query.txt',
          '/entry.js?build=1',
          '/variant.js?k=b&k=a%2Fb',
          '/variant.js?k=a%2Fb&k=b',
        ])
      },
    }))
  for (const [id, mode, reason, target] of [
    ['names', 'replace-jsx', 'substituted bytes at a mapped subpath', '/jsx.js'],
    ['variants', 'substitute', 'substituted bytes at a listed query', '/variant.js?k=b&k=a%2Fb'],
  ] as const)
    test(`blocks ${reason} before execution`, ({ page }) =>
      mint({
        setup: async () => {
          writeFileSync(file('pages-mode'), mode)
          return watchForTampering(page)
        },
        exercise: () => openBoard(page, id),
        verify: async (_, evaluations) => {
          await expect(
            page.getByRole('alert').filter({ hasText: 'Widget module unavailable' }),
          ).toBeVisible()
          expect(transfers()).toContainEqual(
            expect.objectContaining({ target, status: 200, substituted: true }),
          )
          expect(evaluations).toEqual([])
        },
      }))
  test('blocks unlisted query before contact', ({ page }) =>
    mint({
      setup: async () => ({
        blocked: await observeScriptRefusals(page),
        evaluations: watchForTampering(page),
      }),
      exercise: () => openBoard(page, 'unlisted'),
      verify: async (_, { blocked, evaluations }) => {
        await expect(page.getByRole('alert')).toContainText('Widget module unavailable')
        await expect.poll(() => blocked).toEqual([expect.stringMatching(/\/variant\.js\?k=other$/)])
        expect(transfers().map((t) => t.target)).toEqual(['/policy-query.txt', '/entry.js?build=2'])
        expect(evaluations).toEqual([])
      },
    }))
})

test.describe('publisher pages', () => {
  const history = (page: Page) => page.frameLocator('iframe[title="Widget for page"]')
  const show = (page: Page) => history(page).getByRole('button', { name: 'Show history' })
  test.beforeEach(() => {
    writeFileSync(file('history-responses'), '')
  })
  test('approved page and host disclose a refused exchange without a bearer', ({ page, baseURL }) =>
    mint({
      setup: async () => {
        const config = page.waitForResponse('**/api/boards/v1')
        await page.goto(new URL('/boards/v1', baseURL?.replace('preview.', 'avatars.')).href)
        await show(page).waitFor()
        const board = await (await config).json()
        const approval = board.panels.find((p: { id: string }) => p.id === 'page').request_widget
          .pageApproved
        return { approval, reply: page.waitForResponse('**/api/widget/v1/page') }
      },
      exercise: () => show(page).click(),
      verify: async (_, context) => {
        expect(context.approval).toBe(true)
        expect((await context.reply).status()).toBe(403)
        await expect(history(page).getByRole('status')).toHaveText('⚠ History unavailable')
        const panel = page.locator('#panel-page')
        await expect(panel).toContainText('⚠ Request failed')
        await expect(panel).not.toContainText('No response yet')
      },
    }))
  test('history recovers in the same page after upstream rejection', ({ page }) =>
    mint({
      setup: async () => {
        writeFileSync(file('pages-mode'), 'reject-history')
        await openBoard(page, 'v1')
        await show(page).click()
        await history(page).getByText('⚠ History unavailable').waitFor()
        const panel = page.locator('#panel-page')
        const before = await panel.innerText()
        const frame = page.frames().find((f) => f.url().endsWith('/pages/v1.html'))
        writeFileSync(file('pages-mode'), '')
        return { panel, before, frame }
      },
      exercise: () => show(page).click(),
      verify: async (_, { panel, before, frame }) => {
        expect(before).toContain('Request failed')
        expect(before).not.toContain('No response yet')
        await expect(history(page).getByRole('status')).toHaveText('1 · 3 · 2')
        expect(frame?.isDetached()).toBe(false)
        await expect(panel).toContainText('Response just now')
        await expect(panel).not.toContainText('Request failed')
        expect(readFileSync(file('history-responses'), 'utf8')).toBe('401\n200\n')
      },
    }))
  for (const [version, result, chart] of [
    ['v1', '1 · 3 · 2', 0],
    ['v2', '2026-12-17 ▮▮▮', 1],
  ] as const) {
    test(`${version} displays the selected history`, ({ page }) =>
      mint({
        setup: async () => {
          const moduleFrame = await openBoard(page, version)
          await show(page).waitFor()
          const before = transfers()
          const call = page.waitForRequest(`**/api/widget/${version}/page`)
          return { before, call, moduleFrame }
        },
        exercise: () => show(page).click(),
        verify: async (_, { before, call, moduleFrame }) => {
          await expect(history(page).getByRole('status')).toContainText(result)
          await expect(
            moduleFrame.getByRole('button', { name: 'simple style local jsx client' }),
          ).toBeVisible()
          expect(before.filter((t) => t.name === 'pageChart')).toHaveLength(0)
          expect(transfers().filter((t) => t.name === 'pageChart')).toHaveLength(chart)
          expect(
            transfers()
              .filter((t) => t.name === 'html')
              .flatMap((t) => t.privateHeaders),
          ).toEqual([])
          expect(
            await history(page)
              .getByRole('status')
              .evaluate((el) => el.getBoundingClientRect().bottom <= window.innerHeight),
          ).toBe(true)
          const request = await call
          expect(JSON.parse(request.postDataJSON().body)).toEqual({
            query:
              'query History($service: String!) { incidentDays(service: $service) { date count } }',
            variables: { service: 'checkout' },
          })
          expect(
            JSON.stringify([
              request.headers(),
              request.postDataJSON(),
              await page.evaluate(() => window.env),
            ]),
          ).not.toContain('fixture-incident-bearer')
        },
      }))
  }
  const warnings = (page: Page) => page.getByRole('button', { name: 'Warnings (1)' })
  const dialog = (page: Page) => page.getByRole('dialog', { name: 'Warnings' })
  function deniedUrl(baseURL: string | undefined) {
    return new URL('/boards/v1', baseURL?.replace('preview.', 'ungranted.')).href
  }
  test.describe('warning access', () => {
    test.use({ hasTouch: true })
    for (const [input, open] of [
      ['keyboard', (button: Locator) => button.press('Enter')],
      ['touch', (button: Locator) => button.tap()],
    ] as const) {
      test(input, ({ page, baseURL }) =>
        mint({
          setup: async () => {
            await page.goto(deniedUrl(baseURL))
            return warnings(page)
          },
          exercise: open,
          verify: async () => {
            const details = dialog(page)
            await expect(details).toContainText('page — Page approval unconfirmed')
            await expect(details).toContainText('Ask the board administrator')
            await expect(details).not.toContainText(/layout|Security|fixture-incident-bearer/i)
          },
        }),
      )
    }
  })
  test('restoring approval leaves only the overlap after reload', ({ page, request }) =>
    mint({
      setup: async () => {
        const response = await request.get(`${process.env.PW_TEST_HTTP_ORIGIN}/api/boards/v1`, {
          headers: { host: 'preview.dashboard.test' },
        })
        const board = await response.json()
        for (const panel of board.panels) panel.position = { x: 0, y: 0, w: 6, h: 6 }
        const binding = board.panels[0].request_widget
        const approval = binding.pageApproved
        delete binding.pageApproved
        await page.route('**/api/boards/v1', (route) => route.fulfill({ json: board }))
        await openBoard(page, 'v1')
        await page.getByRole('button', { name: 'Warnings (2)' }).waitFor()
        binding.pageApproved = approval
      },
      exercise: () => page.reload(),
      verify: async () => {
        await expect(show(page)).toBeVisible()
        await expect(warnings(page)).toBeVisible()
        await expect(page.getByRole('alert')).toHaveCount(0)
      },
    }))
  test('withdrawing approval from a warning-free board stops publisher contact', ({
    page,
    baseURL,
  }) =>
    mint({
      setup: async () => {
        await openBoard(page, 'v1')
        await show(page).waitFor()
        const approvedWarnings = await page.getByRole('button', { name: /Warnings/ }).count()
        const contacts: string[] = []
        page.on('request', (r) => {
          if (r.url().includes('/pages/') || r.url().endsWith('/api/widget/v1/page'))
            contacts.push(r.url())
        })
        return { contacts, approvedWarnings, url: deniedUrl(baseURL) }
      },
      exercise: ({ url }) => page.goto(url),
      verify: async (_, { contacts, approvedWarnings }) => {
        expect(approvedWarnings).toBe(0)
        await expect(page.getByRole('alert')).toHaveText(
          '⚠ Page approval unconfirmed. See Warnings',
        )
        await expect(page.getByTitle('Widget for page')).toHaveCount(0)
        expect(contacts).toEqual([])
      },
    }))
  for (const [name, path, reason] of [
    ['policy mismatch', 'policy.txt', 'Widget policy integrity check failed'],
    ['HTML mismatch', 'v1.html', 'Page verification failed'],
  ] as const)
    test(name, ({ page }) =>
      mint({
        setup: async () => {
          await page.route(`**/pages/${path}`, (r) =>
            r.fulfill({ headers: { 'access-control-allow-origin': '*' }, body: 'changed' }),
          )
        },
        exercise: () => openBoard(page, 'v1'),
        verify: async () => {
          await expect(page.getByRole('alert').filter({ hasText: reason })).toBeVisible()
          await expect(page.getByTitle('Widget for page')).toHaveCount(0)
        },
      }),
    )
  test('correct HTML without CORS cannot start', ({ page }) =>
    mint({
      setup: () => writeFileSync(file('pages-mode'), 'noPageCors'),
      exercise: () => openBoard(page, 'v1'),
      verify: async () => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Page verification failed' }),
        ).toBeVisible()
        await expect(page.getByTitle('Widget for page')).toHaveCount(0)
      },
    }))
  test('redirect cannot render dashboard HTML beside a working module', ({ page, baseURL }) =>
    mint({
      setup: async () => {
        const destination = new URL('/boards/preview', baseURL).href
        await page.route('**/pages/v1.html', (route) =>
          route.request().isNavigationRequest()
            ? route.fulfill({ status: 302, headers: { location: destination } })
            : route.continue(),
        )
        // Chromium commits an error document when the destination refuses framing.
        const redirected = page.waitForRequest(destination)
        const committed = page.waitForEvent(
          'framenavigated',
          (frame) => frame.url() === destination || frame.url().startsWith('chrome-error:'),
        )
        return { destination, redirected, committed }
      },
      exercise: () => openBoard(page, 'v1'),
      verify: async (moduleFrame, { destination, redirected, committed }) => {
        await redirected
        expect((await committed).url()).not.toBe(destination)
        await expect(
          moduleFrame.getByRole('button', { name: 'simple style local jsx client' }),
        ).toBeVisible()
      },
    }))
  async function observeGreeting(page: Page) {
    await page.clock.install()
    await page.addInitScript(() =>
      window.addEventListener('message', (event) => {
        if (event.data === 'widget-page-v1') document.title = 'Greeting received'
      }),
    )
  }
  async function expectTimeout(page: Page) {
    await expect(page).toHaveTitle('Greeting received')
    await expect(
      page
        .frameLocator('iframe[title="Widget for feed"]')
        .getByRole('button', { name: 'simple style local jsx client' }),
    ).toBeVisible()
    await page.clock.fastForward(8000)
    await expect(page.getByRole('alert').filter({ hasText: 'Widget timed out' })).toBeVisible()
  }
  test('ignores a greeting after a redirect to a different origin', ({ page }) =>
    mint({
      setup: async () => {
        await observeGreeting(page)
        writeFileSync(file('pages-mode'), 'pageRedirect')
      },
      exercise: () => openBoard(page, 'v1'),
      verify: () => expectTimeout(page),
    }))
  test('ignores a greeting from a sibling on the approved origin', ({ page }) =>
    mint({
      setup: async () => {
        await observeGreeting(page)
        await page.route('**/pages/v1.html', (r) =>
          r.request().isNavigationRequest()
            ? r.fulfill({ contentType: 'text/html', body: 'Idle' })
            : r.continue(),
        )
        await openBoard(page, 'v1')
        await history(page).getByText('Idle').waitFor({ state: 'attached' })
        return page.getByTitle('Widget for page')
      },
      exercise: (frame) =>
        frame.evaluate((element) => {
          const sibling = document.createElement('iframe')
          sibling.src = new URL('v2.html', (element as HTMLIFrameElement).src).href
          document.body.append(sibling)
        }),
      verify: () => expectTimeout(page),
    }))
  test('navigation closes the page', ({ page }) =>
    mint({
      setup: async () => {
        await openBoard(page, 'v1')
        await show(page).waitFor()
      },
      exercise: () => show(page).evaluate(() => location.assign('about:blank')),
      verify: async () => {
        await expect(page.getByText(/Widget navigated away/)).toBeVisible()
      },
    }))
  async function waitingHistoryPanel(page: Page, width: number) {
    await openBoard(page, 'v1')
    await show(page).waitFor()
    const panel = page.locator('#panel-page')
    await sizeWidgetSlot(panel, width)
    await panel.getByText('… No response yet').waitFor()
    return panel
  }

  test('combined warnings leave the wrapped Details button above the page', ({ page }) =>
    mint({
      setup: async () => {
        await page.clock.install()
        const panel = await waitingHistoryPanel(page, 360)
        await show(page).click()
        await history(page).getByText('1 · 3 · 2').waitFor()
        await page.route('**/api/widget/v1/page', (route) => route.fulfill({ status: 403 }))
        await show(page).click()
        await panel.getByText('⚠ Request failed').waitFor()
        return panel
      },
      exercise: () => page.clock.fastForward(130_000),
      verify: async (_, panel) => {
        await expect(panel.getByText('⚠ Exchange stale')).toBeInViewport({ ratio: 1 })
        await expect(panel.getByText('⚠ Request failed')).toBeInViewport({ ratio: 1 })
        const details = await panel.getByRole('button', { name: 'Details' }).boundingBox()
        const frame = await panel.locator('iframe').boundingBox()
        if (!details || !frame) throw Error('Missing Details or widget')
        expect(details.y + details.height).toBeLessThanOrEqual(frame.y)
      },
    }))
  for (const width of [796, 360])
    test(`the first response keeps the ${width}px page in place`, ({ page }) =>
      mint({
        setup: async () => {
          const panel = await waitingHistoryPanel(page, width)
          const frame = panel.locator('iframe')
          return { panel, frame, waiting: await frame.boundingBox() }
        },
        exercise: () => show(page).click(),
        verify: async (_, { panel, frame, waiting }) => {
          await expect(panel.getByText('Response just now')).toBeAttached()
          await expect(history(page).getByText('1 · 3 · 2')).toBeVisible()
          expect(waiting).not.toBeNull()
          expect(await frame.boundingBox()).toEqual(waiting)
        },
      }))
  async function openHistoryPanel(page: Page) {
    await reuseDashboardModules(page)
    const resource = 'f64cd872-01cd-4f27-b932-09d763bff158'
    const host = 'current-pairs.production.services.example.org'
    await page.route('**/api/boards/v1', async (route) => {
      const board = await (await route.fetch()).json()
      const panel = board.panels.find((item: { id: string }) => item.id === 'page')

      Object.assign(panel.request_widget, { resource, endpoint: `https://${host}/query` })
      await route.fulfill({ json: { panels: [panel] } })
    })
    await openBoard(page, 'v1')
    await show(page).waitFor()
    return { panel: page.locator('#panel-page'), resource, host }
  }
  test('public viewers can inspect the exact request resource with the keyboard', ({ page }) =>
    mint({
      setup: () => openHistoryPanel(page),
      exercise: ({ panel }) => panel.getByRole('button', { name: 'Details' }).press('Enter'),
      verify: async (_, { panel, resource, host }) => {
        await expect(panel.getByText(resource, { exact: true })).toBeVisible()
        await expect(panel.getByText(host, { exact: true })).toBeVisible()
        await expect(panel.getByText(/The widget interprets/)).toBeVisible()
      },
    }))
  for (const width of [796, 360])
    test(`failed first request leaves most of a ${width}px panel for the page`, ({ page }) =>
      mint({
        setup: async () => {
          await page.route('**/api/widget/v1/page', (r) => r.fulfill({ status: 403 }))
          const { panel } = await openHistoryPanel(page)
          const reading = history(page).getByRole('status')
          await sizeWidget(panel, reading, width)
          return { panel, reading }
        },
        exercise: () => show(page).click(),
        verify: async (_, { panel, reading }) => {
          const status = panel.getByRole('status', { name: 'Request status' })
          await expect(status).toHaveText('⚠ Request failed')
          await expect(status.getByText('⚠ Request failed')).toBeInViewport({ ratio: 1 })
          await expect(reading).toContainText('History unavailable')
          await expectWidgetSpace(panel, reading)
          await expect(panel).not.toContainText(/Page ready|No response yet/)
        },
      }))
  test('a reply stays visible when it becomes stale at two minutes', ({ page }) =>
    mint({
      setup: async () => {
        await page.clock.install()
        await openBoard(page, 'v1')
        await show(page).waitFor()
        const received = Date.now()
        await page.clock.setFixedTime(received)
        await show(page).press('Enter')
        await history(page).getByText('1 · 3 · 2').waitFor()
        const status = page.locator('#panel-page').getByRole('status', { name: 'Request status' })
        async function refreshAtAge(milliseconds: number) {
          await page.clock.setFixedTime(received + milliseconds)
          await page.clock.fastForward(10_000)
        }
        await refreshAtAge(110_000)
        await status.getByText('Response 1m ago').waitFor()
        return { refreshAtAge, status, previous: await status.textContent() }
      },
      exercise: ({ refreshAtAge }) => refreshAtAge(120_000),
      verify: async (_, { status, previous }) => {
        expect(previous).not.toContain('Exchange stale')
        await expect(status.getByText('⚠ Exchange stale')).toBeVisible()
        await expect(status).toContainText('Response 2m ago')
        await expect(history(page).getByText('1 · 3 · 2')).toBeVisible()
      },
    }))
})

test.describe('compact two-row request panel', () => {
  const refreshedName = 'Gia'
  const groups = [
    ['Amira', 'Byron'],
    ['Carlos', 'Diana'],
    ['Evelyn', 'Felix'],
  ] as const
  const laptop = { width: 1366, height: 768 }
  const desktop = { width: 1720, height: 1440 }
  const roster = (page: Page) => page.frameLocator('iframe[title="Widget for On call"]')
  const endpoint = '**/api/widget/roster/page'
  test.beforeEach(async ({ page }) => {
    await page.route(endpoint, (r) => r.fulfill({ json: { state: 'received', result: groups } }))
  })

  test('all three groups fit without scrolling on a laptop', ({ page }) =>
    mint({
      setup: () => page.setViewportSize(laptop),
      exercise: () => page.goto('/boards/roster'),
      verify: async () => {
        for (const name of groups.flat()) {
          await expect(roster(page).getByText(name, { exact: true })).toBeInViewport({ ratio: 1 })
        }
      },
    }))

  test('a pending refresh stays connected through a round trip to laptop size', ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize(desktop)
        await page.goto('/boards/roster')
        await roster(page).getByText(groups[0][0]).waitFor()
        const frame = page.frame({ url: /roster\.html$/ })
        if (!frame) throw Error('Missing roster')
        const pending = Promise.withResolvers<Route>()
        await page.route(endpoint, (route) => pending.resolve(route), { times: 1 })
        await frame.getByRole('button', { name: 'Refresh' }).click()
        return {
          frame,
          reply: await pending.promise,
          desktopWidth: await frame.evaluate(() => innerWidth),
        }
      },
      exercise: async ({ frame, reply }) => {
        await page.setViewportSize({ width: laptop.width, height: desktop.height })
        const tallWidth = await frame.evaluate(() => innerWidth)
        await page.setViewportSize(laptop)
        const laptopWidth = await frame.evaluate(() => innerWidth)
        const retained = await frame.getByRole('main').innerText()
        await page.setViewportSize(desktop)
        await reply.fulfill({ json: { state: 'received', result: [[refreshedName]] } })
        return { tallWidth, laptopWidth, retained }
      },
      verify: async ({ tallWidth, laptopWidth, retained }, { frame, desktopWidth }) => {
        expect(laptopWidth).toBeLessThan(tallWidth)
        for (const name of groups.flat()) expect(retained).toContain(name)
        await expect(frame.getByText(refreshedName)).toBeInViewport({ ratio: 1 })
        expect(await frame.evaluate(() => innerWidth)).toBe(desktopWidth)
      },
    }))
})
