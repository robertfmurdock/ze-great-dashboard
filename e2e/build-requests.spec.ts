import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { boardContractFor } from '@ze-great-dashboard/shared'
import { parse } from 'yaml'
import { createApp } from '../packages/server/src/app.ts'
import { loadConfig } from '../packages/server/src/config.ts'
import { publicFailureEvidence, stubDashboard } from './client-support'

test.use({
  ...publicFailureEvidence,
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})
const file = (name: string) => readFileSync(`examples/widgets/${name}`, 'utf8')
const pin = (text: string) => `sha256-${createHash('sha256').update(text).digest('base64')}`
const laptop = { width: 1280, height: 720 }

const open = (page: Page) => page.goto('/boards/builds')
async function build(
  page: Page,
  options: {
    animation?: string
    size?: { w: number; h: number }
    probe?: string
    transport?: boolean
    busy?: boolean
    legacy?: boolean
    denied?: boolean
    whole?: boolean
    disabled?: boolean
    viewport?: typeof laptop
  } = {},
) {
  await page.setViewportSize(options.viewport ?? laptop)
  const config = parse(readFileSync('boards/build-incidents.yaml', 'utf8'))
  const [panel] = config.boards.builds.panels
  Object.assign(panel.position, options.size)
  if (!options.whole) panel.running_animation = options.animation ?? 'off'
  const request = panel.detail_widget.request
  const [approval] = JSON.parse(file('build-incidents-grants.json'))
  const grants = options.denied ? JSON.parse(file('incidents-grants.json')) : [approval]
  const [reading] = JSON.parse(file('check-progress-grants.json'))
  if (options.busy) {
    config.sources.github.token_env = 'GITHUB_TOKEN'
    panel.github_checks = reading.github_checks
  }
  const manifest = JSON.parse(request.manifest)
  const widget = manifest.widget
  if (options.probe) {
    widget.integrity = pin(options.probe)
    request.manifest = JSON.stringify(manifest)
    request.integrity = approval.integrity = pin(request.manifest)
  }
  reading.detail_widget.module = widget
  if (options.whole) {
    grants.push(...JSON.parse(file('incidents-grants.json')))
    const [whole] = parse(readFileSync('boards/incidents.yaml', 'utf8')).boards.requests.panels
    config.boards.builds.panels.push({ ...whole, position: { x: 6, y: 0, w: 6, h: 8 } })
  }
  const state = {
    id: 1,
    sourceDown: false,
    offline: false,
    domainError: false,
    wait: Promise.resolve(),
  }
  const bodies: string[] = []
  const app = createApp({
    config: loadConfig({ ASSET_PATH: 'https://assets.test', ENABLE_PRERELEASE_FEATURES: 'true' }),
    boardConfig: boardContractFor(true).boardConfigSchema.parse(config),
    widgetSettings: {
      readings: JSON.stringify([reading]),
      grants: JSON.stringify(grants),
      bearers: JSON.stringify({ feed: 'test' }),
    },
    credentials: { get: () => 'github' },
    logger: { log: () => {} },
    fetcher: async (url, init) => {
      if (String(url) === request.endpoint) {
        bodies.push(String(init?.body))
        const { severity } = JSON.parse(String(init?.body)).variables
        await state.wait
        return state.offline
          ? new Response(null, { status: 503 })
          : Response.json(
              state.domainError
                ? { errors: [{ message: 'No incidents role' }] }
                : { data: { incidents: [{ title: `${severity} alerts` }] } },
            )
      }
      if (state.sourceDown) return new Response(null, { status: 503 })
      const sha = String(state.id).repeat(40)
      if (String(url).includes('/check-runs'))
        return Response.json({
          total_count: 3,
          check_runs: ['Build', 'Analysis', 'Tests'].map((name, i) => ({
            name,
            id: i + 1,
            head_sha: sha,
            status: i < state.id ? 'completed' : 'in_progress',
            conclusion: i < state.id ? 'success' : null,
            app: null,
            output: { title: null, summary: null },
          })),
        })
      if (String(url).includes('/jobs')) return Response.json({ jobs: [] })
      return Response.json({
        workflow_runs: [
          {
            id: state.id,
            name: 'Build',
            head_sha: sha,
            head_branch: `branch-${state.id}`,
            status: 'in_progress',
            conclusion: null,
            html_url: `https://github.com/example/${state.id}`,
          },
        ],
      })
    },
  })
  await stubDashboard(page, {}, 'builds', undefined, !options.disabled)
  await page.route(
    /\/api\/(boards\/builds|(panel|widget)\/builds\/(build|checkout))(\?|$)/,
    async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      if (options.transport && url.pathname.startsWith('/api/panel')) return route.abort()
      const response = await app.request(url.pathname + url.search, {
        method: req.method(),
        headers: req.headers(),
        body: req.postData(),
      })
      const headers = Object.fromEntries(response.headers)
      if (options.legacy) headers['x-dashboard-request-details'] = '1'
      if (options.whole && url.pathname.startsWith('/api/panel/')) {
        const body = await response.json()
        Object.assign(body.signal, {
          runStartedAt: new Date(Date.now() - 90000).toISOString(),
          estimatedDurationMs: 300000,
        })
        await route.fulfill({ status: response.status, headers, json: body })
      } else await route.fulfill({ status: response.status, headers, body: await response.text() })
    },
  )
  const contacts: string[] = []
  const headers = { 'access-control-allow-origin': '*' }
  await page.route(widget.security_policy.url, (route) => {
    contacts.push(route.request().url())
    return route.fulfill({ headers, body: file('incidents.txt') })
  })
  await page.route(widget.url, (route) =>
    route.fulfill({
      headers,
      contentType: 'text/javascript',
      body: options.probe ?? file('incidents.mjs'),
    }),
  )
  await page.clock.install()
  const tile = page.locator('#panel-build')
  const frame = tile.frameLocator('iframe')
  return {
    tile,
    frame,
    state,
    bodies,
    contacts,
    output: frame.locator('output'),
    filter: frame.getByRole('combobox'),
    details: tile.getByRole('button', { name: 'Details' }),
    status: tile.getByRole('status', { name: 'Request status' }),
  }
}
test('one pinned incident module works alongside its whole panel', ({ page }) =>
  mint({
    setup: async () => {
      const fixture = await build(page, { whole: true })
      await open(page)
      return fixture
    },
    exercise: ({ details }) => details.press('Enter'),
    verify: async (_, { output, tile, bodies }) => {
      await expect(tile.getByText('branch-1', { exact: true }).first()).toBeVisible()

      await expect(output).toHaveText('all alerts')
      await expect(page.frameLocator('#panel-checkout iframe').locator('output')).toHaveText(
        'all alerts',
      )
      expect(bodies).toHaveLength(2)
      expect(bodies[0]).toEqual(bodies[1])
      await expect(output).toBeInViewport({ ratio: 1 })

      const field = tile.locator('[data-running-visual]')
      expect((await field.boundingBox())?.height).toBeGreaterThan(16)
      await expect(tile.getByText('incidents.example.org', { exact: true })).toBeVisible()
      await expect(tile.locator('code')).toHaveText('checkout')
    },
  }))
test('an initial transport outage keeps incident service available', ({ page }) =>
  mint({
    setup: () => build(page, { transport: true }),
    exercise: () => open(page),
    verify: async (_, { tile, output }) => {
      await expect(tile.getByText(/Updates delayed/).last()).toBeVisible()
      await expect(output).toHaveText('all alerts')
    },
  }))
test('a selected-check grant cannot put a reading on the request port', ({ page }) =>
  mint({
    setup: async () => {
      const fixture = await build(page, {
        busy: true,
        size: { w: 6, h: 10 },
        probe: `export async function render({container,config,data,request,onData,onMotionPaused}){
 const deliveries=[data]
 let paused
 const paint=()=>{container.textContent=JSON.stringify([config,deliveries,paused])}
 onMotionPaused(value=>{paused=value;paint()})
 onData?.(value=>{deliveries.push(value);paint()})
 await request(JSON.stringify({variables:{severity:'controlled'}}))
 paint()
 }`,
      })
      await open(page)
      const main = fixture.frame.getByRole('main')
      await main.waitFor()
      await page.getByRole('button', { name: 'Pause motion' }).click()
      fixture.state.id = 2
      return { ...fixture, main }
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async (_, { tile, main, contacts, bodies }) => {
      await expect(tile.getByText('branch-2', { exact: true }).first()).toBeVisible()
      await expect(tile.getByRole('region', { name: 'GitHub checks' })).toContainText(
        'Analysis · success',
      )
      await expect(main).toHaveText(JSON.stringify([{ resource: 'checkout' }, [null], true]))
      expect(contacts).toHaveLength(1)
      expect(bodies).toEqual(['{"variables":{"severity":"controlled"}}'])
    },
  }))
for (const options of [{ legacy: true }, { disabled: true }, { size: { w: 4, h: 4 } }]) {
  test(`no launch for ${JSON.stringify(options)}`, ({ page }) =>
    mint({
      setup: () => build(page, options),
      exercise: () => open(page),
      verify: async (_, { tile, contacts, bodies }) => {
        await expect(tile.getByText('branch-1', { exact: true }).first()).toBeVisible()
        await expect(tile.locator('iframe')).toHaveCount(0)
        expect(contacts).toEqual([])
        expect(bodies).toEqual([])
      },
    }))
}

test('a request keeps its filter and body across source failure and recovery', ({ page }) =>
  mint({
    setup: async () => {
      const fixture = await build(page)
      await open(page)
      await fixture.output.getByText('all alerts').waitFor()
      fixture.state.sourceDown = true
      const { tile, filter, state, output } = fixture
      await page.clock.fastForward(60000)
      await tile.locator('[data-panel-status]').filter({ hasNotText: 'Running' }).waitFor()
      await filter.selectOption('critical')
      await output.getByText('critical alerts').waitFor()
      const outage = await tile.getAttribute('data-error')
      state.id = 2
      state.sourceDown = false
      return { ...fixture, outage }
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async (_, { tile, output, contacts, bodies, filter, outage }) => {
      await expect(tile.getByText('branch-2', { exact: true }).first()).toBeVisible()
      expect(outage).toEqual('true')
      await expect(filter).toHaveValue('critical')
      await expect(output).toHaveText('critical alerts')
      expect(contacts).toHaveLength(1)
      expect(bodies.map((body) => JSON.parse(body).variables)).toEqual(
        ['all', 'critical'].map((severity) => ({ service: 'checkout', severity })),
      )
    },
  }))

test('a domain error is a reply, a failed exchange retains its age', ({ page }) =>
  mint({
    setup: async () => {
      const fixture = await build(page, { size: { w: 6, h: 8 } })
      fixture.state.domainError = true
      await open(page)
      await fixture.output.getByText(/No incidents role/).waitFor()
      const replied = await fixture.status.innerText()
      fixture.state.offline = true
      await fixture.filter.selectOption('warning')
      await fixture.output.getByText(/unavailable/).waitFor()
      return { ...fixture, replied }
    },
    exercise: () => page.clock.fastForward(125000),
    verify: async (_, { tile, status, output, details, replied, contacts, bodies }) => {
      expect(replied).toContain('Response just now')
      expect(replied).not.toContain('failed')
      await expect(tile).not.toHaveAttribute('data-error', 'true')
      await expect(status.getByText(/Request failed/)).toBeInViewport({ ratio: 1 })
      await expect(status.getByText(/Exchange stale/)).toBeInViewport({ ratio: 1 })
      await expect(status.getByText('Response 2m ago')).toBeInViewport({ ratio: 1 })
      await expect(details).toBeInViewport({ ratio: 1 })
      await expect(output).toBeInViewport({ ratio: 1 })
      const frame = await tile.locator('iframe').boundingBox()
      for (const item of [status, details]) {
        const box = await item.boundingBox()
        if (!box || !frame) throw Error('Expected visible request content')
        expect(box.y + box.height).toBeLessThanOrEqual(frame.y)
      }
      expect(contacts).toHaveLength(1)
      expect(bodies).toHaveLength(2)
    },
  }))

test('shrinking cancels the pending POST and returns focus before a fresh mount', ({ page }) =>
  mint({
    setup: async () => {
      const fixture = await build(page, { size: { w: 6, h: 8 } })
      await open(page)
      await fixture.output.getByText('all alerts').waitFor()
      let resume = () => {}
      fixture.state.wait = new Promise<void>((resolve) => {
        resume = resolve
      })
      const pending = page.waitForRequest('**/api/widget/builds/build')
      await fixture.filter.selectOption('critical')
      const request = await pending
      await fixture.details.focus()
      return { ...fixture, resume, request }
    },
    exercise: async ({ request, resume, tile }) => {
      const cancelled = page.waitForEvent('requestfailed', (req) => req === request)
      await page.setViewportSize({ width: 1280, height: 380 })
      await tile.locator('iframe').waitFor({ state: 'detached' })
      const focus = await page.evaluate(() =>
        document.activeElement?.getAttribute('data-panel-action'),
      )
      await cancelled
      await page.setViewportSize(laptop)
      resume()
      return focus
    },
    verify: async (focus, { output, contacts, bodies }) => {
      expect(focus).toBe('source')
      await expect(output).toHaveText('all alerts')
      expect(contacts).toHaveLength(2)
      expect(bodies.map((body) => JSON.parse(body).variables.severity)).toEqual([
        'all',
        'critical',
        'all',
      ])
    },
  }))

for (const [mode, options, message] of [
  ['standalone approval alone', { denied: true }, 'Widget not approved for this panel'],
  ['module error', { probe: 'export function render(){throw Error("private")}' }, 'Widget crashed'],
] as const)
  test(`${mode} leaves the native build readable`, ({ page }) =>
    mint({
      setup: () => build(page, options),
      exercise: () => open(page),
      verify: async (_, { tile, bodies, contacts }) => {
        await expect(tile.getByText('branch-1', { exact: true }).first()).toBeVisible()
        if ('denied' in options) {
          await expect(tile.locator('iframe')).toHaveCount(0)
          expect(contacts).toEqual([])
        }
        await expect(tile.getByText(message, { exact: false })).toBeVisible()
        await expect(tile).not.toHaveAttribute('data-error', 'true')
        expect(bodies).toEqual([])
      },
    }))

test('a busy laptop build keeps its checks and a keyboard warning without contacting a publisher', ({
  page,
}) =>
  mint({
    setup: async () => {
      const fixture = await build(page, {
        busy: true,
        size: { w: 6, h: 8 },
        animation: 'signal-field',
      })
      await open(page)
      await fixture.tile.getByRole('region', { name: 'GitHub checks' }).waitFor()
      return fixture
    },
    exercise: () => page.getByRole('button', { name: /Warnings/ }).press('Enter'),
    verify: async (_, { tile, contacts, bodies }) => {
      await expect(page.getByRole('dialog')).toContainText('incidents.example.org')
      await expect(tile.locator('iframe')).toHaveCount(0)
      await expect(tile.getByText('Tests · in_progress', { exact: false })).toBeInViewport({
        ratio: 1,
      })

      expect(contacts).toEqual([])
      expect(bodies).toEqual([])
    },
  }))
