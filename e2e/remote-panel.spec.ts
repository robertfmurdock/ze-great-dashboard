import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { parse } from 'yaml'
import { publicFailureEvidence, stubDashboard } from './client-support'
import { marker, observeEvaluation, probeModule } from './widget-probe'
import { expectWidgetHeader, expectWidgetSpace, sizeWidget } from './widget-space'

test.use({
  ...publicFailureEvidence,
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})

const example = parse(readFileSync('boards/remote.yaml', 'utf8')).boards.releases.panels[0]
const url = example.widget.url
const policyUrl = example.widget.security_policy.url
const statement = readFileSync('examples/widgets/release.txt', 'utf8')
const cors = { 'access-control-allow-origin': '*' }
const digest = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
const reading = (value: string) => ({ state: 'ok', signal: { type: 'http-value', value } })
const unavailable = { state: 'error', error: { kind: 'unreachable', message: 'Offline' } }

async function fixture(
  page: Page,
  body: string,
  options: {
    prerelease?: boolean
    requestPanels?: { id: string }[]
    legacy?: boolean
    integrity?: string
    signal?: () => Record<string, unknown>
    panel?: Record<string, unknown>
  } = {},
) {
  const panel = {
    ...(options.panel ?? example),
    readingBinding: 'accepted',
    widget: {
      ...example.widget,
      security_policy: options.legacy ? undefined : example.widget.security_policy,
      integrity: options.integrity ?? digest(body),
    },
  }
  await stubDashboard(
    page,
    { panels: [panel, ...(options.requestPanels ?? [])] },
    undefined,
    undefined,
    options.prerelease ?? true,
  )
  await page.route(policyUrl, (r) => r.fulfill({ headers: cors, body: statement }))
  await page.route(url, (route) =>
    route.fulfill({ contentType: 'text/javascript', headers: cors, body }),
  )
  await page.route('**/api/panel/ze-great-team/latest', (route) =>
    route.fulfill({
      headers: { 'X-Dashboard-Reading': 'accepted' },
      json: {
        panelId: panel.id,
        observedAt: new Date().toISOString(),
        link: panel.link ?? null,
        ...(options.signal?.() ?? reading('1.0')),
      },
    }),
  )
  return page.frameLocator('iframe[title="Widget for Latest npm release"]')
}

test.describe('widget policy before module evaluation', () => {
  test('changed byte', ({ page }) =>
    mint({
      setup: async () => {
        await fixture(page, working)
        await page.route(policyUrl, (route) =>
          route.fulfill({ headers: cors, body: `X${statement.slice(1)}` }),
        )
        const evaluations = observeEvaluation(page)
        const modules: string[] = []
        page.on('request', (r) => {
          if (r.url() === url) modules.push(r.url())
        })
        return { modules, evaluations }
      },
      exercise: () => page.goto('/'),
      verify: async (_, { modules, evaluations }) => {
        await expectRefusal(page, evaluations, 'Widget policy integrity check failed')
        expect(modules).toEqual([])
      },
    }))
  for (const [artifact, target, failure] of [
    ['policy', policyUrl, 'Widget policy download failed (network, redirect or CORS)'],
    ['module', url, 'Widget download failed (network or CORS)'],
  ] as const) {
    test(`withdrawn ${artifact} stops the next mount`, ({ page }) =>
      mint({
        setup: async () => {
          const frame = await fixture(page, working)
          await page.goto('/')
          await frame.getByText('A', { exact: true }).waitFor()
          await page.route(target, (r) => r.fulfill({ status: 404, headers: cors }))
          return observeEvaluation(page)
        },
        exercise: () => page.reload(),
        verify: async (_, evaluations) => {
          await expectRefusal(page, evaluations, failure)
        },
      }))
  }
  test('refuses a module-only board from an older server', ({ page }) =>
    mint({
      setup: async () => {
        await fixture(page, working, { legacy: true })
        const requests: string[] = []
        page.on('request', (r) => {
          if (r.url() === url || r.url().includes('/widget/')) requests.push(r.url())
        })
        return { requests }
      },
      exercise: () => page.goto('/'),
      verify: async (_, { requests }) => {
        await expect(page.getByRole('alert')).toContainText('Widget policy missing')
        await expect(page.getByText('✓ Value read')).toBeVisible()
        expect(requests).toEqual([])
      },
    }))
  test('stalled policy leaves the source visible with a timeout warning', ({ page }) =>
    mint({
      setup: async () => {
        await page.clock.install()
        await fixture(page, working)
        await page.route(policyUrl, () => {})
        const evaluations = observeEvaluation(page)
        const started = page.waitForRequest(policyUrl)
        await page.goto('/', { waitUntil: 'domcontentloaded' })
        await started
        return evaluations
      },
      exercise: () => page.clock.fastForward(8000),
      verify: (_, evaluations) => expectRefusal(page, evaluations, 'Widget policy timed out'),
    }))
})

test('a disabled client starts no widgets on a preview board even with the enabling query', ({
  page,
  request,
}) =>
  mint({
    setup: async () => {
      const preview = await request.get(`${process.env.PW_TEST_HTTP_ORIGIN}/api/boards/requests`, {
        headers: { host: 'preview.dashboard.test' },
      })
      const { panels } = await preview.json()
      const publishers = new Set([url, policyUrl])
      for (const { request_widget } of panels) {
        const { widget } = JSON.parse(request_widget.manifest)
        publishers.add(widget.url)
        publishers.add(widget.security_policy.url)
      }
      await fixture(page, working, { prerelease: false, requestPanels: panels })
      const requests: string[] = []
      page.on('request', (request) => {
        const target = new URL(request.url())
        if (
          target.pathname === '/widget/v2' ||
          target.pathname.startsWith('/api/widget/') ||
          publishers.has(target.href)
        )
          requests.push(request.url())
      })
      return requests
    },
    exercise: () => page.goto('/?ENABLE_PRERELEASE_FEATURES=true'),
    verify: async (_, requests) => {
      await expect(page.getByText('✓ Value read')).toBeVisible()
      for (const id of ['latest', 'checkout', 'orders']) {
        await expect(page.locator(`#panel-${id}`).getByRole('alert')).toContainText(
          'Widget disabled',
        )
      }
      await expect(page.getByRole('button', { name: viewName })).toHaveCount(0)
      await expect(page.locator('iframe')).toHaveCount(0)
      expect(requests).toEqual([])
    },
  }))

test.describe('widget rollback', () => {
  test('an open client cannot reload its frame from a disabled server', ({ page, request }) =>
    mint({
      setup: async () => {
        const frame = await fixture(page, working)
        await page.goto('/')
        await frame.getByText('A', { exact: true }).waitFor()
        const moduleRequests: string[] = []
        page.on('request', (r) => {
          if (r.url() === url) moduleRequests.push(r.url())
        })
        await page.route('**/widget/v2?**', async (route) => {
          const target = new URL(route.request().url())
          const response = await request.get(
            new URL(target.pathname + target.search, process.env.PW_TEST_HTTP_ORIGIN).href,
            { headers: { host: new URL(process.env.PW_TEST_ORIGIN ?? '').host } },
          )
          await route.fulfill({ response })
        })
        return { moduleRequests }
      },
      exercise: async () => {
        const response = page.waitForResponse('**/widget/v2?**')
        await page
          .locator('iframe[title="Widget for Latest npm release"]')
          .evaluate((frame: HTMLIFrameElement) => {
            frame.src = frame.getAttribute('src') ?? ''
          })
        return response
      },
      verify: async (response, { moduleRequests }) => {
        expect(response.status()).toBe(404)
        await expect(page.getByRole('alert')).toContainText('Widget navigated away')
        await expect(page.getByText('✓ Value read')).toBeVisible()
        expect(moduleRequests).toEqual([])
      },
    }))
})

for (const width of [796, 360])
  test(`signal header leaves most of a ${width}px panel for the widget`, ({ page }) =>
    mint({
      setup: async () => {
        const frame = await fixture(
          page,
          probeModule('container.innerHTML = "<output style=color:black>42</output>"'),
        )
        await page.goto('/')
        const panel = page.locator('#panel-latest')
        const reading = frame.getByRole('status')
        await reading.waitFor()
        return { panel, reading }
      },
      exercise: ({ panel, reading }) => sizeWidget(panel, reading, width),
      verify: async (_, { panel, reading }) => {
        await expectWidgetSpace(panel, reading)
        const source = await panel.getByRole('link', { name: /View source/ }).boundingBox()
        const frame = await panel.locator('iframe').boundingBox()
        if (!source || !frame) throw Error('Missing source or widget')
        expect(source.y + source.height).toBeLessThanOrEqual(frame.y)
        const evidence = panel.getByText('✓ Value read')
        await expectWidgetHeader(panel, evidence, width)
      },
    }))
const showcase = readFileSync('examples/widgets/release.mjs', 'utf8')
const viewName = 'Unverified widget data'
const working = probeModule('container.textContent = "A"')

const first = '5.8.1'
const changed = {
  poll: 'a version change',
  next: '5.9.2',
  comparison: `Previous reading · ${first}`,
}
for (const size of [
  {
    name: 'laptop',
    width: 1280,
    height: 720,
    position: example.position,
    poll: 'an unchanged poll',
    next: first,
    comparison: 'Same as last reading',
  },
  { name: 'wall', width: 3840, height: 2160, position: example.position, ...changed },
  { name: 'compact', width: 1280, height: 720, position: { x: 0, y: 0, w: 4, h: 4 }, ...changed },
]) {
  test(`the pinned release showcase fits a ${size.name} panel after ${size.poll}`, ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: size.width, height: size.height })
        let value = first
        const frame = await fixture(page, showcase, {
          ...example.widget,
          panel: { ...example, position: size.position },
          signal: () => reading(value),
        })
        await page.clock.install()
        await page.goto('/')
        await frame.getByText('Published version').waitFor()
        value = size.next
        return frame
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, frame) => {
        const version = frame.getByRole('status')
        const comparison = frame.getByText(size.comparison)
        await expect(comparison).toBeVisible()
        await expect(comparison).toBeInViewport({ ratio: 1 })
        await expect(version).toHaveText(size.next)
        const source = page.getByRole('link', { name: /View source for latest/ })
        const notice = page.getByRole('button', { name: viewName })
        await expect(source).toHaveAttribute('href', example.link)
        expect(
          await version.evaluate(() => ({
            horizontal: document.documentElement.scrollWidth - innerWidth,
            vertical: document.documentElement.scrollHeight - innerHeight,
          })),
        ).toEqual({ horizontal: 0, vertical: 0 })
        for (const element of [
          version,
          frame.getByRole('heading', { name: example.widget.config.product }),
          source,
          notice,
          page.getByText('✓ Value read'),
        ]) {
          await expect(element).toBeVisible()
          await expect(element).toBeInViewport({ ratio: 1 })
        }
        const link = await source.boundingBox()
        const button = await notice.boundingBox()
        if (!link || !button) throw new Error('Missing panel action')
        expect(
          Math.min(button.x + button.width - link.x, link.y + link.height - button.y),
          'Source and disclosure targets overlap',
        ).toBeLessThanOrEqual(0)
      },
    }))
}

test('the authority notice explains which reading the dashboard checked', ({ page }) =>
  mint({
    setup: async () => {
      await fixture(page, working)
      await page.goto('/')
    },
    exercise: () => page.getByRole('button', { name: viewName }).click(),
    verify: async () => {
      await expect(
        page.getByText(
          'The dashboard checks the source signal. The widget controls its display and can read other data.',
        ),
      ).toBeVisible()
    },
  }))

test('a missed pipeline poll keeps the failed status and discloses delayed updates', ({ page }) =>
  mint({
    setup: async () => {
      await page.clock.install()
      const signal = {
        type: 'pipeline-status',
        status: 'failed',
        rawStatus: 'failure',
        name: 'Release',
      }
      const frame = await fixture(
        page,
        `export function render({container,data,onData}){
      const show = reading => container.textContent = reading?.signal.name ?? 'Loading'
      show(data)
      onData(show)
    }`,
        {
          panel: {
            id: example.id,
            label: example.label,
            type: signal.type,
            source: 'ci',
            pipeline: 'release.yml',
            position: example.position,
          },
          signal: () => ({ state: 'ok', signal }),
        },
      )
      await page.goto('/')
      await frame.getByText(signal.name).waitFor()
      await page.route('**/api/panel/ze-great-team/latest', (route) => route.abort())
      return { frame, signal }
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async (_, { frame, signal }) => {
      await expect(page.getByText(/Updates delayed ·/)).toBeVisible()
      await expect(page.getByText('✕ Failed')).toBeVisible()
      await expect(frame.getByText(signal.name)).toBeVisible()
    },
  }))

test('refuses execution after one byte changed', ({ page }) =>
  mint({
    setup: async () => {
      await fixture(page, working.replace('"A"', '"B"'), { integrity: digest(working) })
      return observeEvaluation(page)
    },
    exercise: () => page.goto('/'),
    verify: (_, evaluations) => expectRefusal(page, evaluations, 'Widget integrity check failed'),
  }))

for (const scenario of [
  { name: 'throw', body: probeModule('throw Error("private detail")'), failure: 'Widget crashed' },
  { name: 'empty render', body: probeModule(''), failure: 'Widget rendered nothing' },
]) {
  test(`host discloses ${scenario.name} after evaluation`, ({ page }) =>
    mint({
      setup: async () => {
        await fixture(page, scenario.body)
        return observeEvaluation(page)
      },
      exercise: () => page.goto('/'),
      verify: async (_, evaluations) => {
        await expectHostWarning(page, scenario.failure)
        expect(evaluations).toEqual([marker])
      },
    }))
}

async function expectRefusal(page: Page, evaluations: string[], failure: string) {
  await page.getByRole('alert').or(page.locator('iframe:visible')).waitFor()
  expect(evaluations).toEqual([])
  await expectHostWarning(page, failure)
}
async function expectHostWarning(page: Page, failure: string) {
  await expect(page.getByRole('alert')).toHaveText(`⚠ ${failure}`)
  await expect(page.getByRole('link', { name: /View source for latest/ })).toHaveAttribute(
    'href',
    example.link,
  )
  await expect(page.getByText('✓ Value read')).toBeVisible()
}

test('a stalled mount times out and leaves bounded failure evidence', ({ page }) =>
  mint({
    setup: async () => {
      await page.clock.install()
      await fixture(page, 'export function render(){return new Promise(()=>{})}')
      const fetched = page.waitForResponse(url)
      await page.goto('/')
      await fetched
      await page.getByText('… Loading widget').waitFor()
      await page.getByRole('button', { name: /Diagnostics/ }).click()
    },
    exercise: async () => {
      await page.clock.fastForward(8000)
      await page.getByRole('alert').waitFor()
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Download' }).click()
      return text(await (await download).createReadStream())
    },
    verify: async (file) => {
      await expect(page.getByRole('alert')).toHaveText('⚠ Widget timed out')
      const { events } = JSON.parse(file)
      expect(events).toContainEqual(
        expect.objectContaining({
          kind: 'widget-failure',
          reason: 'timeout',
          panelId: example.id,
        }),
      )
      await expect(page.getByRole('button', { name: /Diagnostics/ })).toHaveText(
        `Diagnostics (${events.length})`,
      )
      await expect(page.getByText(/retained browser-local events/)).toContainText(
        `${events.length} retained browser-local events`,
      )
    },
  }))

test('a healthy claim cannot cover a failed signal', ({ page }) =>
  mint({
    setup: () =>
      fixture(
        page,
        `export function render({container,data,onData}) {
      const show = reading => container.textContent = reading?.state === "error" ? "Healthy" : "Loading"
      show(data)
      onData(show)
    }`,
        { signal: () => unavailable },
      ),
    exercise: () => page.goto('/'),
    verify: async (_, frame) => {
      await expect(frame.getByText('Healthy')).toBeVisible()
      await expect(page.getByText('⚠ Source unavailable')).toBeVisible()
      await expect(page.getByRole('heading', { name: example.label })).toBeVisible()
    },
  }))

test('a module cannot read dashboard storage', ({ page }) =>
  mint({
    setup: () =>
      fixture(
        page,
        `export function render({container}){
    try { container.textContent=String(parent.localStorage.length) }
    catch(error){ container.textContent=error.name }
  }`,
      ),
    exercise: () => page.goto('/'),
    verify: async (_, frame) => {
      await expect(frame.getByRole('main')).toHaveText('SecurityError')
    },
  }))

test.describe('Development server widgets', () => {
  test('the frame served through tsx mounts the pinned release module', ({ page }) =>
    mint({
      setup: async () => {
        const version = '7.0.2'
        const frame = await fixture(page, showcase, {
          ...example.widget,
          signal: () => reading(version),
        })
        await page.route('**/widget/v2?**', (route) => {
          const response = execFileSync(
            process.execPath,
            ['--import', 'tsx', 'e2e/dev-widget-frame.ts', route.request().url()],
            { encoding: 'utf8' },
          )
          return route.fulfill(JSON.parse(response))
        })
        return { frame, version }
      },
      exercise: () => page.goto('/'),
      verify: async (_, { frame, version }) =>
        await expect(frame.getByRole('status')).toHaveText(version),
    }))
})
