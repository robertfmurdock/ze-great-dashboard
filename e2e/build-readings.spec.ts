import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { boardContractFor } from '@ze-great-dashboard/shared'
import { parse } from 'yaml'
import { createApp } from '../packages/server/src/app.ts'
import { loadConfig } from '../packages/server/src/config.ts'
import { publicFailureEvidence, stubDashboard } from './client-support'
import { buildDetailBounds } from './widget-space'

test.use({
  ...publicFailureEvidence,
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})

const pin = (text: string) => `sha256-${createHash('sha256').update(text).digest('base64')}`
const file = (name: string) => readFileSync(`examples/widgets/${name}`, 'utf8')
const inspection = `export function render({container,config,data,onData,request}){
 function paint(value){
   container.textContent=Object.keys(value).join(' ')
   container.dataset.received=JSON.stringify([value,config,typeof request])
 }
 paint(data);onData(paint)
}`
async function build(
  page: Page,
  options: {
    body?: string
    crew?: boolean
    reading?: string | string[]
    copy?: boolean
    oldServer?: boolean
    quick?: boolean
    smallAnimation?: 'runway' | 'orbit' | 'radial'
    disabled?: boolean
    beside?: boolean
  } = {},
) {
  const example = options.crew ? 'contributors' : 'check-progress'
  const board = parse(readFileSync(`boards/${example}.yaml`, 'utf8'))
  const panel = board.boards.builds.panels[0]
  if (options.beside) {
    panel.detail_placement = 'beside-status'
    panel.running_animation = 'runway'
  }
  const [grant] = JSON.parse(file(`${example}-grants.json`))
  if (options.crew) {
    for (const entry of [panel, grant]) {
      entry.detail_widget = { reading: 'contributors', module: entry.contributors_widget }
      delete entry.contributors_widget
    }
  }
  if (options.reading) {
    panel.detail_widget.reading = options.reading
    grant.detail_widget.reading = Array.isArray(options.reading)
      ? options.reading.toReversed()
      : options.reading
  }
  if (options.smallAnimation) {
    panel.position = { x: 0, y: 0, w: 4, h: 4 }
    panel.running_animation = options.smallAnimation
  }
  if (options.quick) panel.running_refresh = '3s'
  const widget = panel.detail_widget.module
  if (options.body) {
    widget.integrity = pin(options.body)
    grant.detail_widget.module.integrity = widget.integrity
  }
  if (options.copy) {
    panel.running_animation = 'off'
    board.boards.builds.panels.push({
      ...panel,
      id: 'copy',
      label: 'Copy',
      position: { ...panel.position, x: 6 },
    })
  }
  const boardConfig = boardContractFor(true).boardConfigSchema.parse(board)
  const run = { id: 1, approved: true, missing: false }
  const requestApproval = {
    board: 'builds',
    panel: 'build',
    endpoint: 'https://example.org/art',
    resource: 'theme',
    anonymous: true,
    integrity: pin(JSON.stringify({ widget, disclosure: 'full-json' })),
  }
  const app = createApp({
    config: loadConfig({ ASSET_PATH: 'https://assets.test', ENABLE_PRERELEASE_FEATURES: 'true' }),
    boardConfig,
    widgetSettings: {
      readings: JSON.stringify([grant]),
      grants: JSON.stringify([requestApproval]),
    },
    credentials: { get: () => 'test' },
    logger: { log: () => {} },
    fetcher: async (url) => {
      const sha = String(run.id).repeat(40)
      if (String(url).includes('/check-runs')) {
        const checks = ['Build', 'Analysis', 'Tests']
          .slice(0, run.missing ? 2 : 3)
          .map((name, index) => {
            const done = index < (run.id === 1 ? 2 : run.id === 2 ? 0 : 1)
            return {
              name,
              id: index + 1,
              head_sha: sha,
              status: done ? 'completed' : 'in_progress',
              conclusion: done ? (index === 0 ? 'failure' : 'success') : null,
              app: null,
              output: { title: null, summary: index === 0 ? 'Timed out' : null },
            }
          })
        return Response.json({ total_count: checks.length, check_runs: checks })
      }
      if (String(url).includes('/jobs')) return Response.json({ jobs: [] })
      return Response.json({
        workflow_runs: [
          {
            id: run.id,
            name: 'Build',
            head_sha: sha,
            head_branch: `branch-${run.id}`,
            status: 'in_progress',
            conclusion: null,
            html_url: `https://github.com/example/${run.id}`,
            head_commit: {
              id: sha,
              author: { name: run.id === 1 ? 'Alex' : 'Pat' },
              message: 'Build\n\nCo-authored-by: Sam <sam@example.com>',
            },
          },
        ],
      })
    },
  })
  await stubDashboard(page, {}, 'builds', undefined, !options.disabled)
  await page.route(/\/api\/(boards\/builds|panel\/builds\/(build|copy))(\?|$)/, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const response = await app.request(url.pathname + url.search, { headers: req.headers() })
    const headers = Object.fromEntries(response.headers)
    if (!run.approved) delete headers['x-dashboard-reading']
    if (options.oldServer) delete headers['x-dashboard-details']
    if (options.beside && url.pathname.startsWith('/api/panel/')) {
      const body = await response.json()
      Object.assign(body.signal, {
        runStartedAt: new Date(Date.now() - 15000).toISOString(),
        testResults: {
          state: 'ok',
          observedAt: new Date().toISOString(),
          signal: { type: 'test-count', status: 'reported', total: 1248, successful: true },
        },
      })
      return route.fulfill({ status: response.status, headers, json: body })
    }
    await route.fulfill({ status: response.status, headers, body: await response.text() })
  })
  const cors = { 'access-control-allow-origin': '*' }
  const contacts: string[] = []
  await page.route(widget.security_policy.url, (route) => {
    contacts.push(route.request().url())
    return route.fulfill({ headers: cors, body: file(`${example}.txt`) })
  })
  await page.route(widget.url, (route) =>
    route.fulfill({ headers: cors, body: options.body ?? file(`${example}.mjs`) }),
  )
  await page.clock.install()
  return {
    run,
    contacts,
    frame: page.frameLocator('iframe'),
    main: page.frameLocator('iframe').getByRole('main'),
  }
}
const open = (page: Page) => page.goto('/boards/builds')
test('an approved reading shares the row without covering a running build or failed check', ({
  page,
}) =>
  mint({
    setup: async () => {
      await page.setViewportSize({ width: 1280, height: 720 })
      return build(page, { beside: true })
    },
    exercise: () => open(page),
    verify: async (_, { main }) => {
      await expect(main).toHaveText('2 of 3 checks finished')
      await expect(main.getByText('2 of 3 checks finished')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('summary').filter({ hasText: 'Build · failure' })).toBeInViewport({
        ratio: 1,
      })
      await expect(page.locator('[data-running-progress="runway"]')).toBeInViewport({ ratio: 1 })
      const block = await buildDetailBounds(page.locator('#panel-build'))
      expect(block.frameLeft).toBeGreaterThan(block.statusRight)
      expect(block.frameTop).toBeLessThan(block.statusBottom)
    },
  }))
test('sharing a row yields to the first failed check when the reports lose space', ({ page }) =>
  mint({
    setup: async () => {
      await page.setViewportSize({ width: 1280, height: 720 })
      const { main } = await build(page, { beside: true })
      await open(page)
      await main.getByText('2 of 3 checks finished').waitFor()
      return page.locator('summary').filter({ hasText: 'Build · failure' })
    },
    exercise: () => page.setViewportSize({ width: 1280, height: 555 }),
    verify: (_, failure) => expect(failure).toBeInViewport({ ratio: 1 }),
  }))
test('a failed check counts as finished and remains visible under the build', ({ page }) =>
  mint({
    setup: () => build(page),
    exercise: () => open(page),
    verify: async (_, { main }) => {
      await expect(main).toHaveText('2 of 3 checks finished')
      await expect(page.locator('iframe')).toBeInViewport({ ratio: 1 })
      await expect(main.getByText('2 of 3 checks finished')).toBeInViewport({ ratio: 1 })
      const failure = page.locator('summary').filter({ hasText: 'Build · failure' })
      await expect(failure).toBeInViewport({ ratio: 1 })
      await failure.press('Enter')
      await expect(page.getByText('Timed out', { exact: true })).toBeVisible()
    },
  }))
test('copying a build keeps its checks but leaves the widget on its approved panel', ({ page }) =>
  mint({
    setup: () => build(page, { copy: true }),
    exercise: () => open(page),
    verify: async (_, { contacts }) => {
      const original = page.locator('#panel-build')
      const copy = page.locator('#panel-copy')
      await expect(original.frameLocator('iframe').getByRole('main')).toHaveText(
        '2 of 3 checks finished',
      )
      await expect(copy.getByText('Build · failure')).toBeVisible()
      await expect(copy.locator('iframe')).toHaveCount(0)
      await expect(copy.getByText('⚠ Widget access denied')).toBeVisible()
      expect(contacts).toHaveLength(1)
    },
  }))
test('an older server echoing an unknown detail and approval cannot start it', ({ page }) =>
  mint({
    setup: () => build(page, { oldServer: true }),
    exercise: () => open(page),
    verify: async (_, { contacts }) => {
      await expect(page.getByText('branch-1', { exact: true }).first()).toBeVisible()
      await expect(page.locator('iframe')).toHaveCount(0)
      expect(contacts).toEqual([])
    },
  }))
test('the names projection can use the published crew', ({ page }) =>
  mint({
    setup: () => build(page, { crew: true }),
    exercise: () => open(page),
    verify: async (_, { frame }) => {
      await expect(frame.getByRole('img', { name: 'Author Alex' })).toBeVisible()
      await expect(frame.getByRole('img', { name: 'Co-author Sam' })).toBeInViewport({ ratio: 1 })
    },
  }))
for (const { reading, crew, first, next } of [
  {
    reading: 'check-progress',
    crew: false,
    first: { completed: 2, total: 3 },
    next: { completed: 0, total: 3 },
  },
  {
    reading: 'contributors',
    crew: true,
    first: { author: 'Alex', coAuthors: ['Sam'] },
    next: { author: 'Pat', coAuthors: ['Sam'] },
  },
  {
    reading: ['headSha'],
    crew: true,
    first: { headSha: '1'.repeat(40) },
    next: { headSha: '2'.repeat(40) },
  },
  {
    reading: ['headSha', 'author', 'coAuthors'],
    crew: true,
    first: { headSha: '1'.repeat(40), author: 'Alex', coAuthors: ['Sam'] },
    next: { headSha: '2'.repeat(40), author: 'Pat', coAuthors: ['Sam'] },
  },
]) {
  test(`${reading} sends only the approved fields even with a separate request grant`, ({ page }) =>
    mint({
      setup: async () => {
        const { run, main } = await build(page, { body: inspection, crew, reading })
        await open(page)
        await main.waitFor()
        const initial = await main.getAttribute('data-received')
        run.id = 2
        return { main, initial }
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { main, initial }) => {
        expect(JSON.parse(initial ?? 'null')).toEqual([first, {}, 'undefined'])
        await expect(main).toHaveAttribute('data-received', JSON.stringify([next, {}, 'undefined']))
      },
    }))
}
test('withholds counts when a running build defers missing check warnings', ({ page }) =>
  mint({
    setup: async () => {
      const { run, main } = await build(page)
      await open(page)
      await main.getByText('2 of 3 checks finished').waitFor()
      run.id = 2
      run.missing = true
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async () => {
      await expect(page.getByText('branch-2', { exact: true }).first()).toBeVisible()
      await expect(page.locator('iframe')).toHaveCount(0)
      await expect(page.getByText(/Check not found/)).toHaveCount(0)
    },
  }))
test('rejects obsolete counts after an unsubscribed module ignores a new run', ({ page }) =>
  mint({
    setup: async () => {
      const { run, main } = await build(page, {
        body: 'export function render({container,data}){container.textContent=data.completed+" done"}',
      })
      await open(page)
      await main.getByText('2 done').waitFor()
      run.id = 2
    },
    exercise: () => page.clock.fastForward(60000),
    verify: async () => {
      await expect(page.getByRole('alert')).toContainText('cannot update')
      await expect(page.locator('iframe')).toHaveCount(0)
    },
  }))
const delayed = `export function render({container,onData,data}){
 container.textContent=data.completed+" done"
 onData(async next=>{
   container.textContent="pending "+next.completed
   await new Promise(resolve=>document.addEventListener("continue",resolve,{once:true}))
   container.textContent=next.completed+" done"
 })
}`
async function pending(page: Page) {
  const { run, frame, main } = await build(page, { body: delayed, quick: true })
  await open(page)
  await main.getByText('2 done').waitFor()
  run.id = 2
  await page.clock.fastForward(3000)
  const content = frame.locator('main')
  await content.filter({ hasText: 'pending 0' }).waitFor({ state: 'attached' })
  const visible = await page.locator('iframe').isVisible()
  run.id = 3
  return {
    run,
    content,
    visible,
    finish: () => content.evaluate((el) => el.ownerDocument.dispatchEvent(new Event('continue'))),
  }
}
test('keeps the frame hidden through a late acknowledgement until the latest run is painted', ({
  page,
}) =>
  mint({
    setup: async () => {
      const fixture = await pending(page)
      await page.clock.fastForward(3000)
      await page.getByText('branch-3', { exact: true }).first().waitFor()
      return fixture
    },
    exercise: async ({ finish, content }) => {
      await finish()
      await content.filter({ hasText: 'pending 1' }).waitFor({ state: 'attached' })
      const visible = await page.locator('iframe').isVisible()
      await finish()
      return visible
    },
    verify: async (afterLate, { visible, content }) => {
      expect(visible).toBe(false)
      expect(afterLate).toBe(false)
      await expect(content).toHaveText('1 done')
      await expect(page.locator('iframe')).toBeVisible()
    },
  }))
test('withdraws the frame while a previous callback is still pending', ({ page }) =>
  mint({
    setup: async () => {
      const { run } = await pending(page)
      run.approved = false
    },
    exercise: () => page.clock.fastForward(3000),
    verify: async () => {
      await expect(page.getByText('branch-3', { exact: true }).first()).toBeVisible()
      await expect(page.locator('iframe')).toHaveCount(0)
      await expect(page.getByRole('alert')).toHaveCount(0)
    },
  }))
test('a stale bootstrap cannot receive the projection', ({ page }) =>
  mint({
    setup: async () => {
      await build(page)
      await page.route('**/widget/v2?*', (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: '<script>parent.postMessage("widget-v2","*",[new MessageChannel().port2])</script>',
        }),
      )
    },
    exercise: () => open(page),
    verify: async () => {
      await expect(page.getByRole('alert')).toContainText('navigated away')
      await expect(page.locator('iframe')).toHaveCount(0)
    },
  }))
test('a disabled client receiving preview details keeps the build without contacting the publisher', ({
  page,
}) =>
  mint({
    setup: () => build(page, { disabled: true }),
    exercise: () => open(page),
    verify: async (_, { contacts }) => {
      await expect(page.getByText('branch-1', { exact: true }).first()).toBeVisible()
      await expect(page.locator('iframe')).toHaveCount(0)
      expect(contacts).toEqual([])
    },
  }))
for (const animation of ['runway', 'orbit', 'radial'] as const)
  test(`resizing a 4×4 ${animation} block gives up the artwork before the failure disclosure`, ({
    page,
  }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 3840, height: 2160 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const { main } = await build(page, { smallAnimation: animation })
        await open(page)
        await main.getByText('2 of 3 checks finished').waitFor()
      },
      exercise: () => page.setViewportSize({ width: 1280, height: 720 }),
      verify: async () => {
        await expect(page.locator('iframe')).toHaveCount(0)
        await expect(page.locator(`[data-running-progress="${animation}"]`)).toBeInViewport({
          ratio: 1,
        })
        await expect(page.locator('summary').filter({ hasText: 'Build · failure' })).toBeInViewport(
          {
            ratio: 1,
          },
        )
      },
    }))
