import { execFileSync } from 'node:child_process'
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:https'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import {
  showBuildWidget,
  showWidget,
  startDashboard,
} from '@continuous-excellence/ze-great-dashboard-tools'
import { prepareBuildWidget } from '@continuous-excellence/ze-great-dashboard-tools/testing/build.mjs'
import {
  prepareWidget,
  publishFiles,
} from '@continuous-excellence/ze-great-dashboard-tools/testing/fixture.mjs'
import { serveDashboard } from '@continuous-excellence/ze-great-dashboard-tools/testing/host.mjs'
import { test as base, expect } from '@playwright/test'
import { reuseDashboardModules } from './dashboard-modules.ts'

const test = base.extend({
  showWidget,
  showBuildWidget,
  page: async ({ page }, use) => {
    await reuseDashboardModules(page)
    await use(page)
  },
})

test('an embedded watch follows the board clock independently of build polls', ({
  page,
  showBuildWidget,
}) =>
  mint({
    setup: async () => {
      const bodies = []
      const { frame, update } = await showBuildWidget({
        widget: './watch.mjs',
        shareReads: true,
        resource: 'orders',
        respond: (body) => {
          bodies.push(body)
          return { count: bodies.length }
        },
      })
      const output = frame.getByRole('status')
      await expect(output).toHaveText('1 open')
      await update({ status: 'success' })
      return { output, bodies }
    },
    exercise: () => page.clock.fastForward(60_000),
    verify: async (_, { output, bodies }) => {
      await expect(output).toHaveText('2 open')
      expect(bodies).toEqual(['{"queue":"orders"}', '{"queue":"orders"}'])
    },
  }))

for (const [name, grant, expected] of [
  ['by default', {}, 'Shared reads unavailable'],
  ['with approval', { shareReads: true }, '1 open'],
])
  test(`a standalone watch ${name}`, ({ showWidget }) =>
    mint({
      setup: () => ({ widget: './watch.mjs', ...grant, respond: () => ({ count: 1 }) }),
      exercise: (options) => showWidget(options),
      verify: (frame) => expect(frame.getByRole('status')).toHaveText(expected),
    }))

test.describe('Widget in a build', () => {
  test('missing evidence withdraws progress but keeps the failed check', ({ showBuildWidget }) =>
    mint({
      setup: async () => {
        const preview = await showBuildWidget({
          widget: './check-progress.mjs',
          reading: 'check-progress',
        })
        await preview.frame.getByText('2 of 3 checks finished').waitFor()
        return preview
      },
      exercise: ({ update }) => update({ checks: { Build: 'failure', Tests: 'success' } }),
      verify: async (_, { panel, frame }) => {
        await expect(panel.getByText('Check not found: Analysis', { exact: false })).toBeVisible()
        await expect(frame.owner()).toHaveCount(0)
        await panel.locator('summary').filter({ hasText: 'Build · failure' }).press('Enter')
        await expect(panel.getByText('Timed out', { exact: true })).toBeVisible()
      },
    }))

  test('a crowded build yields the frame and opens the warning by keyboard', ({
    page,
    showBuildWidget,
  }) =>
    mint({
      setup: async () => {
        const wall = { width: 3840, height: 2160 }
        await page.setViewportSize(wall)
        const bodies = []
        const { panel, frame } = await showBuildWidget({
          widget: './queue.mjs',
          size: [4, 4],
          resource: 'orders',
          build: { checks: { Build: 'failure', Tests: 'success', Analysis: 'running' } },
          respond: (body) => {
            bodies.push(body)
            return bodies.length === 1 ? { count: 3 } : Response.error()
          },
        })
        const output = frame.getByRole('status')
        await panel.getByText('Build · failure').waitFor()
        await frame.getByText('3 open').waitFor()
        return { panel, frame, output, bodies, wall }
      },
      exercise: () => page.setViewportSize({ width: 1280, height: 720 }),
      verify: async (_, { panel, frame, output, bodies, wall }) => {
        await expect(frame.owner()).toHaveCount(0)
        await expect(panel.getByText('Build · failure')).toBeInViewport({ ratio: 1 })
        await page.getByRole('button', { name: /Warnings/ }).press('Enter')
        await expect(page.getByRole('dialog')).toContainText('service.invalid · Resource orders')
        await page.keyboard.press('Escape')
        await page.setViewportSize(wall)
        await expect(output).toHaveText('⚠ Unavailable')
        await expect(output).toBeInViewport({ ratio: 1 })
        expect(bodies).toEqual(['{"queue": "open"}', '{"queue": "open"}'])
      },
    }))

  test('an imported request helper receives the resource but no build data', ({
    showBuildWidget,
  }) =>
    mint({
      setup: async ({ scope }) => {
        const directory = await scope.using(
          'local module',
          () => mkdtempDisposable(join(tmpdir(), 'built-')),
          (entry) => entry.remove(),
        )
        const widget = join(directory.path, 'probe.mjs')
        await writeFile(
          widget,
          `import { probe } from './probe-helper.mjs'
        export async function render({container,data,config,request}){
          container.textContent=await request(probe(data,config.resource))
        }`,
        )
        await writeFile(
          join(directory.path, 'probe-helper.mjs'),
          'export const probe = (...args) => JSON.stringify(args)',
        )
        return {
          widget,
          imports: ['probe-helper.mjs'],
          resource: 'checkout',
          respond: (body) => body,
        }
      },
      exercise: (options) => showBuildWidget(options),
      verify: async ({ frame }) => expect(frame.getByRole('main')).toHaveText('[null,"checkout"]'),
    }))

  test('a reading cannot also ask for an API callback', ({ showBuildWidget }) =>
    mint({
      setup: () => ({
        widget: './check-progress.mjs',
        reading: 'check-progress',
        respond: () => ({ count: 1 }),
      }),
      exercise: async (options) => {
        try {
          await showBuildWidget(options)
        } catch (error) {
          return error
        }
        throw Error('Unexpected approval of both inputs')
      },
      verify: (error) =>
        expect(error.message).toContain('Choose a build reading or an independent request'),
    }))

  async function approvedRequest(scope, page, panel) {
    const resources = await scope.using(
      'dashboard',
      () => new AsyncDisposableStack(),
      (stack) => stack.disposeAsync(),
    )
    const calls = []
    const endpoint = 'https://service.invalid/queue'
    const { settings, files, observation } = await prepareBuildWidget({
      widget: './queue.mjs',
      endpoint,
      bearer: randomUUID(),
      respond: () => ({ count: 1 }),
    })
    settings.grants[0].panel = panel
    await publishFiles(page, files)
    const url = await serveDashboard(resources, settings, async (url, options) => {
      if (url !== endpoint) return observation.fetch(url)
      calls.push(options.body)
      return Response.json({ count: 1 })
    })
    return { url, calls }
  }

  test('the approved host delivers the embedded request', ({ page }) =>
    mint({
      setup: ({ scope }) => approvedRequest(scope, page, 'build'),
      exercise: ({ url }) => page.goto(url),
      verify: async (_, { calls }) => {
        await expect(page.frameLocator('iframe').getByRole('status')).toHaveText('1 open')
        expect(calls).toEqual(['{"queue": "open"}'])
      },
    }))

  test('changing only the approved host stops the embedded request', ({ page }) =>
    mint({
      setup: ({ scope }) => approvedRequest(scope, page, 'different'),
      exercise: ({ url }) => page.goto(url),
      verify: async (_, { calls }) => {
        await expect(
          page.getByText('Widget not approved for this panel', { exact: false }),
        ).toBeVisible()
        await expect(page.locator('iframe')).toHaveCount(0)
        expect(calls).toEqual([])
      },
    }))
})

test.describe('Portraits on two build transfers', () => {
  const saved = 'https://images.example.org'
  const gravatar = 'https://www.gravatar.com'
  const artwork = [
    { label: 'Alex', url: `${saved}/alex.svg` },
    { label: 'Sam', url: `${gravatar}/avatar/sam` },
    { label: 'Overlay', url: `${saved}/overlay.svg` },
    { label: 'Unlisted', url: 'https://unlisted.example.org/other.svg' },
  ]
  const checkout = 'a'.repeat(40)
  const publish = 'b'.repeat(40)

  async function builds(
    scope,
    page,
    follower,
    { failCheckout = false, imagePin, size = [6, 10], checks, density = 'auto' } = {},
  ) {
    const resources = await scope.using(
      'dashboard',
      () => new AsyncDisposableStack(),
      (stack) => stack.disposeAsync(),
    )
    const endpoint = 'https://service.invalid/queue'
    const options = {
      widget: './portraits.mjs',
      resource: 'night',
      endpoint,
      bearer: randomUUID(),
      respond: () => ({}),
      transfer: ['headSha', 'author', 'coAuthors'],
      shareReads: true,
      images: { origins: [saved, gravatar], reason: 'Saved portraits and overlays' },
    }
    const { settings, files, observation } = await prepareBuildWidget({
      ...options,
      size,
      build: { headSha: checkout, ...(checks && { status: 'success', checks }) },
    })
    const second = await prepareBuildWidget({ ...options, build: { headSha: publish } })
    const first = settings.board.boards.team.panels[0]
    if (checks) {
      first.github_checks.progress = ['Gradle']
      first.density = density
    }
    first.detail_placement = 'beside-status'
    first.contributor_display = 'status'
    const panel = second.settings.board.boards.team.panels[0]
    panel.position.x = 6
    panel.label = 'Publish'
    panel.id = 'publish'
    panel.pipeline = '43'
    settings.board.boards.team.panels.push(panel)
    const grant = second.settings.grants[0]
    grant.panel = panel.id
    grant.transfer.pipeline = panel.pipeline
    settings.grants.push(grant)
    if (imagePin !== 'current') settings.grants[0].images_integrity = imagePin

    const calls = []
    const roster = Promise.withResolvers()
    const leader = Promise.withResolvers()
    scope.defer('first subscriber', () => leader.resolve())
    scope.defer('roster', () => roster.resolve())
    const url = await serveDashboard(resources, settings, async (url, init) => {
      // Each installed preview supplies one workflow at 42. Give the second its own route.
      if (url.includes('/workflows/43/'))
        return second.observation.fetch(url.replace('/workflows/43/', '/workflows/42/'))
      if (url !== endpoint) return observation.fetch(url)
      const body = JSON.parse(init.body)
      calls.push(body)
      if (failCheckout && body.commit === checkout) return new Response(null, { status: 503 })
      if (body.commit)
        return Response.json({ label: body.commit === checkout ? 'Checked' : 'Published' })
      await roster.promise
      return Response.json({ artwork })
    })
    await publishFiles(page, files)
    const leaders = []
    page.on('request', (request) => {
      if (request.url().startsWith(`${url}/api/widget/team/`) && request.postDataJSON()?.watch) {
        leaders.push(request.url().split('/').pop())
        leader.resolve()
      }
    })
    await page.route(`${url}/api/panel/team/${follower}**`, async (route) => {
      await leader.promise
      await route.continue()
    })
    const images = []
    await page.route(
      /^https:\/\/(images\.example\.org|www\.gravatar\.com|unlisted\.example\.org)\//,
      (route) => {
        images.push(route.request().url())
        return route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="15" fill="#abdaef"/></svg>',
        })
      },
    )
    await page.goto(url)
    for (const panel of ['build', 'publish']) {
      const tile = page.locator(`#panel-${panel}`)
      const waiting = tile.getByText('Shared waiting')
      if (panel === 'build' && checks) {
        await waiting
          .or(page.getByRole('button', { name: 'Warnings (1)' }))
          .first()
          .waitFor({ state: 'attached' })
      } else {
        await waiting.waitFor({
          state: size[0] === 2 && panel === 'build' ? 'attached' : 'visible',
        })
      }
    }
    return { calls, leaders, images, roster }
  }

  async function expectPortraitRow(tile, statusLabel) {
    const portraits = tile.frameLocator('iframe').getByRole('img')
    await expect(portraits).toHaveCount(2)
    await expect(tile.getByRole('status', { name: 'Widget exchange' })).toHaveText(/◷/)
    const status = tile.getByRole('button', { name: statusLabel })
    await expect(status).toBeInViewport({ ratio: 1 })
    const box = await status.boundingBox()
    for (const portrait of await portraits.all()) {
      await expect(portrait).toBeInViewport({ ratio: 1 })
      const bounds = await portrait.boundingBox()
      expect(bounds.width).toBe(30)
      expect(bounds.height).toBe(30)
      expect(bounds.x).toBeGreaterThan(box.x + box.width)
      expect(bounds.y + 15).toBeGreaterThan(box.y)
      expect(bounds.y + 15).toBeLessThan(box.y + box.height)
    }
    await expect(tile.getByText(/needs more space/)).toHaveCount(0)
    await expect(tile.getByRole('button', { name: /^Head commit/ })).toHaveCount(0)
    const source = await tile.getByRole('link', { name: /View source/ }).boundingBox()
    const frame = await tile.locator('iframe').boundingBox()
    expect(source.y + source.height).toBeLessThanOrEqual(frame.y)
  }

  test('a 2×4 build shows two portraits in the status row with one shared roster', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        await page.setViewportSize({ width: 1280, height: 720 })
        return builds(scope, page, 'build', { size: [2, 4], imagePin: 'current' })
      },
      exercise: ({ roster }) => roster.resolve(),
      verify: async (_, { calls }) => {
        const tile = page.locator('#panel-build')
        await expectPortraitRow(tile, /Running · Head commit/)
        expect(calls).toHaveLength(3)
        expect(calls).toEqual(
          expect.arrayContaining([{ roster: 'night' }, { commit: checkout }, { commit: publish }]),
        )
      },
    }))

  test('compact credits keep a failed lookup visible and disclose both exchanges by keyboard', ({
    page,
  }) =>
    mint({
      setup: async ({ scope }) => {
        await page.setViewportSize({ width: 1280, height: 720 })
        const { roster } = await builds(scope, page, 'build', {
          size: [2, 4],
          imagePin: 'current',
          failCheckout: true,
        })
        roster.resolve()
        const tile = page.locator('#panel-build')
        await tile.frameLocator('iframe').getByRole('img', { name: 'Alex' }).waitFor()
        return tile
      },
      exercise: (tile) => tile.getByRole('button', { name: 'Details' }).press('Enter'),
      verify: async (_, tile) => {
        await expect(tile.getByText('⚠ Failed', { exact: true })).toBeInViewport({ ratio: 1 })
        const status = tile.getByRole('status', { name: 'Request status' })
        await expect(status.getByText(/Request failed/)).toBeInViewport({ ratio: 1 })
        await expect(status.getByText(/Shared now/)).toBeInViewport({ ratio: 1 })
        await expect(tile.getByText(/If approved, image URLs/)).toBeVisible()
      },
    }))

  const passingChecks = { Gradle: 'success', 'Deploy Dashboard': 'success' }

  async function expectChecksBelowPortraits(tile) {
    await expectPortraitRow(tile, /Passed · Head commit/)
    const reports = tile.getByRole('region', { name: 'GitHub checks' })
    await expect(reports.getByText(/Gradle · success/)).toBeInViewport({ ratio: 1 })
    await expect(reports.getByText(/Deploy Dashboard · success/)).toBeInViewport({ ratio: 1 })
    expect(await reports.evaluate((n) => n.scrollHeight <= n.clientHeight)).toBe(true)
    const box = await reports.boundingBox()
    const frame = await tile.locator('iframe').boundingBox()
    expect(box.y).toBeGreaterThanOrEqual(frame.y + frame.height)
    expect(box.x).toBeLessThan(frame.x)
    expect(box.x + box.width).toBeGreaterThanOrEqual(frame.x + frame.width)
  }

  test('a 2×6 portrait keeps both checks visible below the artwork', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        await page.setViewportSize({ width: 1280, height: 720 })
        return builds(scope, page, 'build', {
          size: [2, 6],
          checks: passingChecks,
          imagePin: 'current',
        })
      },
      exercise: ({ roster }) => roster.resolve(),
      verify: () => expectChecksBelowPortraits(page.locator('#panel-build')),
    }))

  test('a 5×5 build keeps its live portraits and both checks when the wall shrinks to a laptop', ({
    page,
  }) =>
    mint({
      setup: async ({ scope }) => {
        await page.setViewportSize({ width: 1920, height: 1080 })
        const { roster, calls } = await builds(scope, page, 'build', {
          size: [5, 5],
          density: 'compact',
          checks: passingChecks,
          imagePin: 'current',
        })
        roster.resolve()
        const tile = page.locator('#panel-build')
        await tile.frameLocator('iframe').getByRole('img', { name: 'Overlay' }).waitFor()
        const details = tile.getByRole('button', { name: 'Details' })
        await details.focus()
        return { tile, calls, details, original: await tile.locator('iframe').elementHandle() }
      },
      exercise: () => page.setViewportSize({ width: 1280, height: 720 }),
      verify: async (_, { tile, calls, details, original }) => {
        await expectChecksBelowPortraits(tile)
        expect(await original.evaluate((node) => node.isConnected)).toBe(true)
        await expect(details).toBeFocused()
        expect(calls.filter((call) => call.commit === checkout)).toHaveLength(1)
      },
    }))

  test('a 2×4 build keeps the second check in view through a poll', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        await page.clock.install()
        await page.setViewportSize({ width: 1280, height: 720 })
        const { roster, calls } = await builds(scope, page, 'build', {
          size: [2, 4],
          checks: { ...passingChecks, Gradle: 'failure' },
          imagePin: 'current',
        })
        roster.resolve()
        const tile = page.locator('#panel-build')
        const reports = tile.getByRole('region', { name: 'GitHub checks' })
        const first = reports.getByText(/Gradle · failure/)
        await first.waitFor()
        await tile.frameLocator('iframe').getByRole('img').first().waitFor()
        const firstFits = await first.evaluate(
          (n) =>
            n.getBoundingClientRect().bottom <= n.closest('section').getBoundingClientRect().bottom,
        )
        await reports.locator('summary').first().focus()
        await page.keyboard.press('Tab')
        return {
          tile,
          reports,
          firstFits,
          calls,
          offset: await reports.evaluate((n) => n.scrollTop),
        }
      },
      exercise: async () => {
        const poll = page.waitForResponse((r) => r.url().includes('/api/panel/team/build'))
        await page.clock.fastForward(3000)
        return poll
      },
      verify: async (response, { tile, reports, firstFits, calls, offset }) => {
        await response.finished()
        await page.clock.runFor(64)
        expect(firstFits).toBe(true)
        await expectPortraitRow(tile, /Passed · Head commit/)
        await expect(reports.locator('summary').last()).toBeFocused()
        await expect(reports.getByText(/Deploy Dashboard · success/)).toBeInViewport({ ratio: 1 })
        expect(await reports.evaluate((n) => n.scrollTop)).toBe(offset)
        expect(calls.filter((call) => call.commit === checkout)).toHaveLength(1)
      },
    }))

  for (const { height, rows, text } of [
    { height: 660, rows: 4, text: '100%' },
    { height: 720, rows: 6, text: '125%' },
  ]) {
    test(`a 2×${rows} build at ${height}px and ${text} text keeps the first failure instead of starting a transfer`, ({
      page,
    }) =>
      mint({
        setup: async ({ scope }) => {
          await page.setViewportSize({ width: 1280, height })
          await page.addInitScript(
            (size) =>
              document.addEventListener(
                'DOMContentLoaded',
                () => (document.documentElement.style.fontSize = size),
              ),
            text,
          )
          return builds(scope, page, 'build', {
            size: [2, rows],
            checks: { ...passingChecks, Gradle: 'failure' },
            imagePin: 'current',
          })
        },
        exercise: ({ roster }) => roster.resolve(),
        verify: async (_, { calls }) => {
          await expect(
            page
              .locator('#panel-publish')
              .frameLocator('iframe')
              .getByRole('img', { name: 'Alex' }),
          ).toBeInViewport({ ratio: 1 })
          const tile = page.locator('#panel-build')
          await expect(tile.getByText(/Gradle · failure/)).toBeInViewport({ ratio: 1 })
          await expect(page.getByRole('button', { name: 'Warnings (1)' })).toBeVisible()
          await expect(tile.locator('iframe')).toHaveCount(0)
          expect(calls).not.toContainEqual({ commit: checkout })
          const source = await tile.getByRole('link', { name: /View source/ }).boundingBox()
          const status = await tile
            .getByRole('button', { name: /Passed · Head commit/ })
            .boundingBox()
          expect(status.x + status.width).toBeLessThanOrEqual(source.x)
        },
      }))
  }

  test('enlarging text to 150% leaves the first failure visible as portraits yield', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        await page.setViewportSize({ width: 1280, height: 720 })
        const { roster } = await builds(scope, page, 'build', {
          size: [2, 4],
          checks: { ...passingChecks, Gradle: 'failure' },
          imagePin: 'current',
        })
        roster.resolve()
        const tile = page.locator('#panel-build')
        await tile.frameLocator('iframe').getByRole('img', { name: 'Alex' }).waitFor()
        return tile
      },
      exercise: () =>
        page.evaluate(() => {
          document.documentElement.style.fontSize = '150%'
        }),
      verify: async (_, tile) => {
        await expect(tile.locator('iframe')).toHaveCount(0)
        await expect(tile.getByText(/Gradle · failure/)).toBeInViewport({ ratio: 1 })
      },
    }))

  test('a failed lookup leaves reported credits beside status while the other build uses its own SHA', ({
    page,
  }) =>
    mint({
      setup: ({ scope }) => builds(scope, page, 'publish', { failCheckout: true }),
      exercise: ({ roster }) => roster.resolve(),
      verify: async (_, { calls }) => {
        const build = page.locator('#panel-build')
        const block = build.frameLocator('iframe')
        await expect(block.getByText('Artwork unavailable')).toBeVisible()
        await expect(block.getByRole('status')).toHaveText('Reported credits')
        await expect(block.getByText('Alex, Sam')).toBeInViewport({ ratio: 1 })
        await expect(build.getByText(/Request failed/)).toBeInViewport({ ratio: 1 })
        await expect(page.frameLocator('#panel-publish iframe').getByRole('status')).toHaveText(
          'Published',
        )
        await expect(build.getByRole('button', { name: /^Head commit/ })).toHaveCount(0)
        const status = await build
          .getByRole('button', { name: /Running · Head commit/ })
          .boundingBox()
        const frame = await block.owner().boundingBox()
        expect(frame.x).toBeGreaterThan(status.x + status.width)
        expect(calls).toHaveLength(3)
        expect(calls).toEqual(
          expect.arrayContaining([{ roster: 'night' }, { commit: checkout }, { commit: publish }]),
        )
      },
    }))

  for (const [approval, imagePin, leader, follower] of [
    ['absent', undefined, 'build', 'publish'],
    ['stale', `sha256-${'A'.repeat(43)}=`, 'publish', 'build'],
  ])
    test(`a shared roster follows each frame's approval when the first image pin is ${approval} and ${leader} leads`, ({
      page,
    }) =>
      mint({
        setup: async ({ scope }) => {
          const dashboard = await builds(scope, page, follower, { imagePin })
          const panel = page.locator('#panel-publish')
          await panel.getByRole('button', { name: 'Details' }).press('Enter')
          return { ...dashboard, panel }
        },
        exercise: ({ roster }) => roster.resolve(),
        verify: async (_, { calls, leaders, images, panel }) => {
          const restricted = page.frameLocator('#panel-build iframe')
          const approved = page.frameLocator('#panel-publish iframe')
          await expect(restricted.getByText('Artwork unavailable')).toBeVisible()
          await expect(restricted.getByText('Alex, Sam')).toBeVisible()
          await expect(restricted.getByRole('status')).toHaveText('Checked')
          await expect(approved.getByRole('status')).toHaveText('Published')
          await expect(approved.getByRole('img')).toHaveCount(3)
          await expect(panel.getByText(/If approved, image URLs/)).toBeVisible()
          expect(images.sort()).toEqual(
            artwork
              .slice(0, 3)
              .map((item) => item.url)
              .sort(),
          )
          expect(leaders).toEqual([leader])
          expect(calls).toHaveLength(3)
          expect(calls).toEqual(
            expect.arrayContaining([
              { roster: 'night' },
              { commit: checkout },
              { commit: publish },
            ]),
          )
        },
      }))
})

test.describe('Widget preview', () => {
  test('shows the selected resource and answers the original request text', ({ showWidget }) =>
    mint({
      setup: () => {
        const bodies = []
        return {
          bodies,
          options: {
            widget: './queue.mjs',
            resource: 'orders',
            respond: (body) => {
              bodies.push(body)
              return { count: 7 }
            },
          },
        }
      },
      exercise: ({ options }) => showWidget(options),
      verify: async (panel, { options, bodies }) => {
        await expect(panel.getByText(`Review ${options.resource}`)).toBeVisible()
        await expect(panel.getByRole('status')).toHaveText('7 open')
        expect(bodies).toEqual(['{"queue": "open"}'])
      },
    }))

  for (const [name, fixture] of [
    ['panel', showWidget],
    ['build', showBuildWidget],
  ])
    test(`a broken reply fails the ${name} fixture after closing its listener`, ({ page }) =>
      mint({
        setup: () => new TypeError('invalid sample data'),
        exercise: async (failure) => {
          try {
            await fixture({ page }, async (preview) => {
              const panel = await preview({
                widget: './queue.mjs',
                respond: async () => {
                  throw failure
                },
              })
              await (panel.frame ?? panel).getByText('⚠ Unavailable').waitFor()
            })
          } catch (error) {
            return error
          }
          throw Error('The fixture swallowed the callback error')
        },
        verify: async (error, failure) => {
          expect(error).toBe(failure)
          await expect(fetch(page.url())).rejects.toMatchObject({ cause: { code: 'ECONNREFUSED' } })
        },
      }))

  for (const [size, minimum, maximum] of [
    [[3, 4], 0.19, 0.28],
    [[9, 6], 0.69, 0.78],
  ]) {
    test(`uses ${size[0]} of twelve dashboard columns`, ({ showWidget, page }) =>
      mint({
        setup: () => ({
          widget: './queue.mjs',
          size,
          respond: () => ({ count: 7 }),
        }),
        exercise: (options) => showWidget(options),
        verify: async (panel) => {
          await expect(panel.owner()).toBeVisible()
          const box = await panel.owner().boundingBox()
          const ratio = box.width / page.viewportSize().width
          expect(ratio).toBeGreaterThan(minimum)
          expect(ratio).toBeLessThan(maximum)
        },
      }))
  }
})

async function localApi(handler) {
  await using resources = new AsyncDisposableStack()
  const directory = resources.use(await mkdtempDisposable(join(tmpdir(), 'widget-')))
  const caFile = join(directory.path, 'ca.pem')
  const config = join(directory.path, 'openssl.cnf')
  await writeFile(
    config,
    `[req]
prompt=no
distinguished_name=dn
x509_extensions=ext
[dn]
CN=127.0.0.1
[ext]
subjectAltName=IP:127.0.0.1
basicConstraints=critical,CA:TRUE
`,
  )
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const key = privateKey.export({ type: 'pkcs8', format: 'pem' })
  await writeFile(join(directory.path, 'key.pem'), key, { mode: 0o600 })
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-days',
      '1',
      '-config',
      config,
      '-key',
      join(directory.path, 'key.pem'),
      '-out',
      caFile,
    ],
    { stdio: 'pipe', env: { ...process.env, PATH: process.env.WIDGET_OPENSSL_PATH } },
  )
  const server = createServer({ key, cert: await readFile(caFile) }, handler)
  resources.use(server)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return {
    origin: `https://127.0.0.1:${server.address().port}`,
    caFile,
    privateKey,
    publicKey,
    resources: resources.move(),
  }
}

async function fixture(scope) {
  const bearer = randomUUID()
  const api = { count: 3, revoked: false, calls: [] }
  async function respond(req, res) {
    res.setHeader('content-type', 'application/json')
    if (req.url === '/.well-known/openid-configuration')
      return res.end(JSON.stringify({ issuer, jwks_uri: `${issuer}/keys` }))
    if (req.url === '/keys')
      return res.end(JSON.stringify({ keys: [publicKey.export({ format: 'jwk' })] }))
    const authorized = req.headers.authorization === `Bearer ${bearer}`
    api.calls.push({
      path: req.url,
      authorized,
      body: await text(req),
      authorization: req.headers.authorization,
      cookie: req.headers.cookie,
    })
    if (api.redirect) return res.writeHead(307, { location: `${issuer}/other` }).end()
    if (api.public) return res.end(JSON.stringify({ count: api.count }))
    if (!authorized || api.revoked) return res.writeHead(401).end()
    res.end(JSON.stringify({ count: api.count }))
  }
  const {
    origin: issuer,
    caFile,
    privateKey,
    publicKey,
  } = await scope.using(
    'service',
    () => localApi(respond),
    ({ resources }) => resources.disposeAsync(),
  )
  const { settings, files, binding } = await prepareWidget({
    widget: './node_modules/@continuous-excellence/ze-great-dashboard-tools/testing/widget.mjs',
    imports: ['format.mjs'],
    images: { origins: ['https://images.example.org'], reason: 'Team logo' },
    endpoint: `${issuer}/queue`,
    caFile,
    bearer,
  })
  function requireViewer() {
    const policy = {
      issuer,
      audience: 'queue',
      authorization: { mode: 'subjects', subjects: ['member'] },
    }
    settings.board.auth = { ...policy, client_id: 'fixture' }
    settings.viewerApproval = `v1:sha256:${createHash('sha256').update(JSON.stringify(policy)).digest('hex')}`
    return (url, sub) => {
      const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
      const jwt =
        encode({ alg: 'RS256' }) +
        '.' +
        encode({ iss: issuer, aud: policy.audience, sub, exp: Math.floor(Date.now() / 1000) + 60 })
      const token = `${jwt}.${sign('sha256', Buffer.from(jwt), privateKey).toString('base64url')}`
      return fetch(`${url}/api/widget/team/open`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ ...binding, body: '{"queue": "open"}' }),
      })
    }
  }
  return { settings, api, files, requireViewer }
}

async function dashboard(scope, settings) {
  return scope.using(
    'dashboard',
    () => startDashboard(settings),
    (host) => host.close(),
  )
}

async function queue(scope, page, configure = () => {}) {
  const inputs = await fixture(scope)
  configure(inputs)
  const { settings, api, files } = inputs
  const host = await dashboard(scope, settings)
  const images = []
  await publishFiles(page, files)
  await page.route('https://images.example.org/**', (route) => {
    images.push(route.request().url())
    return route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',
    })
  })
  const frame = page.frameLocator('iframe')
  return {
    host,
    api,
    images,
    frame,
    output: frame.getByRole('status'),
    bearer: settings.bearers?.queue,
  }
}

function publicQueue({ settings, api }) {
  api.public = true
  anonymousGrant(settings)
}

async function startupSettings() {
  const { settings } = await prepareWidget({
    widget: './queue.mjs',
    endpoint: 'https://service.invalid/queue',
    bearer: randomUUID(),
  })
  return settings
}

function anonymousGrant(settings) {
  const { credential, ...grant } = settings.grants[0]
  settings.grants = [{ ...grant, anonymous: true }]
  delete settings.bearers
}

async function publicPage(scope, page, approved) {
  const html = `<output></output><script>
    const {port1, port2} = new MessageChannel()
    port1.onmessage = () => {
      port1.onmessage = ({data}) => document.querySelector('output').textContent = data.result.count
      port1.postMessage('ready')
      port1.postMessage({type:'request', id:1, body:'{"queue": "open"}'})
    }
    parent.postMessage('widget-page-v1','*',[port2])
  </script>`
  const url = 'https://pages.example.org/queue.html'
  const pin = (text) => `sha256-${createHash('sha256').update(text).digest('base64')}`
  await page.route(url, (route) =>
    route.fulfill({
      body: html,
      contentType: 'text/html',
      headers: { 'access-control-allow-origin': '*' },
    }),
  )
  return queue(scope, page, (inputs) => {
    publicQueue(inputs)
    const { settings } = inputs
    const request = settings.board.boards.team.panels[0].request_widget
    const { security_policy } = JSON.parse(request.manifest).widget
    request.manifest = JSON.stringify({
      widget: { mode: 'page', url, integrity: pin(html), security_policy },
      disclosure: 'full-json',
    })
    request.integrity = pin(request.manifest)
    const grant = settings.grants[0]
    grant.integrity = request.integrity
    delete grant.images_integrity
    if (approved) grant.page_origin = new URL(url).origin
  })
}

function observeBrowserTraffic(page) {
  const messages = []
  const requests = []
  const responses = []
  page.on('console', (message) => messages.push(message.text()))
  page.on('request', (request) => requests.push(request))
  page.on('response', (response) => responses.push(response))
  return async (bearer) => {
    const traffic = await Promise.all([
      ...requests.map(async (request) => [
        request.url(),
        await request.allHeaders(),
        request.postData(),
      ]),
      ...responses.map(async (response) => [
        await response.allHeaders(),
        response.url().includes('/api/') || response.request().isNavigationRequest()
          ? await response.text()
          : undefined,
      ]),
    ])
    return JSON.stringify([messages, traffic]).includes(bearer)
  }
}

async function loadInitialReading(page, panel) {
  await page.clock.install()
  await page.goto(panel.host.url)
  await panel.output.getByText('3 open', { exact: true }).waitFor()
}

test.describe('Installed request widget', () => {
  test('refreshes the private reading and keeps the approved logo without exposing the bearer', ({
    page,
  }) =>
    mint({
      setup: async ({ scope }) => {
        const exposed = observeBrowserTraffic(page)
        const panel = await queue(scope, page)
        await loadInitialReading(page, panel)
        const logo = panel.frame.getByRole('img', { name: 'Team logo' })
        await logo.waitFor()
        panel.api.count = 7
        return { ...panel, logo, exposed }
      },
      exercise: () => page.clock.fastForward(1000),
      verify: async (_, { api, output, logo, exposed, bearer }) => {
        await expect(output).toHaveText('7 open')
        await expect(logo).toBeVisible()
        expect(api.calls.length).toBeGreaterThanOrEqual(2)
        for (const call of api.calls)
          expect(call).toStrictEqual({
            path: '/queue',
            body: '{"queue": "open"}',
            authorized: true,
            authorization: `Bearer ${bearer}`,
            cookie: undefined,
          })
        expect(await exposed(bearer)).toBe(false)
      },
    }))
  test('anonymous module renders a changed reply without forwarding viewer credentials', ({
    page,
  }) =>
    mint({
      setup: async ({ scope }) => {
        const panel = await queue(scope, page, publicQueue)
        await page.context().addCookies([{ url: panel.host.url, name: 'viewer', value: 'private' }])
        await loadInitialReading(page, panel)
        panel.api.count = 9
        return panel
      },
      exercise: () => page.clock.fastForward(1000),
      verify: async (_, { api, output }) => {
        await expect(output).toHaveText('9 open')
        expect(api.calls.length).toBeGreaterThanOrEqual(2)
        for (const call of api.calls)
          expect(call).toStrictEqual({
            path: '/queue',
            body: '{"queue": "open"}',
            authorized: false,
            authorization: undefined,
            cookie: undefined,
          })
      },
    }))
  test('anonymous redirect fails visibly without following it', ({ page }) =>
    mint({
      setup: ({ scope }) =>
        queue(scope, page, (inputs) => {
          publicQueue(inputs)
          inputs.api.redirect = true
        }),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api, output }) => {
        await expect(page.getByText('⚠ Request failed')).toBeVisible()
        await expect(output).toHaveText('Queue unavailable')
        expect(new Set(api.calls.map((call) => call.path))).toEqual(new Set(['/queue']))
      },
    }))
  test('approved publisher page reads the public queue', ({ page }) =>
    mint({
      setup: ({ scope }) => publicPage(scope, page, true),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api, output }) => {
        await expect(output).toHaveText('3')
        expect(api.calls).toEqual([
          { path: '/queue', body: '{"queue": "open"}', authorized: false },
        ])
      },
    }))
  test('anonymous access alone cannot frame a publisher page', ({ page }) =>
    mint({
      setup: ({ scope }) => publicPage(scope, page, false),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { api }) => {
        await expect(page.getByText(/Page approval unconfirmed/).first()).toBeVisible()
        await expect(page.locator('iframe')).toHaveCount(0)
        expect(api.calls).toHaveLength(0)
      },
    }))
  test('credential revocation clears the last reading', ({ page }) =>
    mint({
      setup: async ({ scope }) => {
        const panel = await queue(scope, page)
        await loadInitialReading(page, panel)
        panel.api.revoked = true
        return panel
      },
      exercise: () => page.clock.fastForward(1000),
      verify: async (_, { output, api }) => {
        await expect(output).toHaveText('Queue unavailable')
        expect(api.calls.length).toBeGreaterThanOrEqual(2)
        expect(api.calls.at(-1).authorized).toBe(true)
      },
    }))
  for (const [name, change, message] of [
    [
      'changed static dependency',
      ({ files }) =>
        files.set('https://widgets.example.org/format.mjs', 'export const format = String'),
      'Widget module unavailable',
    ],
    [
      'removed bearer',
      ({ settings }) => {
        delete settings.bearers
      },
      'Request failed',
    ],
    [
      'untrusted certificate',
      ({ settings }) => {
        delete settings.caFile
      },
      'Request failed',
    ],
  ]) {
    test(`${name} prevents delivery`, ({ page }) =>
      mint({
        setup: ({ scope }) => queue(scope, page, change),
        exercise: ({ host }) => page.goto(host.url),
        verify: async (_, { api }) => {
          await expect(page.getByText(message, { exact: false })).toBeVisible()
          expect(api.calls).toEqual([])
        },
      }))
  }
  test('withdrawing image approval keeps the reading', ({ page }) =>
    mint({
      setup: ({ scope }) =>
        queue(scope, page, ({ settings }) => {
          delete settings.grants[0].images_integrity
        }),
      exercise: ({ host }) => page.goto(host.url),
      verify: async (_, { images, output, frame }) => {
        await expect(output).toHaveText('3 open')
        await expect(frame.getByText('Logo unavailable')).toBeVisible()
        expect(images).toEqual([])
      },
    }))
  for (const [subject, status, calls] of [
    ['member', 200, 1],
    ['outsider', 403, 0],
  ]) {
    test(`anonymous proxy checks signed viewer ${subject}`, () =>
      mint({
        setup: async ({ scope }) => {
          const inputs = await fixture(scope)
          publicQueue(inputs)
          const { settings, api, requireViewer } = inputs
          const request = requireViewer()
          return { host: await dashboard(scope, settings), request, api }
        },
        exercise: ({ request, host }) => request(host.url, subject),
        verify: (response, { api }) => {
          expect(response.status).toBe(status)
          expect(api.calls).toHaveLength(calls)
        },
      }))
  }
  test('a failing scenario releases its dashboard listener', () =>
    mint({
      setup: async () => ({
        settings: await startupSettings(),
        failure: new Error('scenario failed'),
      }),
      exercise: async ({ settings, failure }) => {
        let url
        try {
          await using host = await startDashboard(settings)
          url = host.url
          await fetch(url)
          throw failure
        } catch (error) {
          return { url, error }
        }
      },
      verify: async ({ url, error }, { failure }) => {
        expect(error).toBe(failure)
        await expect(fetch(url)).rejects.toMatchObject({ cause: { code: 'ECONNREFUSED' } })
      },
    }))
  for (const [access, configure] of [
    ['bearer', () => {}],
    ['anonymous', anonymousGrant],
  ])
    test(`preview off refuses ${access} widget grants`, () =>
      mint({
        setup: async () => {
          const settings = await startupSettings()
          configure(settings)
          return settings
        },
        exercise: async (settings) => {
          try {
            const host = await startDashboard({ ...settings, prerelease: false })
            await host.close()
          } catch (error) {
            return error
          }
          throw Error('Started with preview off')
        },
        verify: (error) => expect(error.message).toContain('(configuration)'),
      }))
})
