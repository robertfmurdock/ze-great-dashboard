import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { parse } from 'yaml'
import { publicFailureEvidence, stubDashboard } from './client-support'

test.use({
  ...publicFailureEvidence,
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})
const example = parse(readFileSync('boards/contributors.yaml', 'utf8')).boards.builds.panels[0]
const grant = example.contributors_widget
const policy = readFileSync('examples/widgets/contributors.txt', 'utf8')
const moduleCode = readFileSync('examples/widgets/contributors.mjs', 'utf8')
const headers = { 'access-control-allow-origin': '*' }
const initial = { author: 'Alex', coAuthors: ['Sam'] }
const next = { author: 'Pat', coAuthors: [] as string[] }
const detail = (page: Page) => page.getByRole('button', { name: /Head commit.*Author Alex/ })
async function board(
  page: Page,
  options: {
    running?: boolean
    body?: string
    preview?: boolean
    partial?: boolean
    consent?: boolean
    w?: number
    h?: number
    withdraw?: boolean
  } = {},
) {
  const {
    body,
    preview = true,
    partial = false,
    consent = true,
    w = 6,
    h = 6,
    withdraw = false,
  } = options
  const panel = {
    ...example,
    running_animation: 'telemetry-bloom',
    contributors: consent,
    position: { x: 0, y: 0, w, h },
    contributors_widget: {
      ...grant,
      integrity: body
        ? `sha256-${createHash('sha256').update(body).digest('base64')}`
        : grant.integrity,
    },
  }
  await stubDashboard(page, { panels: [panel] }, undefined, undefined, preview)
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
  const run = { names: initial, error: false }
  await page.route('**/api/panel/**', (r) =>
    r.fulfill({
      json: {
        panelId: panel.id,
        observedAt: new Date().toISOString(),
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
                contributors: { state: partial ? 'partial' : 'complete', ...run.names },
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
    ['partial attribution', { partial: true }],
    ['missing consent', { consent: false }],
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
  test('sends only names on mount and author-only update', ({ page }) =>
    mint({
      setup: async () => {
        const fixture = await board(page, {
          body: `export function render({container,data,config,onData}){container.textContent=JSON.stringify({config,data});onData(value=>container.append(JSON.stringify(value)))}`,
        })
        await page.clock.install()
        await page.goto('/')
        await fixture.frame.getByRole('main').waitFor()
        fixture.run.names = next
        return fixture
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { frame }) =>
        await expect(frame.getByRole('main')).toHaveText(
          JSON.stringify({ config: {}, data: initial }) + JSON.stringify(next),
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
        const { run, frame } = await board(page)
        run.names = { author: 'Alex', coAuthors: ['Sam'.repeat(30)] }
        await page.goto('/')
        await frame.getByRole('img', { name: `Co-author ${run.names.coAuthors[0]}` }).waitFor()
        await page.setViewportSize({ width: 1280, height: 720 })
        return run.names
      },
      exercise: () => detail(page).press('Enter'),
      verify: async (_, { coAuthors }) => {
        await expect(page.getByText(`Co-authors ${coAuthors[0]}`)).toBeVisible()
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
