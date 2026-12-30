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

const file = (suffix: string) => readFileSync(`examples/widgets/crew-art${suffix}`, 'utf8')
const open = (page: Page) => page.goto('/boards/builds')
const laptop = { width: 1280, height: 720 }

const pin = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
async function artwork(
  page: Page,
  options: {
    legacy?: boolean
    beside?: boolean
    compact?: boolean
    legacyWatch?: boolean | undefined
    revoked?: boolean
    probe?: string
    projection?: string | readonly string[]
    rosterService?: (body: { commit?: string; roster?: string }) => Promise<Response>
  } = {},
) {
  await page.setViewportSize(laptop)
  const config = parse(readFileSync('boards/crew-art.yaml', 'utf8'))
  config.boards.builds.refresh = '3s'
  if (options.compact) Object.assign(config.boards.builds.panels[0].position, { w: 2, h: 4 })
  if (options.beside)
    Object.assign(config.boards.builds.panels[0], {
      contributor_display: 'status',
      detail_placement: 'beside-status',
    })
  const { request } = config.boards.builds.panels[0].detail_widget
  const manifest = JSON.parse(request.manifest)
  const { widget } = manifest
  const grants = JSON.parse(file('-grants.json'))
  if (options.projection) {
    config.boards.builds.panels[0].detail_widget.transfer = options.projection
    grants[0].transfer.projection = options.projection
  }
  if (options.probe) {
    widget.integrity = pin(options.probe)
    request.manifest = JSON.stringify(manifest)
    grants[0].integrity = request.integrity = pin(request.manifest)
  }
  if (options.legacyWatch) grants[0].share_reads = true
  if (options.rosterService) {
    const [build] = config.boards.builds.panels
    config.boards.builds.refresh = '30s'
    build.refresh = '3s'
    const pipeline = '777'
    config.boards.builds.panels.push({
      ...build,
      id: 'publish',
      pipeline,
      position: { ...build.position, x: 6 },
    })
    grants[0].share_reads = true
    grants.push({ ...grants[0], panel: 'publish', transfer: { ...grants[0].transfer, pipeline } })
  }
  const state = {
    run: 1,
    sha: 'a'.repeat(40),
    author: 'Alex',
    coAuthors: ['Sam'],
    branch: 'main',
    revoked: options.revoked,
    sourceDown: false,
    status: 200,
    reply: {} as { error?: string; badges?: string[] },
    wait: Promise.resolve(),
    started: () => {},
  }
  const bodies: unknown[] = []
  const contacts: string[] = []
  const boardConfig = boardContractFor(true).boardConfigSchema.parse(config)
  const server = (grants: string) =>
    createApp({
      boardConfig,
      config: loadConfig({ ASSET_PATH: 'https://assets.test', ENABLE_PRERELEASE_FEATURES: 'true' }),
      widgetSettings: { grants },
      logger: { log: () => {} },
      fetcher: async (url, init) => {
        if (String(url) === request.endpoint) {
          const body = JSON.parse(String(init?.body))
          bodies.push(body)
          if (options.rosterService) return options.rosterService(body)
          const { wait, status, reply } = state
          state.started()
          const response =
            reply.error || reply.badges
              ? reply
              : { badges: body.names.map((name: string) => (name === 'Alex' ? '🌙' : '⭐')) }
          await wait
          return Response.json(response, { status })
        }
        if (state.sourceDown) return new Response(null, { status: 503 })
        const publishing = String(url).includes('/workflows/777/')
        const sha = publishing ? 'c'.repeat(40) : state.sha
        const id = publishing ? 27 : state.run
        return Response.json({
          workflow_runs: [
            {
              id,
              name: 'Build',
              head_sha: sha,
              head_branch: state.branch,
              status: 'completed',
              conclusion: 'failure',
              html_url: `https://github.com/example/${id}`,
              head_commit: {
                id: sha,
                author: { name: state.author },
                message:
                  'Build\n\n' +
                  state.coAuthors
                    .map((name, i) => `Co-authored-by: ${name} <person${i}@example.com>`)
                    .join('\n'),
              },
            },
          ],
        })
      },
    })
  const approved = server(JSON.stringify(grants))
  const revoked = server('[]')
  await stubDashboard(page, {}, 'builds', undefined, true)
  await page.route(
    /\/api\/(boards\/builds|(panel|widget)\/builds\/(build|publish))(\?|$)/,
    async (route) => {
      const req = route.request()
      const url = new URL(req.url())
      const app = state.revoked ? revoked : approved
      const response = await app.request(url.pathname + url.search, {
        method: req.method(),
        headers: req.headers(),
        body: req.postData(),
      })
      const headers = Object.fromEntries(response.headers)
      if (options.legacy && url.pathname === '/api/boards/builds')
        delete headers['x-dashboard-transfer']
      if (options.legacyWatch) delete headers['x-dashboard-watch']
      await route.fulfill({ status: response.status, headers, body: await response.text() })
    },
  )
  for (const [url, suffix] of [
    [widget.security_policy.url, '.txt'],
    [widget.url, '.mjs'],
  ] as const) {
    await page.route(url, (route) => {
      contacts.push(url)
      return route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        contentType: suffix === '.mjs' ? 'text/javascript' : 'text/plain',
        body: suffix === '.mjs' && options.probe ? options.probe : file(suffix),
      })
    })
  }
  await page.clock.install()
  const tile = page.locator('#panel-build')
  const frame = tile.frameLocator('iframe')
  return {
    tile,
    state,
    bodies,
    contacts,
    credits: frame.getByRole('listitem'),
    output: frame.locator('output'),
    refresh: frame.getByRole('button', { name: 'Refresh artwork' }),
    details: tile.getByRole('button', { name: 'Details' }),
    status: tile.getByRole('status', { name: 'Request status' }),
  }
}

async function mounted(page: Page, options: Parameters<typeof artwork>[1] = {}) {
  const f = await artwork(page, options)
  await open(page)
  await f.output.getByText('Head commit crew').waitFor()
  return f
}

function useTextSize(page: Page, size: string) {
  return page.addInitScript((text) => {
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.fontSize = text
    })
  }, size)
}

for (const { text, width, height } of [
  { text: '100%', width: 990, height: 768 },
  { text: '125%', width: 1160, height: 720 },
])
  test(`a credit block keeps its session and focus when stacked at ${text} text`, ({ page }) =>
    mint({
      setup: async () => {
        await useTextSize(page, text)
        const f = await mounted(page, { beside: true })
        await f.details.focus()
        const frame = f.tile.locator('iframe')
        return {
          ...f,
          frame,
          original: await frame.elementHandle(),
          wide: await buildDetailBounds(f.tile),
        }
      },
      exercise: () => page.setViewportSize({ width, height }),
      verify: async (_, { tile, details, frame, original, credits, wide, bodies }) => {
        expect(wide.frameLeft).toBeGreaterThan(wide.statusRight)
        expect(wide.frameTop).toBeLessThan(wide.statusBottom)
        await expect(frame).toBeInViewport({ ratio: 1 })
        await expect
          .poll(async () => {
            const stacked = await buildDetailBounds(tile)
            return stacked.frameTop - stacked.statusBottom
          })
          .toBeGreaterThan(0)
        await expect(details).toBeFocused()
        await expect(credits).toHaveText(['🌙AuthorAlex', '⭐Co-authorSam'])
        expect(await original.evaluate((node) => node.isConnected)).toBe(true)
        expect(bodies).toHaveLength(1)
      },
    }))

test('a compact build flags a stale lookup even when the build keeps polling', ({ page }) =>
  mint({
    setup: async () => {
      const { tile } = await artwork(page, {
        beside: true,
        compact: true,
        probe: `export function render({container,data,request}) {
          container.textContent=data.author
          request(JSON.stringify({names:[data.author]})).then(({badges})=>{container.textContent=badges[0]})
        }`,
      })
      await open(page)
      const summary = tile.getByRole('status', { name: 'Widget exchange' })
      await summary.filter({ hasText: '◷ now' }).waitFor()
      return summary
    },
    exercise: () => page.clock.fastForward(120_000),
    verify: async (_, summary) => {
      await expect(summary).toHaveText('⚠ Stale')
      await expect(summary).toBeInViewport({ ratio: 1 })
    },
  }))

test('a compact build keeps its reported names when the status row runs out of space', ({ page }) =>
  mint({
    setup: async () => {
      const f = await artwork(page, {
        beside: true,
        compact: true,
        probe: `export function render({container,data}) { container.textContent = data.author }`,
      })
      await open(page)
      await f.tile.frameLocator('iframe').getByText('Alex').waitFor()
      await f.details.focus()
      return f.tile
    },
    exercise: async (tile) => {
      await page.setViewportSize({ width: 1280, height: 420 })
      await tile.locator('iframe').waitFor({ state: 'detached' })
      const focus = await page.evaluate(() =>
        document.activeElement?.getAttribute('data-panel-action'),
      )
      await tile.getByRole('button', { name: /Failed · Head commit/ }).press('Enter')
      return focus
    },
    verify: async (focus, tile) => {
      expect(focus).toBe('source')
      await expect(tile.getByText('Author Alex', { exact: true })).toBeVisible()
      await expect(tile.getByText('Co-authors Sam', { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Warnings (1)' })).toBeVisible()
    },
  }))

test('the build status opens reported names by keyboard when the transfer is denied', ({ page }) =>
  mint({
    setup: async () => {
      const f = await artwork(page, { beside: true, revoked: true })
      await open(page)
      await f.tile.getByText(/Widget access denied/).waitFor()
      return f
    },
    exercise: ({ tile }) =>
      tile.getByRole('button', { name: /Failed · Head commit · Author Alex/ }).press('Enter'),
    verify: async (_, { tile, bodies, contacts }) => {
      await expect(tile.getByText('Co-authors Sam', { exact: true })).toBeInViewport({ ratio: 1 })
      await expect(tile.getByText(/Names are self-reported/)).toBeVisible()
      await expect(tile.locator('iframe')).toHaveCount(0)
      expect(contacts).toEqual([])
      expect(bodies).toEqual([])
    },
  }))

test('two builds share a roster while a new commit replaces only its own lookup', ({ page }) =>
  mint({
    setup: async ({ scope }) => {
      const roster = Promise.withResolvers<void>()
      const lookup = Promise.withResolvers<void>()
      const finished = Promise.withResolvers<void>()
      scope.defer('roster', () => roster.resolve())
      scope.defer('old lookup', () => lookup.resolve())
      let members = ['Alex', 'Sam']
      const previous = 'a'.repeat(40)
      const next = 'b'.repeat(40)
      const unchanged = 'c'.repeat(40)
      const f = await artwork(page, {
        projection: ['headSha', 'author', 'coAuthors'],
        probe: readFileSync('examples/widget-test/commit.mjs', 'utf8'),
        rosterService: async ({ commit }) => {
          if (!commit) {
            await roster.promise
            return Response.json({ members })
          }
          if (commit === previous) {
            await lookup.promise
            finished.resolve()
            return Response.json({ label: 'Former commit' })
          }
          return Response.json({ label: commit === next ? 'Current commit' : 'Other build' })
        },
      })
      const first = f.tile.frameLocator('iframe')
      const second = page.frameLocator('#panel-publish iframe')
      const old = page.waitForRequest(
        (req) =>
          req.url().endsWith('/api/widget/builds/build') &&
          req.postDataJSON().body === JSON.stringify({ commit: previous }),
      )
      await open(page)
      const pending = await old
      const aborted = page.waitForEvent('requestfailed', (req) => req === pending)
      await f.status.getByText('Shared waiting').waitFor()
      await second.getByText('Other build').waitFor()
      await page.locator('#panel-publish').getByText('Shared waiting').waitFor()
      roster.resolve()
      await first.getByText('On team · Alex, Sam').waitFor()
      await second.getByText('On team · Alex, Sam').waitFor()
      const initial = f.bodies.slice()
      members = ['Jo']
      f.state.sha = next
      return { ...f, initial, first, second, lookup, aborted, finished, previous, next, unchanged }
    },
    exercise: async ({ aborted, lookup, finished, first, bodies }) => {
      await page.clock.fastForward(3000)
      await first.getByText('Current commit').waitFor()
      await aborted
      lookup.resolve()
      await finished.promise
      const waiting = await first.locator('p').innerText()
      const beforeTick = bodies.slice()
      await page.clock.fastForward(30000)
      return { waiting, beforeTick }
    },
    verify: async (
      { waiting, beforeTick },
      { first, second, bodies, initial, previous, next, unchanged },
    ) => {
      const roster = { roster: 'night' }
      expect(initial).toHaveLength(3)
      expect(initial).toEqual(
        expect.arrayContaining([roster, { commit: previous }, { commit: unchanged }]),
      )
      expect(waiting).toBe('Waiting for roster')
      expect(beforeTick).toEqual([...initial, { commit: next }])
      for (const frame of [first, second])
        await expect(frame.getByText('On team · Jo')).toBeVisible()
      await expect(first.locator('output')).toHaveText('Current commit')
      await expect(second.locator('output')).toHaveText('Other build')
      expect(bodies).toEqual([...beforeTick, roster])
    },
  }))

for (const [projection, data, legacyWatch] of [
  ['contributors-v1', { author: 'Alex', coAuthors: ['Sam'] }],
  [['headSha'], { headSha: 'a'.repeat(40) }, true],
  [
    ['headSha', 'author', 'coAuthors'],
    { headSha: 'a'.repeat(40), author: 'Alex', coAuthors: ['Sam'] },
  ],
] as const)
  test(`the same module gets exactly ${projection} without a watch for ${legacyWatch ? 'an unconfirmed group' : 'ordinary approval'}`, ({
    page,
  }) =>
    mint({
      setup: () =>
        artwork(page, {
          projection,
          legacyWatch,
          probe: `export function render({container,config,data,request,watch}){
      container.textContent = JSON.stringify([config,data,typeof request,typeof watch])
    }`,
        }),
      exercise: () => open(page),
      verify: async (_, { tile, bodies }) => {
        const output = tile.frameLocator('iframe').getByRole('main')
        await expect(output).not.toBeEmpty()
        expect(JSON.parse(await output.innerText())).toEqual([
          { resource: 'night' },
          data,
          'function',
          'undefined',
        ])
        expect(bodies).toEqual([])
      },
    }))

test('a failed lookup preserves verified names until the build loses its SHA', ({ page }) =>
  mint({
    setup: async () => {
      const f = await artwork(page, {
        probe: readFileSync('examples/widget-test/commit.mjs', 'utf8'),
        projection: ['headSha', 'author', 'coAuthors'],
      })
      f.state.reply = { error: 'Service down' }
      f.state.status = 503
      await open(page)
      await f.output.getByText('Alex, Sam').waitFor()
      await f.status.getByText(/Request failed/).waitFor()
      f.state.sha = 'incomplete'
      f.state.branch = 'maintenance'
      return f
    },
    exercise: () => page.clock.fastForward(3000),
    verify: async (_, { tile, bodies }) => {
      await expect(tile.getByText('maintenance', { exact: true }).first()).toBeVisible()
      await expect(tile.locator('iframe')).toHaveCount(0)
      expect(bodies).toEqual([{ commit: 'a'.repeat(40) }])
    },
  }))

test('Details explains who receives the names in the artwork request', ({ page }) =>
  mint({
    setup: () => mounted(page),
    exercise: ({ details }) => details.press('Enter'),
    verify: async (_, { tile, credits, bodies }) => {
      await expect(tile.getByText(/Head commit names/)).toBeVisible()
      await expect(tile.getByText('art.example.org', { exact: true })).toBeVisible()
      await expect(tile.locator('code')).toHaveText('night')
      expect(bodies).toEqual([{ theme: 'night', names: ['Alex', 'Sam'] }])
      await expect(credits).toHaveText(['🌙AuthorAlex', '⭐Co-authorSam'])
    },
  }))

for (const [change, patch] of [
  ['run', { run: 2 }],
  ['commit', { sha: 'b'.repeat(40) }],
] as const)
  test(`a new ${change} with unchanged names starts a fresh exchange without the previous response age`, ({
    page,
  }) =>
    mint({
      setup: async ({ scope }) => {
        const f = await mounted(page)
        await f.status.getByText('Response just now').waitFor()
        const reply = Promise.withResolvers<void>()
        scope.defer('pending artwork reply', () => reply.resolve())
        f.state.wait = reply.promise
        Object.assign(f.state, patch)
        return f
      },
      exercise: () => page.clock.fastForward(3000),
      verify: async (_, { status, bodies, contacts }) => {
        await expect.poll(() => bodies.length).toBe(2)
        await expect(status).not.toContainText('Response')
        expect(bodies[1]).toEqual(bodies[0])
        expect(contacts).toHaveLength(4)
      },
    }))

test('a poll without new credits leaves artwork alone, then reordered repeated names travel in order', ({
  page,
}) =>
  mint({
    setup: async () => {
      const f = await artwork(page)
      f.state.coAuthors = ['Sam', 'Bea', 'Sam']
      await open(page)
      await f.output.getByText('Head commit crew').waitFor()
      f.state.branch = 'maintenance'
      await page.clock.fastForward(3000)
      await f.tile.getByText('maintenance', { exact: true }).first().waitFor()
      f.state.coAuthors = ['Bea', 'Sam', 'Sam']
      return f
    },
    exercise: () => page.clock.fastForward(3000),
    verify: async (_, { credits, bodies, contacts }) => {
      await expect(credits).toHaveText([
        '🌙AuthorAlex',
        '⭐Co-authorBea',
        '⭐Co-authorSam',
        '⭐Co-authorSam',
      ])
      expect(bodies).toEqual([
        { theme: 'night', names: ['Alex', 'Sam', 'Bea', 'Sam'] },
        { theme: 'night', names: ['Alex', 'Bea', 'Sam', 'Sam'] },
      ])
      expect(contacts).toHaveLength(4)
    },
  }))

test('a delayed Alex reply cannot overwrite Pat after the crew changes', ({ page }) =>
  mint({
    setup: async () => {
      const f = await mounted(page)
      const late = Promise.withResolvers<void>()
      const started = Promise.withResolvers<void>()
      f.state.started = started.resolve
      f.state.wait = late.promise
      const request = page.waitForRequest('**/api/widget/builds/build')
      await f.refresh.press('Enter')
      const pending = await request
      await started.promise
      f.state.wait = Promise.resolve()
      f.state.author = 'Pat'
      return { ...f, late, pending }
    },
    exercise: async ({ pending, late, credits }) => {
      const aborted = page.waitForEvent('requestfailed', (req) => req === pending)
      await page.clock.fastForward(3000)
      await credits.filter({ hasText: 'Pat' }).waitFor()
      await aborted
      late.resolve()
    },
    verify: async (_, { credits, bodies }) => {
      await expect(credits).toHaveText(['⭐AuthorPat', '⭐Co-authorSam'])
      expect(bodies).toHaveLength(3)
    },
  }))

test('withdrawing approval on a poll removes artwork while native names remain readable', ({
  page,
}) =>
  mint({
    setup: async () => {
      const f = await mounted(page)
      await f.details.focus()
      f.state.revoked = true
      f.state.author = 'Pat'
      return f
    },
    exercise: () => page.clock.fastForward(3000),
    verify: async (_, { tile, bodies }) => {
      await expect(tile.getByRole('button', { name: /Head commit.*Author Pat/ })).toBeVisible()
      await expect(tile.locator('iframe')).toHaveCount(0)
      await expect(tile.getByText('⚠ Widget access denied')).toBeVisible()
      await expect(tile.getByRole('link', { name: /View source/ })).toBeFocused()
      expect(bodies).toHaveLength(1)
    },
  }))

for (const [reason, options] of [
  ['old board response', { legacy: true }],
  ['no approval', { revoked: true }],
] as const)
  test(`no artwork startup with ${reason}`, ({ page }) =>
    mint({
      setup: () => artwork(page, options),
      exercise: () => open(page),
      verify: async (_, { tile, contacts, bodies }) => {
        await expect(tile.getByRole('button', { name: /Head commit.*Author Alex/ })).toBeVisible()
        await expect(tile.locator('iframe')).toHaveCount(0)
        expect(contacts).toEqual([])
        expect(bodies).toEqual([])
      },
    }))

test('resizing restores keyboard focus to the build and requests fresh artwork when it fits again', ({
  page,
}) =>
  mint({
    setup: async () => {
      const f = await mounted(page)
      await f.details.focus()
      return f
    },
    exercise: async ({ tile, state }) => {
      await page.setViewportSize({ width: 1280, height: 375 })
      await tile.locator('iframe').waitFor({ state: 'detached' })
      const focus = await page.evaluate(() =>
        document.activeElement?.getAttribute('data-panel-action'),
      )
      state.reply = { badges: ['☄', '☀'] }
      await page.setViewportSize(laptop)
      return focus
    },
    verify: async (focus, { credits, bodies }) => {
      expect(focus).toBe('source')
      await expect(credits).toHaveText(['☄AuthorAlex', '☀Co-authorSam'])
      expect(bodies).toHaveLength(2)
    },
  }))

test('a failed build fetch withdraws even freshly received artwork', ({ page }) =>
  mint({
    setup: async () => {
      const f = await mounted(page)
      await f.status.getByText('Response just now').waitFor()
      f.state.sourceDown = true
      return f
    },
    exercise: () => page.clock.fastForward(3000),
    verify: async (_, { tile, bodies }) => {
      await expect(tile).toHaveAttribute('data-error', 'true')
      await expect(tile.locator('iframe')).toHaveCount(0)
      expect(bodies).toHaveLength(1)
    },
  }))

test('an artwork error is a reply, then a failed refresh leaves the response age visible', ({
  page,
}) =>
  mint({
    setup: async () => {
      const f = await artwork(page)
      f.state.reply = { error: 'Theme unavailable' }
      await open(page)
      await f.output.getByText(/Theme unavailable/).waitFor()
      const replied = await f.status.innerText()
      f.state.status = 503
      await f.refresh.press('Enter')
      await f.output.getByText(/Artwork unavailable/).waitFor()
      return { ...f, replied }
    },
    exercise: () => page.clock.fastForward(125000),
    verify: async (_, { status, replied, bodies, credits }) => {
      expect(replied).toContain('Response just now')
      expect(replied).not.toContain('failed')
      await expect(status.getByText(/Request failed/)).toBeVisible()
      await expect(status.getByText(/Exchange stale/)).toBeVisible()
      await expect(status.getByText('Response 2m ago')).toBeVisible()
      await expect(credits).toHaveText(['AuthorAlex', 'Co-authorSam'])
      expect(bodies).toHaveLength(2)
    },
  }))

test('enlarged text leaves a readable warning when compact artwork no longer fits', ({ page }) =>
  mint({
    setup: async () => {
      const f = await artwork(page, { beside: true, compact: true })
      await useTextSize(page, '125%')
      return f
    },
    exercise: () => open(page),
    verify: async (_, { tile, bodies }) => {
      const warning = tile.getByText(/See Warnings/)
      await expect(warning).toBeVisible()
      expect(
        await warning.evaluate((node) => node.scrollWidth - node.clientWidth),
      ).toBeLessThanOrEqual(1)
      await expect(tile.locator('iframe')).toHaveCount(0)
      expect(bodies).toEqual([])
    },
  }))
