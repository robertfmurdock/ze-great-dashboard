import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Locator, type Page, test } from '@playwright/test'

test.use({
  ...(process.env.PW_UPGRADE_ENDPOINT
    ? { connectOptions: { wsEndpoint: process.env.PW_UPGRADE_ENDPOINT } }
    : {
        launchOptions: async ({ launchOptions }, use) =>
          use({
            ...launchOptions,
            args: [
              ...(launchOptions.args ?? []),
              `--ignore-certificate-errors-spki-list=${process.env.FIXTURE_SPKI}`,
            ],
          }),
      }),
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})
function file(name: string) {
  const directory = process.env.PW_TEST_DIRECTORY
  if (!directory) throw Error('Run through npm run test:browser')
  return join(directory, name)
}
function transfers(log = 'transfers') {
  return readFileSync(file(log), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
}
function watchForTampering(page: Page) {
  return page.addInitScript(() =>
    window.addEventListener('message', (e) => {
      if (e.data === 'tampered') document.title = 'tampered'
    }),
  )
}
async function openBoard(page: Page, id: string) {
  await page.goto(`/boards/${id}`)
  return page.frameLocator('iframe[title="Widget for feed"]')
}
test.describe('pinned packages', () => {
  test.beforeEach(() => {
    writeFileSync(file('mode'), '')
    writeFileSync(file('transfers'), '')
  })
  test('resolves exact package imports alongside simple and relative imports', ({ page }) =>
    mint({
      setup: () => 'names',
      exercise: (id) => openBoard(page, id),
      verify: async (frame) => {
        await expect(
          frame.getByRole('button', { name: 'simple style local jsx client' }),
        ).toBeVisible()
      },
    }))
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
  for (const [id, mode, reason] of [
    ['names', 'replace-jsx', 'substituted bytes at a mapped subpath'],
    ['unlisted', '', 'unlisted query'],
    ['variants', 'substitute', 'substituted bytes at a listed query'],
  ] as const)
    test(`blocks ${reason} before execution`, ({ page }) =>
      mint({
        setup: async () => {
          writeFileSync(file('mode'), mode)
          await watchForTampering(page)
        },
        exercise: () => openBoard(page, id),
        verify: async () => {
          await expect(
            page.getByRole('alert').filter({ hasText: 'Widget module unavailable' }),
          ).toBeVisible()
          expect(await page.title()).not.toBe('tampered')
        },
      }))
  async function warm(page: Page, id = 'first') {
    const first = await openBoard(page, id)
    await first.getByText('checkout stalled · checkout delayed').waitFor({ timeout: 5000 })
    await first.getByText(id === 'first' ? /First v1/ : /Second v1/).waitFor({ timeout: 3000 })
    return transfers()
  }
  for (const [previous, id, label, entry, runtime] of [
    ['first', 'second', 'Second v1', 200, 304],
    ['second', 'third', 'Second v2', 304, 200],
  ] as const)
    test(`upgrade to ${label}`, ({ page }) =>
      mint({
        setup: () => warm(page, previous),
        exercise: () => openBoard(page, id),
        verify: async (frame, first) => {
          await expect(frame.getByRole('status')).toContainText('checkout stalled')
          await expect(frame.getByText(label, { exact: false })).toBeVisible()
          const next = transfers().slice(first.length)
          expect(first.map((t) => t.status)).toEqual([200, 200, 200, 200])
          expect(next.filter((t) => t.status === 304).map((t) => t.bytes)).toEqual([0, 0])
          console.log({ first, next })
          expect(Object.fromEntries(next.map((t) => [t.name, t.status]))).toEqual({
            entry,
            policy: 200,
            summary: 304,
            runtime,
          })
          expect(next).toHaveLength(4)
        },
      }))
  test('cold second release sends no credentials or referrer to the publisher', ({ page }) =>
    mint({
      setup: async () => {
        await page.context().addCookies([
          {
            name: 'publisher-session',
            value: 'fixture',
            domain: 'host.docker.internal',
            path: '/',
            secure: true,
            sameSite: 'None',
          },
        ])
        return { page }
      },
      exercise: ({ page }) => openBoard(page, 'second'),
      verify: async (frame) => {
        await expect(frame.getByRole('status')).toContainText('checkout stalled')
        expect(transfers().flatMap((t) => t.privateHeaders)).toEqual([])
        console.log({ cold: transfers() })
        expect(transfers().map((t) => t.status)).toEqual([200, 200, 200, 200])
      },
    }))
  test('publisher can serve a pinned module above the old 1 MiB limit', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'oversize'),
      verify: async (frame) => {
        await expect(frame.getByRole('status')).toContainText('checkout stalled')
      },
    }))
  test('a same-publisher redirect can be followed but cannot replace the runtime', ({ page }) =>
    mint({
      setup: async () => {
        const first = await warm(page)
        writeFileSync(file('mode'), 'redirect')
        return first
      },
      exercise: () => openBoard(page, 'second'),
      verify: async (_, first) => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Widget module unavailable' }),
        ).toBeVisible()
        const next = transfers().slice(first.length)
        expect(next).toContainEqual(expect.objectContaining({ name: 'runtime', status: 302 }))
        expect(next.map((t) => t.name)).toContain('alternate')
      },
    }))
  test('a revalidated runtime must still match the new manifest', ({ page }) =>
    mint({
      setup: () => warm(page),
      exercise: () => openBoard(page, 'mismatch'),
      verify: async (_, first) => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Widget module unavailable' }),
        ).toBeVisible()
        expect(transfers().slice(first.length)).toContainEqual(
          expect.objectContaining({ name: 'runtime', status: 304, bytes: 0 }),
        )
      },
    }))
  for (const [mode, reason] of [
    ['runtime', 'Widget module unavailable'],
    ['policy', 'Widget policy download failed'],
    ['tamper', 'Widget module unavailable'],
  ] as const)
    test(`warm cache rejects ${mode}`, ({ page }) =>
      mint({
        setup: async () => {
          await warm(page)
          writeFileSync(file('mode'), mode)
          await watchForTampering(page)
        },
        exercise: () => openBoard(page, 'second'),
        verify: async () => {
          await expect(page.getByRole('alert').filter({ hasText: reason })).toBeVisible()
          expect(await page.title()).not.toBe('tampered')
        },
      }))
})

test.describe('deferred history', () => {
  test.beforeEach(() => {
    writeFileSync(file('mode'), '')
    writeFileSync(file('transfers'), '')
  })
  async function summary(page: Page, id = 'history') {
    const frame = await openBoard(page, id)
    await frame.getByText(/2026-12-18 · 2 incidents/).waitFor({ timeout: 5000 })
    return frame
  }
  test('a static chart import transfers before readiness', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'preload'),
      verify: async (frame) => {
        await expect(frame.getByText('History · 2026-12-18 · 2 incidents')).toBeVisible()
        expect(
          transfers()
            .map((t) => t.name)
            .sort(),
        ).toEqual(['chart', 'entry', 'policy', 'runtime'])
        console.log({ eager: transfers() })
      },
    }))
  test('summary transfers no chart', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'history'),
      verify: async (frame) => {
        await expect(frame.getByText('History · 2026-12-18 · 2 incidents')).toBeVisible()
        expect(
          transfers()
            .map((t) => t.name)
            .sort(),
        ).toEqual(['entry', 'policy', 'runtime'])
        console.log({ ready: transfers() })
      },
    }))
  test('open, close and reopen share the snapshot and one chart download', ({ page }) =>
    mint({
      setup: async () => {
        writeFileSync(file('mode'), 'trace')
        const evaluations: string[] = []
        page.on('console', (message) => {
          if (message.text() === 'chart evaluated') evaluations.push(message.text())
        })
        return { frame: await summary(page, 'trace'), evaluations }
      },
      exercise: async ({ frame }) => {
        const open = frame.getByRole('button', { name: 'Open chart' })
        await open.click()
        await frame.getByRole('list', { name: 'Incidents by day' }).waitFor()
        await frame.getByRole('button', { name: 'Close chart' }).click()
        await open.click()
      },
      verify: async (_, { frame, evaluations }) => {
        const chart = frame.getByRole('list', { name: 'Incidents by day' })
        await expect(chart).toBeVisible()
        expect(evaluations).toHaveLength(1)
        await expect(chart.getByRole('listitem')).toHaveText([
          '2026-12-16 1',
          '2026-12-17 3',
          '2026-12-18 2',
        ])
        expect(
          transfers()
            .map((t) => t.name)
            .sort(),
        ).toEqual(['chart', 'entry', 'policy', 'runtime'])
        expect(transfers().flatMap((t) => t.privateHeaders)).toEqual([])
      },
    }))
  async function warmChart(page: Page) {
    const first = await summary(page)
    await first.getByRole('button', { name: 'Open chart' }).click()
    await first.getByRole('list', { name: 'Incidents by day' }).waitFor()
    return transfers().length
  }
  test('a label upgrade revalidates the shared chart on expansion', ({ page }) =>
    mint({
      setup: async () => {
        const start = await warmChart(page)
        const frame = await summary(page, 'latest')
        return { start, frame }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'Open chart' }).click(),
      verify: async (_, { start, frame }) => {
        await expect(frame.getByRole('list', { name: 'Incidents by day' })).toBeVisible()
        console.log({ expanded: transfers().slice(0, start) })
        expect(
          transfers()
            .slice(start)
            .map((t) => [t.name, t.status])
            .sort(),
        ).toEqual([
          ['chart', 304],
          ['entry', 200],
          ['policy', 200],
          ['runtime', 304],
        ])
      },
    }))
  for (const [id, mode, expected] of [
    ['history', 'foreign', [['chart', 302]]],
    ['history', 'corrupt-chart', [['chart', 200]]],
    [
      'history',
      'redirect-chart',
      [
        ['chart', 302],
        ['alternate', 200],
      ],
    ],
    ['history', 'chart', [['chart', 404]]],
    ['unknown', 'undeclared', []],
    ['repinned', 'changed pin', [['chart', 304]]],
  ] as const)
    test(`${mode} leaves the summary and reports unavailable`, ({ page }) =>
      mint({
        setup: async () => {
          await watchForTampering(page)
          await warmChart(page)
          const frame = await summary(page, id)
          writeFileSync(file('mode'), mode)
          return { frame, start: transfers().length }
        },
        exercise: ({ frame }) => frame.getByRole('button', { name: 'Open chart' }).click(),
        verify: async (_, { frame, start }) => {
          await expect(frame.getByText('⚠ Chart unavailable')).toBeVisible()
          await expect(frame.getByText(/2026-12-18 · 2 incidents/)).toBeVisible()
          expect(await page.title()).not.toBe('tampered')
          expect(
            transfers()
              .slice(start)
              .map((t) => [t.name, t.status]),
          ).toEqual(expected)
        },
      }))
})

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
  async function expectDirectory(frame: ReturnType<Page['frameLocator']>) {
    await expect(frame.getByText(/Ada Chen · ⚠ Build failed/)).toBeVisible()
  }
  const avatarRequest = { path: '/avatar/7', privateHeaders: [] }
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 3840, height: 2160 },
  ]) {
    test.describe(`${viewport.width}px`, () => {
      test.use({ viewport })
      test('approved avatar loads without credentials or referrer', ({ page, baseURL }) =>
        mint({
          setup: () => approvedTeam(baseURL),
          exercise: (target) => openBoardAt(page, target),
          verify: async (frame) => {
            await expectDirectory(frame)
            await expect(frame.getByRole('img', { name: 'Avatar for Ada Chen' })).toBeVisible()
            expect(traffic()).toEqual([avatarRequest])
          },
        }))
      test('withdrawal restores the initial on a fresh board', ({ page, baseURL }) =>
        mint({
          setup: async () => {
            const frame = await openBoardAt(page, approvedTeam(baseURL))
            await frame.getByRole('img', { name: 'Avatar for Ada Chen' }).waitFor()
          },
          exercise: () => openBoardAt(page, '/boards/team'),
          verify: async (frame) => {
            await expectDirectory(frame)
            await expect(frame.getByLabel('Initial for Ada Chen')).toHaveText('A')
            expect(traffic()).toEqual([avatarRequest])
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
            await expectDirectory(frame)
            await expect(frame.getByLabel('Initial for Ada Chen')).toHaveText('A')
            expect(traffic()).toEqual([{ path: '/avatar/redirect', privateHeaders: [] }])
          },
        }))
    })
  }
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

test.describe('publisher pages', () => {
  const history = (page: Page) => page.frameLocator('iframe[title="Widget for page"]')
  const show = (page: Page) => history(page).getByRole('button', { name: 'Show history' })
  test.beforeEach(() => {
    writeFileSync(file('mode'), '')
    writeFileSync(file('transfers'), '')
    writeFileSync(file('history-responses'), '')
  })
  test('missing bearer lets the page explain denied history', ({ page, baseURL }) =>
    mint({
      setup: async () => {
        await page.goto(new URL('/boards/v1', baseURL?.replace('preview.', 'avatars.')).href)
        await show(page).waitFor()
        return { reply: page.waitForResponse('**/api/widget/v1/page') }
      },
      exercise: () => show(page).click(),
      verify: async (_, context) => {
        expect((await context.reply).status()).toBe(403)
        await expect(history(page).getByRole('status')).toHaveText('⚠ History unavailable')
        const panel = page.locator('#panel-page')
        await expect(panel).toContainText('⚠ Request failed')
        await expect(panel).not.toContainText('No response yet')
        expect(readFileSync(file('history-responses'), 'utf8')).toBe('')
      },
    }))
  test('history recovers in the same page after upstream rejection', ({ page }) =>
    mint({
      setup: async () => {
        writeFileSync(file('mode'), 'reject-history')
        await openBoard(page, 'v1')
        await show(page).click()
        await history(page).getByText('⚠ History unavailable').waitFor()
        const panel = page.locator('#panel-page')
        const before = await panel.innerText()
        const frame = page.frames().find((f) => f.url().endsWith('/pages/v1.html'))
        writeFileSync(file('mode'), '')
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
  async function watchPage(page: Page) {
    await openBoard(page, 'v1')
    await show(page).waitFor()
    const contacts: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('/pages/') || r.url().endsWith('/api/widget/v1/page'))
        contacts.push(r.url())
    })
    return contacts
  }
  test('approved board needs no warnings', ({ page }) =>
    mint({
      setup: () => 'v1',
      exercise: (id) => openBoard(page, id),
      verify: async () => {
        await expect(show(page)).toBeVisible()
        await expect(page.getByRole('button', { name: /Warnings/ })).toHaveCount(0)
      },
    }))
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
  test('restoring approval leaves only the overlap after reload', ({ page }) =>
    mint({
      setup: async () => {
        await openBoard(page, 'v1')
        await show(page).waitFor()
        const board = await page.evaluate(async () => (await fetch('/api/boards/v1')).json())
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
  test('unapproved page never contacts its publisher', ({ page, baseURL }) =>
    mint({
      setup: async () => ({ contacts: await watchPage(page), url: deniedUrl(baseURL) }),
      exercise: ({ url }) => page.goto(url),
      verify: async (_, { contacts }) => {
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
      setup: () => writeFileSync(file('mode'), 'noPageCors'),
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
        writeFileSync(file('mode'), 'pageRedirect')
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
  async function openHistoryPanel(page: Page) {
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
          await panel.evaluate((node, width) => {
            node.style.width = `${width}px`
            node.style.height = '194px'
          }, width)
          const reading = history(page).getByRole('status')
          await reading.evaluate((node) => {
            Object.assign(node.style, { position: 'fixed', bottom: '2px', left: '20px' })
          })
          return { panel, reading }
        },
        exercise: () => show(page).click(),
        verify: async (_, { panel, reading }) => {
          await expect(panel.getByText('⚠ Request failed')).toBeInViewport({ ratio: 1 })
          await expect(reading).toContainText('History unavailable')
          const geometry = await panel.evaluate((node) => {
            const content = node.querySelector('[data-panel-content]')
            const frame = node.querySelector('iframe')
            if (!content || !frame) throw Error('Missing request frame')
            const rect = frame.getBoundingClientRect()
            return {
              height: rect.height,
              width: rect.width,
              available: content.getBoundingClientRect().width,
              scroll: content.scrollHeight - content.clientHeight,
              unobstructed: [rect.left + 10, rect.right - 10].every(
                (x) => document.elementFromPoint(x, rect.bottom - 10) === frame,
              ),
            }
          })
          expect(geometry.height).toBeGreaterThan(97)
          expect(geometry.width).toBe(geometry.available)
          expect(geometry.scroll).toBe(0)
          expect(geometry.unobstructed).toBe(true)
          await expect(reading).toBeInViewport({ ratio: 1 })
          await expect(panel).not.toContainText(/Page ready|No response yet/)
        },
      }))
  test('an old reply stays visible with a stale warning', ({ page }) =>
    mint({
      setup: async () => {
        await page.clock.install()
        await openBoard(page, 'v1')
        await show(page).click()
        await history(page).getByText('1 · 3 · 2').waitFor()
      },
      exercise: () => page.clock.fastForward(130000),
      verify: async () => {
        await expect(page.getByText('⚠ Exchange stale')).toBeVisible()
        await expect(history(page).getByText('1 · 3 · 2')).toBeVisible()
      },
    }))
})

test.describe('display-only publisher', () => {
  test.beforeEach(() => {
    writeFileSync(file('mode'), '')
    writeFileSync(file('transfers'), '')
    writeFileSync(file('pipeline-status'), 'failed')
  })
  const display = 'iframe[title="Display for weather"]'
  for (const width of [1280, 3840])
    test(`weather beside a failed pipeline at ${width}`, ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width, height: (width * 9) / 16 })
          await page.addInitScript(() => {
            window.addEventListener('message', () => (document.title = 'Unexpected message'))
          })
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
          expect(transfers().map((t) => [t.target, t.privateHeaders])).toEqual([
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
        writeFileSync(file('transfers'), '')
      },
      exercise: () => page.reload(),
      verify: async () => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Page approval unconfirmed' }),
        ).toBeVisible()
        await expect(page.locator(display)).toHaveCount(0)
        expect(readFileSync(file('transfers'), 'utf8')).toBe('')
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
  test('an administrator pin checks HTML before loading the display', ({ page }) =>
    mint({
      setup: () => '/boards/checked',
      exercise: (url) => page.goto(url),
      verify: async () => {
        await expect(page.frameLocator(display).getByText(/Sample forecast/)).toBeVisible()
        expect(transfers().map((t) => [t.target, t.privateHeaders])).toEqual([
          ['/pages/weather.html?pinned', []],
          ['/pages/weather.html?pinned', []],
        ])
      },
    }))
  for (const mode of ['weatherHtml', 'html'])
    test(`blocks ${mode} before navigation`, ({ page }) =>
      mint({
        setup: () => writeFileSync(file('mode'), mode),
        exercise: () => page.goto('/boards/checked'),
        verify: async () => {
          await expect(
            page.getByRole('alert').filter({ hasText: 'Page verification failed' }),
          ).toBeVisible()
          expect(transfers().filter((t) => t.name === 'html')).toHaveLength(1)
          await expect(page.locator(display)).toHaveCount(0)
        },
      }))
})

test.describe('administrator-approved module releases', () => {
  for (const [from, to, before, after] of [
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
