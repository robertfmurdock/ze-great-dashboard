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

const file = (suffix: string) => readFileSync(`examples/widgets/crew-art${suffix}`, 'utf8')
const open = (page: Page) => page.goto('/boards/builds')
const laptop = { width: 1280, height: 720 }

const pin = (body: string) => `sha256-${createHash('sha256').update(body).digest('base64')}`
async function artwork(
  page: Page,
  options: {
    legacy?: boolean
    revoked?: boolean
    probe?: string
    projection?: string | readonly string[]
  } = {},
) {
  await page.setViewportSize(laptop)
  const config = parse(readFileSync('boards/crew-art.yaml', 'utf8'))
  config.boards.builds.refresh = '3s'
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
    finished: () => {},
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
          const { wait, status, reply, finished } = state
          state.started()
          const response =
            reply.error || reply.badges
              ? reply
              : { badges: body.names.map((name: string) => (name === 'Alex' ? '🌙' : '⭐')) }
          await wait
          finished()
          return Response.json(response, { status })
        }
        if (state.sourceDown) return new Response(null, { status: 503 })
        return Response.json({
          workflow_runs: [
            {
              id: state.run,
              name: 'Build',
              head_sha: state.sha,
              head_branch: state.branch,
              status: 'completed',
              conclusion: 'failure',
              html_url: `https://github.com/example/${state.run}`,
              head_commit: {
                id: state.sha,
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
  await page.route(/\/api\/(boards\/builds|(panel|widget)\/builds\/build)(\?|$)/, async (route) => {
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
    await route.fulfill({ status: response.status, headers, body: await response.text() })
  })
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

async function mounted(page: Page) {
  const f = await artwork(page)
  await open(page)
  await f.output.getByText('Head commit crew').waitFor()
  return f
}

for (const [projection, data] of [
  ['contributors-v1', { author: 'Alex', coAuthors: ['Sam'] }],
  [['headSha'], { headSha: 'a'.repeat(40) }],
  [
    ['headSha', 'author', 'coAuthors'],
    { headSha: 'a'.repeat(40), author: 'Alex', coAuthors: ['Sam'] },
  ],
] as const)
  test(`the same module gets exactly ${projection} and a request function`, ({ page }) =>
    mint({
      setup: () =>
        artwork(page, {
          projection,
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

const lookup = `export async function render({container,data,request}){
  const output=document.createElement('output')
  container.append(output)
  try {
    const response=await request(JSON.stringify({commit:data.headSha}))
    output.textContent=response.badges[0]
  } catch {
    output.textContent=[data.author,...data.coAuthors].join(' and ')
  }
}`

test('a previous commit lookup cannot replace the result for identical contributors', ({ page }) =>
  mint({
    setup: async ({ scope }) => {
      const f = await artwork(page, {
        probe: lookup,
        projection: ['headSha', 'author', 'coAuthors'],
      })
      const late = Promise.withResolvers<void>()
      const started = Promise.withResolvers<void>()
      scope.defer('old lookup', () => late.resolve())
      f.state.reply = { badges: ['Previous'] }
      f.state.started = started.resolve
      f.state.wait = late.promise
      const finished = Promise.withResolvers<void>()
      f.state.finished = finished.resolve
      const request = page.waitForRequest('**/api/widget/builds/build')
      await open(page)
      const pending = await request
      await started.promise
      const aborted = page.waitForEvent('requestfailed', (req) => req === pending)
      f.state.wait = Promise.resolve()
      f.state.finished = () => {}
      f.state.reply = { badges: ['Current'] }
      f.state.sha = 'b'.repeat(40)
      return { ...f, late, aborted, finished }
    },
    exercise: async ({ aborted, late, output, finished }) => {
      await page.clock.fastForward(3000)
      await output.getByText('Current').waitFor()
      await aborted
      late.resolve()
      await finished.promise
    },
    verify: async (_, { output, bodies }) => {
      await expect(output).toHaveText('Current')
      expect(bodies).toEqual([{ commit: 'a'.repeat(40) }, { commit: 'b'.repeat(40) }])
    },
  }))

test('a failed lookup preserves verified names until the build loses its SHA', ({ page }) =>
  mint({
    setup: async () => {
      const f = await artwork(page, {
        probe: lookup,
        projection: ['headSha', 'author', 'coAuthors'],
      })
      f.state.reply = { error: 'Service down' }
      f.state.status = 503
      await open(page)
      await f.output.getByText('Alex and Sam').waitFor()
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
