import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { parse } from 'yaml'
import { createApp } from '../packages/server/src/app.ts'
import { loadConfig } from '../packages/server/src/config.ts'
import { publicFailureEvidence, stubDashboard } from './client-support'

test.use({
  ...publicFailureEvidence,
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})
const { contributors_widget: grant, ...example } = parse(
  readFileSync('boards/contributors.yaml', 'utf8'),
).boards.builds.panels[0]
const policy = readFileSync('examples/widgets/contributors.txt', 'utf8')
const moduleCode = readFileSync('examples/widgets/contributors.mjs', 'utf8')
const headers = { 'access-control-allow-origin': '*' }
const initial = { author: 'Alex', coAuthors: ['Sam'] }
const next = { author: 'Pat', coAuthors: [] as string[] }
const detail = (page: Page) => page.getByRole('button', { name: /Head commit.*Author Alex/ })
async function board(
  page: Page,
  options: {
    denied?: boolean
    namedReading?: boolean
    legacy?: boolean
    whole?: boolean
    running?: boolean
    body?: string
    preview?: boolean
    w?: number
    h?: number
    withdraw?: boolean
  } = {},
) {
  const { body, preview = true, w = 6, h = 6, withdraw = false } = options
  const slot = (module: typeof grant) =>
    options.namedReading
      ? { detail_widget: { reading: 'contributors', module } }
      : { contributors_widget: module }
  const module = {
    ...grant,
    integrity: body
      ? `sha256-${createHash('sha256').update(body).digest('base64')}`
      : grant.integrity,
  }
  const panel = {
    ...example,

    running_animation: 'telemetry-bloom',
    contributors: true,
    position: { x: 0, y: 0, w, h },
  }
  const rendered = options.whole
    ? {
        ...panel,
        contributors: false,
        widget: module,
      }
    : { ...panel, ...slot(module) }
  const source = { type: 'github-actions', repo: 'actions/checkout', token_env: 'TOKEN' }
  const approved = options.denied ? grant : module
  const permission = {
    type: panel.type,
    source,
    pipeline: panel.pipeline,
    ...(options.whole
      ? { widget: approved }
      : { board: 'builds', panel: panel.id, contributors: true, ...slot(approved) }),
  }
  const app = createApp({
    config: loadConfig({ ASSET_PATH: 'https://assets.test', ENABLE_PRERELEASE_FEATURES: 'true' }),
    boardConfig: { sources: { github: source }, boards: { builds: { panels: [rendered] } } },
    credentials: { get: () => 'fixture-token' },
    fetcher: async () => Response.json({ workflow_runs: [] }),
    widgetSettings: { readings: JSON.stringify([permission]) },
    logger: { log: () => {} },
  })
  await stubDashboard(page, {}, 'builds', undefined, preview)
  await page.route('**/api/boards/builds', async (route) => {
    const response = await app.request('/api/boards/builds', { headers: route.request().headers() })
    const headers = Object.fromEntries(response.headers)
    if (options.legacy) headers['x-dashboard-details'] = '1'
    await route.fulfill({ headers, json: await response.json() })
  })
  const observation = await app.request('/api/panel/builds/build', {
    headers: { 'X-Dashboard-Readings': '1' },
  })
  const requests: string[] = []
  page.on('request', (request) => {
    if (
      request.url().includes('/widget/v2') ||
      request.url().startsWith('https://widgets.example.org/')
    )
      requests.push(request.url())
  })
  await page.route(grant.security_policy.url, (r) =>
    r.fulfill({ headers, body: policy, status: withdraw ? 404 : 200 }),
  )
  await page.route(grant.url, (r) => r.fulfill({ headers, body: body ?? moduleCode }))
  const run = {
    names: initial,
    observedAt: undefined as string | undefined,
    error: false,
    binding: observation.headers.get('x-dashboard-reading'),
  }
  await page.route('**/api/panel/**', (r) =>
    r.fulfill({
      headers: run.binding ? { 'X-Dashboard-Reading': run.binding } : {},
      json: {
        panelId: panel.id,
        observedAt: run.observedAt ?? new Date().toISOString(),
        link: 'https://example.org/run',
        ...(run.error
          ? { state: 'error', error: { kind: 'unreachable', message: 'Offline' } }
          : {
              state: 'ok',
              signal: {
                type: 'pipeline-status',
                name: 'Build',
                branch: 'private-branch',
                ...(options.running
                  ? {
                      testResults: {
                        state: 'ok',
                        observedAt: new Date().toISOString(),
                        signal: {
                          type: 'test-count',
                          status: 'reported',
                          total: 1248,
                          successful: true,
                        },
                      },
                      status: 'running',
                      rawStatus: 'in_progress',
                      runStartedAt: new Date(Date.now() - 15000).toISOString(),
                      githubChecks: {
                        state: 'ok',
                        observedAt: new Date().toISOString(),
                        commit: 'a'.repeat(40),
                        checks: [],
                        missingNames: ['Analysis'],
                        moreRunsReported: false,
                        ambiguousWorkflowRuns: false,
                      },
                    }
                  : { status: 'failed', rawStatus: 'failure', durationMs: 30000 }),
                contributors: { state: 'complete', ...run.names },
              },
            }),
      },
    }),
  )
  return {
    run,
    requests,
    frame: page.frameLocator('iframe[title="Head commit contributors for Checkout"]'),
  }
}
async function host(page: Page) {
  await expect(page.getByText('Failed', { exact: true })).toBeVisible()
  await expect(page.getByText('private-branch', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Took 30s', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /View source/ })).toHaveAttribute(
    'href',
    'https://example.org/run',
  )
  await expect(detail(page)).toBeVisible()
}

test.describe('Head commit slot', () => {
  for (const width of [1280, 3840]) {
    test(`shows both credits in a 4×4 panel at ${width}`, ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width, height: (width * 9) / 16 })
          return board(page, { w: 4, h: 4 })
        },
        exercise: () => page.goto('/'),
        verify: async (_, { frame }) => {
          await expect(frame.getByRole('img', { name: 'Author Alex' })).toBeVisible()
          await expect(frame.getByRole('img', { name: 'Co-author Sam' })).toBeInViewport({
            ratio: 1,
          })
          await expect(frame.getByRole('main')).toContainText('Author Alex')
          await expect(frame.getByRole('main')).toContainText('Co-author Sam')
          await host(page)
        },
      }))
  }
  for (const [reason, options] of [
    ['default mode', { preview: false }],
    ['an older server approving names without panel scope', { legacy: true }],
    ['shallow layout', { w: 3, h: 2 }],
  ] as const) {
    test(`no external requests with ${reason}`, ({ page }) =>
      mint({
        setup: () => board(page, options),
        exercise: () => page.goto('/'),
        verify: async (_, { requests }) => {
          await expect(page.getByText('Failed', { exact: true })).toBeVisible()
          await expect(page.locator('iframe')).toHaveCount(0)
          expect(requests).toEqual([])
        },
      }))
  }
  for (const [slot, namedReading, changed] of [
    ['contributors_widget', false, next],
    ['reading: contributors', true, { author: 'Alex', coAuthors: ['Jo', 'Sam', 'Jo'] }],
  ] as const)
    test(`${slot} skips equal credits and delivers the next change`, ({ page }) =>
      mint({
        setup: async () => {
          const fixture = await board(page, {
            namedReading,
            body: `export function render({container,data,config,onData}){
            const history = [{config,data}]
            function show(names){
              container.textContent = names.author
              container.dataset.history = JSON.stringify(history)
            }
            show(data)
            onData(names => {history.push(names);show(names)})
          }`,
          })
          const names = { author: 'Alex', coAuthors: ['Sam', 'Jo', 'Jo'] }
          fixture.run.names = names
          const now = Date.now()
          fixture.run.observedAt = new Date(now - 300000).toISOString()
          await page.clock.install({ time: now })
          await page.goto('/')
          await fixture.frame.getByRole('main').waitFor()
          fixture.run.observedAt = new Date(now - 30000).toISOString()
          await page.clock.fastForward(60000)
          await page
            .getByText(/Observed 1m ago/)
            .first()
            .waitFor()
          fixture.run.names = { author: changed.author, coAuthors: [...changed.coAuthors] }
          return { frame: fixture.frame, names }
        },
        exercise: () => page.clock.fastForward(60000),
        verify: async (_, { frame, names }) =>
          await expect(frame.getByRole('main')).toHaveAttribute(
            'data-history',
            JSON.stringify([{ config: {}, data: names }, changed]),
          ),
      }))
  test('withdrawn policy stops the slot before any frame request', ({ page }) =>
    mint({
      setup: () => board(page, { withdraw: true }),
      exercise: () => page.goto('/'),
      verify: async (_, { requests }) => {
        await expect(page.getByRole('alert')).toContainText('policy download failed')
        expect(requests).toEqual([grant.security_policy.url])
        await host(page)
      },
    }))
  for (const [name, options, warning] of [
    ['throw', { body: 'export function render(){throw Error("secret")}' }, 'crashed'],
    [
      'oversized document',
      {
        body: 'export function render({container}){container.innerHTML="<div style=height:5000px>Huge</div>"}',
      },
      'exceeds its space',
    ],
    ['empty', { body: 'export function render(){}' }, 'rendered nothing'],
  ] as const) {
    test(`preserves the failed run on ${name}`, ({ page }) =>
      mint({
        setup: () => board(page, options),
        exercise: () => page.goto('/'),
        verify: async () => {
          await expect(page.getByRole('alert').filter({ hasText: warning })).toBeVisible()
          await host(page)
        },
      }))
  }
})

test.describe('Contributor frame isolation', () => {
  test('cannot read parent storage or fetch from an unapproved CORS host', ({ page }) =>
    mint({
      setup: async () => {
        await page.addInitScript(() => {
          if (window === parent) localStorage.setItem('probe', 'visible')
        })
        const probe = `export async function render({container}){
 try {container.textContent=parent.localStorage.probe} catch(e){container.textContent=e.name}
 for (const url of ['https://widgets.example.org/probe','https://other.example.org/probe']){
 try {container.append(await (await fetch(url)).text())} catch{container.append(' blocked')}
 }
 }`
        const hits: string[] = []
        await page.route('https://*.example.org/probe', (r) => {
          hits.push(r.request().url())
          return r.fulfill({ headers, body: ' allowed' })
        })
        return { ...(await board(page, { body: probe })), hits }
      },
      exercise: () => page.goto('/'),
      verify: async (_, { frame, hits }) => {
        await expect(frame.getByRole('main')).toHaveText('SecurityError allowed blocked')
        expect(hits).toEqual(['https://widgets.example.org/probe'])
      },
    }))
  test('removes the frame when polling is delayed', ({ page }) =>
    mint({
      setup: async () => {
        const { frame } = await board(page)
        await page.clock.install()
        await page.goto('/')
        await frame.getByRole('img', { name: 'Author Alex' }).waitFor()
        await page.route('**/api/panel/**', (route) => route.abort())
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async () => {
        await expect(page.getByText(/Updates delayed/).last()).toBeVisible()
        await expect(page.locator('iframe')).toHaveCount(0)
        await host(page)
      },
    }))
  test('removes names after source failure', ({ page }) =>
    mint({
      setup: async () => {
        const { frame, run } = await board(page)
        await page.clock.install()
        await page.goto('/')
        await frame.getByRole('img', { name: 'Author Alex' }).waitFor()
        run.error = true
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async () => {
        await expect(page.getByText('Offline')).toBeVisible()
        await expect(page.locator('iframe')).toHaveCount(0)
        await expect(detail(page)).toHaveCount(0)
      },
    }))
  test('a false success leaves the host failure visible', ({ page }) =>
    mint({
      setup: () =>
        board(page, {
          body: 'export function render({container}){container.textContent="Passed"}',
        }),
      exercise: () => page.goto('/'),
      verify: async (_, { frame }) => {
        await expect(frame.getByText('Passed')).toBeVisible()
        await host(page)
      },
    }))
  test('hides stale content during a stalled update', ({ page }) =>
    mint({
      setup: async () => {
        const fixture = await board(page, {
          body: 'export function render({container,onData}){container.textContent="Old";onData(()=>new Promise(()=>{}))}',
        })
        await page.clock.install()
        await page.goto('/')
        await fixture.frame.getByText('Old').waitFor()
        fixture.run.names = next
        return fixture
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { frame }) => {
        await expect(page.getByRole('button', { name: /Author Pat/ })).toBeVisible()
        await expect(frame.getByText('Old')).toBeHidden()
        await expect(page.getByText('… Loading widget')).toBeVisible()
      },
    }))
  test('removes the old author when a module ignores updates', ({ page }) =>
    mint({
      setup: async () => {
        const fixture = await board(page, {
          body: 'export function render({container,data}){container.textContent=data.author}',
        })
        await page.clock.install()
        await page.goto('/')
        await fixture.frame.getByText(initial.author).waitFor()
        fixture.run.names = next
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async () => {
        await expect(page.getByRole('button', { name: /Author Pat/ })).toBeVisible()
        await expect(page.getByRole('alert')).toContainText('cannot update')
        await expect(page.locator('iframe')).toHaveCount(0)
      },
    }))
  test('records only a bounded failure when a widget throws personal text', ({ page }) =>
    mint({
      setup: async () => {
        await board(page, {
          body: 'export function render({data}){throw Error("sensitive "+data.author)}',
        })
        await page.goto('/')
        await page.getByRole('alert').waitFor()
        await page.getByRole('button', { name: /Diagnostics/ }).click()
      },
      exercise: async () => {
        const download = page.waitForEvent('download')
        await page.getByRole('button', { name: 'Download' }).click()
        return text(await (await download).createReadStream())
      },
      verify: (file) => {
        expect(JSON.parse(file).events).toContainEqual(
          expect.objectContaining({
            kind: 'widget-failure',
            reason: 'render',
            panelId: example.id,
          }),
        )
        expect(file).not.toMatch(/sensitive|Alex|Sam/)
      },
    }))
})

test.describe('Contributor layout', () => {
  for (const width of [390, 3840]) {
    test(`denied slot preserves running evidence at ${width}`, ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width, height: width === 390 ? 844 : 2160 })
          return board(page, {
            body: `${moduleCode}\n// replacement`,
            denied: true,
            running: true,
            w: 8,
            h: 9,
          })
        },
        exercise: () => page.goto('/'),
        verify: async (_, { requests }) => {
          await expect(page.getByText('⚠ Widget access denied')).toBeInViewport()
          await expect(page.getByText(/0:\d\d\/\?/)).toBeInViewport()
          await expect(page.getByText('1,248 tests')).toBeInViewport()
          await expect(detail(page)).toBeInViewport()
          expect(requests).toEqual([])
        },
      }))
  }
  test('running timing and missing checks stay visible beside the crew', ({ page }) =>
    mint({
      setup: () => board(page, { running: true, w: 8, h: 9 }),
      exercise: () => page.goto('/'),
      verify: async (_, { frame }) => {
        await expect(page.getByText(/Elapsed /).first()).toBeVisible()
        await expect(page.getByText(/Analysis/).first()).toBeVisible()
        await expect(frame.getByRole('img', { name: 'Author Alex' })).toBeVisible()
      },
    }))
  test('withdraws the frame when resizing leaves too little room', ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 1280, height: 720 })
        const { frame } = await board(page, { w: 4, h: 4 })
        await page.goto('/')
        await frame.getByRole('img', { name: 'Author Alex' }).waitFor()
      },
      exercise: () => page.setViewportSize({ width: 1280, height: 480 }),
      verify: async () => {
        await expect(page.locator('iframe')).toHaveCount(0)
        await host(page)
      },
    }))
  test('keyboard detail preserves long credits after resize', ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 1280, height: 720 })
        const { run, frame } = await board(page, { w: 4, h: 4 })
        const coAuthor = 'Sam'.repeat(30)
        run.names = { author: 'Alex', coAuthors: [coAuthor] }
        await page.goto('/')
        await frame.getByRole('img', { name: `Co-author ${coAuthor}`, exact: true }).waitFor()
        await page.setViewportSize({ width: 1280, height: 480 })
        await page.locator('iframe').waitFor({ state: 'detached' })
        return coAuthor
      },
      exercise: () => detail(page).press('Enter'),
      verify: async (_, coAuthor) => {
        await expect(page.getByText(`Co-authors ${coAuthor}`, { exact: true })).toBeVisible()
        await host(page)
      },
    }))
  test('the showcase replaces both badges on an author-only poll', ({ page }) =>
    mint({
      setup: async () => {
        const fixture = await board(page)
        await page.clock.install()
        await page.goto('/')
        await fixture.frame.getByRole('img', { name: 'Co-author Sam' }).waitFor()
        fixture.run.names = next
        return fixture
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { frame }) => {
        await expect(frame.getByRole('img', { name: 'Author Pat' })).toBeVisible()
        await expect(frame.getByRole('img')).toHaveCount(1)
      },
    }))
  test('scrolling reaches the last credit after long and repeated names', ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 1280, height: 720 })
        const { run, frame } = await board(page, { w: 4, h: 4 })
        run.names = { author: 'Alex', coAuthors: ['Sam'.repeat(30), 'Jo', 'Jo', 'Pat'] }
        await page.goto('/')
        const credits = frame.getByRole('img')
        await credits.first().waitFor()
        return { credits, names: run.names }
      },
      exercise: ({ credits }) => credits.last().scrollIntoViewIfNeeded(),
      verify: async (_, { credits, names }) => {
        const expected = [
          `Author ${names.author}`,
          ...names.coAuthors.map((name) => `Co-author ${name}`),
        ]
        await expect.soft(credits).toHaveText(expected, { useInnerText: true })
        for (const [index, name] of expected.entries()) {
          await expect(credits.nth(index)).toHaveAccessibleName(name)
        }
        await expect(
          credits.last().getByText(expected[expected.length - 1], { exact: true }),
        ).toBeInViewport({ ratio: 1 })
      },
    }))
  test('crew decorations stop on live reduced motion', ({ page }) =>
    mint({
      setup: async () => {
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        const { frame } = await board(page)
        await page.goto('/')
        const face = frame.getByRole('img', { name: 'Author Alex' }).locator('b')
        await face.waitFor()
        return { face, before: await face.evaluate((el) => getComputedStyle(el).animationName) }
      },
      exercise: () => page.emulateMedia({ reducedMotion: 'reduce' }),
      verify: async (_, { face, before }) => {
        expect(before).toBe('wave')
        await expect(face).toHaveCSS('animation-name', 'none')
      },
    }))
})

test.describe('replacement reading access', () => {
  const body = `export function render({container,data,onData}) {
 const show = value => container.textContent = value?.author ?? value?.signal?.branch ?? 'waiting'
 show(data)
 onData(show)
 }`
  test('a mismatched first poll prevents whole-panel publisher contact', ({ page }) =>
    mint({
      setup: async () => {
        const { run, requests } = await board(page, { whole: true, body })
        run.binding = 'another-recipient'
        return requests
      },
      exercise: () => page.goto('/'),
      verify: async (_, requests) => {
        await expect(page.getByText('⚠ Widget access denied')).toBeVisible()
        await expect(page.getByText('Took 30s', { exact: true })).toBeVisible()
        expect(requests).toEqual([])
      },
    }))
  for (const whole of [true, false]) {
    const scope = whole ? 'whole' : 'names'
    test(`${scope} revocation removes the old frame on the next reading`, ({ page }) =>
      mint({
        setup: async () => {
          await page.clock.install()
          const { run } = await board(page, { whole, body })
          await page.goto('/')
          const expected = whole ? 'private-branch' : initial.author
          const reading = page
            .frameLocator('iframe')
            .getByRole('main')
            .filter({ hasText: expected })
          await reading.waitFor()
          const approved = await reading.textContent()
          run.binding = null
          run.names = next
          return { approved, expected }
        },
        exercise: () => page.clock.fastForward(60000),
        verify: async (_, { approved, expected }) => {
          expect(approved).toBe(expected)
          await expect(page.getByText('⚠ Widget access denied')).toBeVisible()
          await expect(page.locator('iframe')).toHaveCount(0)
          await expect(page.getByText('Took 30s', { exact: true })).toBeVisible()
        },
      }))
    test(`${scope} replacement denied before startup`, ({ page }) =>
      mint({
        setup: () => board(page, { whole, body, denied: true }),
        exercise: () => page.goto('/'),
        verify: async (_, { requests }) => {
          await expect(page.getByText('⚠ Widget access denied')).toBeVisible()
          await expect(page.getByText('Took 30s', { exact: true })).toBeVisible()
          if (!whole) await host(page)
          expect(requests).toEqual([])
        },
      }))
  }
})
