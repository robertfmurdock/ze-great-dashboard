import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { parse } from 'yaml'
import { publicFailureEvidence, stubDashboard } from './client-support'
import { expectWidgetHeader, expectWidgetSpace, sizeWidget } from './widget-space'

test.use({
  ...publicFailureEvidence,
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})

const example = parse(readFileSync('boards/remote.yaml', 'utf8')).boards.releases.panels[0]
const url = example.widget.url
const policyUrl = example.widget.security_policy.url
const statement = readFileSync('examples/widgets/release.txt', 'utf8')
const origin = new URL(url).origin
const cors = { 'access-control-allow-origin': '*' }
const digest = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
const reading = (value: string) => ({ state: 'ok', signal: { type: 'http-value', value } })
const unavailable = { state: 'error', error: { kind: 'unreachable', message: 'Offline' } }

async function fixture(
  page: Page,
  body: string,
  options: {
    prerelease?: boolean | null
    headers?: Record<string, string>
    legacy?: boolean
    policyIntegrity?: string
    integrity?: string
    connect?: string[]
    signal?: () => Record<string, unknown>
    panel?: Record<string, unknown>
  } = {},
) {
  const panel = {
    ...(options.panel ?? example),
    readingBinding: 'accepted',
    widget: {
      ...example.widget,
      security_policy: options.legacy
        ? undefined
        : {
            url: policyUrl,
            integrity: options.policyIntegrity ?? example.widget.security_policy.integrity,
          },
      integrity: options.integrity ?? digest(body),
      connect: options.connect,
    },
  }
  await stubDashboard(
    page,
    { panels: [panel] },
    undefined,
    undefined,
    options.prerelease === null ? undefined : (options.prerelease ?? true),
  )
  await page.route(policyUrl, (r) => r.fulfill({ headers: cors, body: statement }))
  await page.route(url, (route) =>
    route.fulfill({ contentType: 'text/javascript', headers: options.headers ?? cors, body }),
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
  for (const scenario of [
    {
      name: 'changed byte',
      response: { headers: cors, body: `X${statement.slice(1)}` },
      failure: 'integrity check failed',
    },
    {
      name: 'denied CORS',
      response: {
        headers: { 'access-control-allow-origin': 'https://elsewhere.example.org' },
        body: statement,
      },
      failure: 'download failed (network, redirect or CORS)',
    },
    {
      name: 'redirect',
      response: { status: 302, headers: { ...cors, location: url } },
      failure: 'download failed (network, redirect or CORS)',
    },
    {
      name: 'oversize',
      response: { headers: cors, body: 'x'.repeat(65537) },
      failure: 'exceeds 64 KiB',
    },
  ] as const) {
    test(scenario.name, ({ page }) =>
      mint({
        setup: async () => {
          await fixture(page, working)
          await page.route(policyUrl, (r) => r.fulfill(scenario.response))
          const evaluations = observeEvaluation(page)
          const modules: string[] = []
          page.on('request', (r) => {
            if (r.url() === url) modules.push(r.url())
          })
          return { modules, evaluations }
        },
        exercise: () => page.goto('/'),
        verify: async (_, { modules, evaluations }) => {
          await expectRefusal(page, evaluations, `Widget policy ${scenario.failure}`)
          expect(modules).toEqual([])
        },
      }),
    )
  }
  for (const [name, body] of [
    ['blank', Buffer.from('   ')],
    ['invalid UTF-8', Buffer.from([255])],
  ] as const) {
    test(`rejects pinned ${name} policy`, ({ page }) =>
      mint({
        setup: async () => {
          await fixture(page, working, {
            policyIntegrity: `sha256-${createHash('sha256').update(body).digest('base64')}`,
          })
          await page.route(policyUrl, (r) => r.fulfill({ headers: cors, body }))
          return observeEvaluation(page)
        },
        exercise: () => page.goto('/'),
        verify: (_, evaluations) =>
          expectRefusal(page, evaluations, 'Widget policy must be nonempty UTF-8 text'),
      }))
  }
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

test.describe('disabled widget client', () => {
  for (const mode of [false, null] as const)
    test(`keeps host evidence without requesting a frame or module when mode is ${mode === null ? 'missing' : 'false'}`, ({
      page,
    }) =>
      mint({
        setup: async () => {
          await fixture(page, working, { prerelease: mode })
          const requests: string[] = []
          page.on('request', (request) => {
            if (
              request.url().includes('/widget/v2') ||
              request.url() === url ||
              request.url() === policyUrl
            )
              requests.push(request.url())
          })
          return { requests }
        },
        exercise: () => page.goto('/?ENABLE_PRERELEASE_FEATURES=true'),
        verify: async (_, { requests }) => {
          await expect(page.getByText('✓ Value read')).toBeVisible()
          expect(requests).toEqual([])
          await expect(page.getByRole('alert')).toContainText('Widget disabled')
          await expect(page.getByRole('button', { name: viewName })).toHaveCount(0)
        },
      }))
})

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
const marker = 'evaluated probe'
function probeModule(render: string) {
  return `console.log("${marker}"); export function render({container}) { ${render} }`
}
const working = probeModule('container.textContent = "A"')
function observeEvaluation(page: Page) {
  const evaluations: string[] = []
  page.on('console', (message) => {
    if (message.text() === marker) evaluations.push(message.text())
  })
  return evaluations
}

async function releaseBoard(page: Page, position = example.position) {
  const first = '5.8.1'
  const next = '5.9.2'
  let value = first
  const frame = await fixture(page, showcase, {
    ...example.widget,
    panel: { ...example, position },
    signal: () => reading(value),
  })
  await page.clock.install()
  await page.goto('/')
  await frame.getByText(first).waitFor()
  value = next
  return { frame, first, next }
}

for (const size of [
  { name: 'laptop', width: 1280, height: 720, position: example.position },
  { name: 'wall', width: 3840, height: 2160, position: example.position },
  { name: 'compact', width: 1280, height: 720, position: { x: 0, y: 0, w: 4, h: 4 } },
]) {
  test(`the pinned release showcase fits a ${size.name} panel after a version change`, ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: size.width, height: size.height })
        return releaseBoard(page, size.position)
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { frame, first, next }) => {
        const version = frame.getByRole('status')
        await expect(version).toHaveText(next)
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
          frame.getByText(`Previous reading · ${first}`),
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

test('an unchanged poll clears the previous release comparison', ({ page }) =>
  mint({
    setup: async () => {
      const { frame, first, next } = await releaseBoard(page)
      await page.clock.fastForward(60000)
      await frame.getByText(`Previous reading · ${first}`).waitFor()
      return { frame, next }
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async (_, { frame, next }) => {
      await expect(frame.getByText('Same as last reading')).toBeVisible()
      await expect(frame.getByRole('status')).toHaveText(next)
      await expect(frame.getByText(/Previous reading ·/)).toHaveCount(0)
    },
  }))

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

for (const scenario of [
  {
    name: 'denied CORS',
    body: working,
    headers: { 'access-control-allow-origin': 'https://elsewhere.example.org' },
    failure: 'Widget download failed (network or CORS)',
  },
  {
    name: 'one byte changed',
    body: working.replace('"A"', '"B"'),
    integrity: digest(working),
    failure: 'Widget integrity check failed',
  },
]) {
  test(`refuses execution after ${scenario.name}`, ({ page }) =>
    mint({
      setup: async () => {
        await fixture(page, scenario.body, scenario)
        return observeEvaluation(page)
      },
      exercise: () => page.goto('/'),
      verify: (_, evaluations) => expectRefusal(page, evaluations, scenario.failure),
    }))
}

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
    },
    exercise: async () => {
      await page.clock.fastForward(8000)
      await page.getByRole('alert').waitFor()
      await page.getByRole('button', { name: /Diagnostics/ }).click()
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Download' }).click()
      return text(await (await download).createReadStream())
    },
    verify: async (file) => {
      await expect(page.getByRole('alert')).toHaveText('⚠ Widget timed out')
      expect(JSON.parse(file).events).toContainEqual(
        expect.objectContaining({
          kind: 'widget-failure',
          reason: 'timeout',
          panelId: example.id,
        }),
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

const other = 'https://metrics.example.org'
for (const scenario of [
  { name: 'module origin by default', target: origin, expected: 'received', requests: 1 },
  {
    name: 'listed module origin',
    target: origin,
    connect: [origin],
    expected: 'received',
    requests: 1,
  },
  {
    name: 'explicit additional origin',
    target: other,
    connect: [other],
    expected: 'received',
    requests: 1,
  },
  { name: 'unlisted CORS-enabled origin', target: other, expected: 'blocked', requests: 0 },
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
        const frame = await fixture(
          page,
          `export async function render({container}){
        container.textContent=await fetch("${target}").then(response=>response.text(),()=>"blocked")
      }`,
          scenario,
        )
        return { frame, requests }
      },
      exercise: () => page.goto('/'),
      verify: async (_, { frame, requests }) => {
        await expect(frame.getByRole('main')).toHaveText(scenario.expected)
        expect(requests).toHaveLength(scenario.requests)
      },
    }))
}

test('a failed first proxy request cannot leave a widget apparently loading forever', ({ page }) =>
  mint({
    setup: async () => {
      await fixture(page, working)
      await page.route('**/api/panel/ze-great-team/latest', (route) => route.abort())
    },
    exercise: () => page.goto('/'),
    verify: async () => {
      await expect(page.getByText('⚠ Signal unavailable')).toBeVisible()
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
