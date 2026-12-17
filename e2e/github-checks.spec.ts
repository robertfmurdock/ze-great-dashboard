import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'
import { createApp } from '../packages/server/src/app.ts'
import { loadConfig } from '../packages/server/src/config.ts'
import { publicFailureEvidence, stubDashboard } from './client-support'

test.use(publicFailureEvidence)

test('opens check activity and source details on a pipeline panel', ({ page }) =>
  mint({
    setup: async () => {
      const check = {
        id: '1',
        name: 'Analysis',
        commit: 'a'.repeat(40),
        status: 'in_progress',
        conclusion: null,
        provider: { id: '2', slug: 'example', name: 'Example' },
        title: 'Scanning files',
        summary: 'Examining the project',
        startedAt: '2026-12-11T12:00:00.000Z',
        completedAt: null,
        detailsLink: 'https://example.com/check/1',
      }
      await stubDashboard(page, {
        panels: [
          {
            id: 'build',
            type: 'pipeline-status',
            running_animation: 'off',
            position: { x: 0, y: 0, w: 12, h: 8 },
          },
        ],
      })
      await page.route('**/api/panel/ze-great-team/build', (route) =>
        route.fulfill({
          json: {
            panelId: 'build',
            state: 'ok',
            observedAt: '2026-12-11T12:00:00.000Z',
            link: null,
            signal: {
              type: 'pipeline-status',
              status: 'running',
              rawStatus: 'in_progress',
              name: 'Build',
              githubChecks: {
                state: 'ok',
                observedAt: '2026-12-11T12:00:00.000Z',
                commit: check.commit,
                checks: [check],
                missingNames: [],
                moreRunsReported: false,
                ambiguousWorkflowRuns: false,
              },
            },
          },
        }),
      )
      await page.goto('/')
      return { check }
    },
    exercise: async () => page.getByText('Check summary').click(),
    verify: async (_, { check }) => {
      await expect(page.getByText(check.title)).toBeVisible()
      await expect(page.getByText(check.summary)).toBeVisible()
      await expect(page.getByRole('link', { name: `View ${check.name} details` })).toHaveAttribute(
        'href',
        check.detailsLink,
      )
    },
  }))

test.describe('commit check progress', () => {
  const gradle =
    '### Running now\n- `:app:test` — 8s\n\n12 tasks finished · 30s since reporting started\n\n- `:app:compileKotlin — from cache`'
  const browser = 'Running shard 3 of 8 · Firefox'
  const scan = '<img src="/leak"> Scanning dependencies'
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 2560, height: 1440 },
  ]) {
    test(`keeps parallel reports and statuses in view beside other panels at ${viewport.width}px`, ({
      page,
    }) =>
      mint({
        setup: async () => {
          await page.setViewportSize(viewport)
          const names = ['Gradle', 'Browser tests', 'Security scan']
          const commit = 'a'.repeat(40)
          const observedAt = new Date().toISOString()
          const checks = names.map((name, i) => ({
            name,
            id: String(i),
            commit,
            status: 'in_progress',
            conclusion: null,
            provider: { id: '1', name: 'Provider', slug: 'provider' },
            title: name,
            summary: [gradle, browser, scan][i],
            startedAt: observedAt,
            completedAt: null,
            detailsLink: null,
          }))
          await stubDashboard(
            page,
            {
              panels: [
                {
                  id: 'build',
                  type: 'pipeline-status',
                  running_animation: 'off',
                  github_checks: { names, progress: names.slice(0, 2) },
                  position: { x: 0, y: 0, w: 6, h: 12 },
                },
                { id: 'tests', type: 'test-count', position: { x: 6, y: 0, w: 6, h: 6 } },
                { id: 'deploy', type: 'pipeline-status', position: { x: 6, y: 6, w: 6, h: 6 } },
              ],
            },
            'ze-great-team',
            undefined,
            true,
          )
          const signals = {
            build: {
              type: 'pipeline-status',
              status: 'running',
              rawStatus: 'in_progress',
              name: 'Build',
              githubChecks: {
                state: 'ok',
                observedAt,
                commit,
                checks,
                missingNames: [],
                moreRunsReported: false,
                ambiguousWorkflowRuns: false,
              },
            },
            tests: {
              type: 'test-count',
              status: 'reported',
              total: 1248,
              successful: true,
              run: { id: '1', attempt: 1, updatedAt: observedAt },
            },
            deploy: {
              type: 'pipeline-status',
              status: 'failed',
              rawStatus: 'failure',
              name: 'Deploy',
            },
          }
          for (const [panelId, signal] of Object.entries(signals))
            await page.route(`**/api/panel/ze-great-team/${panelId}`, (route) =>
              route.fulfill({ json: { panelId, state: 'ok', observedAt, signal, link: null } }),
            )
          return { names }
        },
        exercise: () => page.goto('/'),
        verify: async (_, { names }) => {
          const checks = page.getByRole('region', { name: 'GitHub checks' })
          await expect(checks.getByText(/Last reported/)).toHaveCount(2)
          await expect(page.getByText('1,248 tests')).toBeInViewport()
          await expect(
            page.locator('[data-panel-status]').filter({ hasText: 'Failed' }),
          ).toBeInViewport({ ratio: 1 })
          const shard = checks.getByText(browser, { exact: true }).filter({ visible: true })
          const disclosure = checks.getByText('Check summary').nth(1)
          const height = (node: Element) => {
            const range = document.createRange()
            range.selectNodeContents(node)
            return range.getBoundingClientRect().height
          }
          expect(await shard.evaluate(height)).toBeGreaterThan(await disclosure.evaluate(height))
          for (const name of names)
            await expect(checks.getByText(`${name} · in_progress · Provider`)).toBeInViewport({
              ratio: 1,
            })
          for (const report of await checks.getByText(/Last reported/).all())
            await expect(report).toBeInViewport({ ratio: 1 })
          expect(await checks.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
        },
      }))
  }
  for (const scenario of [
    {
      name: 'shows two selected reports on a laptop',
      width: 1366,
      height: 768,
      progress: ['Gradle', 'Browser tests'],
      expected: [
        '### Running now - `:app:test` — 8s 12 tasks finished · 30s since reporting started…',
        browser,
      ],
      enabled: true,
    },
    {
      name: 'moves progress to the scan on a wall',
      width: 2560,
      height: 1440,
      progress: ['Security scan'],
      expected: [scan],
      enabled: true,
    },
    {
      name: 'ignores progress with the client switch off',
      width: 1366,
      height: 768,
      progress: ['Gradle', 'Browser tests'],
      expected: [],
      enabled: false,
    },
  ]) {
    test(scenario.name, ({ page }) =>
      mint({
        setup: async () => {
          await page.setViewportSize({ width: scenario.width, height: scenario.height })
          const panel = {
            id: 'build',
            type: 'pipeline-status',
            source: 'github',
            pipeline: 'main.yml',
            running_animation: 'off' as const,
            position: { x: 0, y: 0, w: 12, h: 8 },
            github_checks: {
              names: ['Gradle', 'Browser tests', 'Security scan'],
              progress: scenario.progress,
            },
          }
          const board = { panels: [panel] }
          const head_sha = 'a'.repeat(40)
          const check_runs = [
            ['Gradle', gradle],
            ['Browser tests', browser],
            ['Security scan', scan],
            ['Unselected', 'Private task'],
          ].map(([name, summary], index) => ({
            id: index + 1,
            name,
            head_sha,
            status: 'in_progress',
            conclusion: null,
            app: { id: index + 1, name: 'Provider' },
            output: { title: name, summary },
          }))
          const app = createApp({
            config: loadConfig({
              ASSET_PATH: 'https://assets.example.com/1.0.0',
              ENABLE_PRERELEASE_FEATURES: 'true',
            }),
            boardConfig: {
              sources: { github: { type: 'github-actions', repo: 'example-org/example-repo' } },
              boards: { 'ze-great-team': board },
            },
            fetcher: async (url) =>
              String(url).includes('/check-runs')
                ? Response.json({ total_count: check_runs.length, check_runs })
                : Response.json({
                    workflow_runs: [
                      {
                        id: 101,
                        head_sha,
                        name: 'Build',
                        status: 'in_progress',
                        conclusion: null,
                        html_url: 'https://github.com/example-org/example-repo/actions/runs/101',
                      },
                    ],
                  }),
          })
          await stubDashboard(page, board, 'ze-great-team', undefined, scenario.enabled)
          const path = '/api/panel/ze-great-team/build'
          await page.route(`**${path}`, async (route) =>
            route.fulfill({ json: await (await app.request(path)).json() }),
          )
          const leaks: string[] = []
          page.on('request', (request) => {
            if (request.url().endsWith('/leak')) leaks.push(request.url())
          })
          return { leaks }
        },
        exercise: () => page.goto('/'),
        verify: async (_, { leaks }) => {
          const checks = page.getByRole('region', { name: 'GitHub checks' })
          await expect(checks.getByText('Check summary')).toHaveCount(3)
          await expect(checks.getByText(/Last reported/)).toHaveText(
            scenario.expected.map((text) => `Last reported: ${text}`),
          )
          for (const report of await checks.getByText(/Last reported/).all())
            await expect(report).toBeInViewport({ ratio: 1 })
          await expect(checks.getByText(/Security scan · in_progress · Provider/)).toBeInViewport({
            ratio: 1,
          })
          await expect(checks.getByText(/Unselected/)).toHaveCount(0)
          await expect(checks.getByRole('group').getByText(scan, { exact: true })).toBeHidden()
          expect(leaks).toEqual([])
        },
      }),
    )
  }
})

test.describe('same-name reports on a failed workflow', () => {
  const path = '**/api/panel/ze-great-team/build'
  const name = 'Browser tests'
  const commit = 'a'.repeat(40)
  function run(id: string, summary: string) {
    return {
      name,
      id,
      summary,
      commit,
      status: 'in_progress',
      conclusion: null,
      title: null,
      provider: null,
      startedAt: null,
      completedAt: null,
      detailsLink: null,
    }
  }
  async function arrange(page: Page) {
    await page.clock.install()
    await stubDashboard(
      page,
      {
        panels: [
          {
            id: 'build',
            type: 'pipeline-status',
            github_checks: { names: [name], progress: [name] },
            position: { x: 0, y: 0, w: 6, h: 12 },
          },
        ],
      },
      'ze-great-team',
      undefined,
      true,
    )
    const first = run('1', 'Starting')
    const sibling = run('2', 'Collecting')
    const observedAt = new Date().toISOString()
    const reports = {
      state: 'ok',
      observedAt,
      commit,
      checks: [first, sibling],
      missingNames: ['Security scan'],
      moreRunsReported: false,
      ambiguousWorkflowRuns: true,
    }
    const respond = (githubChecks: unknown) =>
      page.route(path, (route) =>
        route.fulfill({
          json: {
            state: 'ok',
            panelId: 'build',
            observedAt,
            link: null,
            signal: {
              type: 'pipeline-status',
              status: 'failed',
              rawStatus: 'failure',
              name: 'Build',
              githubChecks,
            },
          },
        }),
      )
    await respond(reports)
    await page.goto('/')
    const disclosure = page.getByText('Check summary').first()
    await disclosure.focus()
    return { respond, reports, first, sibling, disclosure }
  }
  async function retainedEvidence(page: Page) {
    await expect(page.getByText(/association is unclear/)).toBeInViewport({ ratio: 1 })
    await expect(page.getByText(/Check not found: Security scan/)).toBeInViewport({ ratio: 1 })
    await expect(page.locator('[data-panel-status]').filter({ hasText: 'Failed' })).toBeInViewport({
      ratio: 1,
    })
  }
  test('wraps a refreshed task path without moving focus or replacing its sibling', ({ page }) =>
    mint({
      setup: async () => {
        const { respond, reports, first, sibling, disclosure } = await arrange(page)
        const summary = `:app:${'module:'.repeat(15)}test`
        await respond({ ...reports, checks: [{ ...first, summary }, sibling] })
        return { disclosure, summary, sibling }
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { disclosure, summary, sibling }) => {
        const checks = page.getByRole('region', { name: 'GitHub checks' })
        await expect(checks.getByText(/Last reported/)).toHaveText([
          `Last reported: ${summary.slice(0, 80)}…`,
          `Last reported: ${sibling.summary}`,
        ])
        expect(await checks.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
        await expect(disclosure).toBeFocused()
        await retainedEvidence(page)
      },
    }))
  test('keeps disclosure focus as a report completes', ({ page }) =>
    mint({
      setup: async () => {
        const { respond, reports, first, sibling, disclosure } = await arrange(page)
        const updated = { ...first, summary: `:app:${'module:'.repeat(15)}test` }
        await respond({ ...reports, checks: [updated, sibling] })
        await page.clock.fastForward(60000)
        await page.getByText(/module:.*…/).waitFor()
        await respond({
          ...reports,
          checks: [{ ...updated, status: 'completed', conclusion: 'success' }, sibling],
        })
        return { disclosure, sibling }
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { disclosure, sibling }) => {
        await expect(page.getByText(/completed · success/)).toBeInViewport()
        await expect(disclosure).toBeFocused()
        await expect(page.getByText(/Last reported/)).toHaveText([
          `Last reported: ${sibling.summary}`,
        ])
        await retainedEvidence(page)
      },
    }))
  test('keeps the delay warning beside retained reports', ({ page }) =>
    mint({
      setup: async () => {
        const { disclosure } = await arrange(page)
        await page.route(path, (route) => route.abort())
        return { disclosure }
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { disclosure }) => {
        await expect(page.getByText(/Updates delayed/).last()).toBeInViewport()
        await expect(disclosure).toBeFocused()
        await expect(page.getByText(/Last reported/)).toHaveCount(2)
        await retainedEvidence(page)
      },
    }))
  test('replaces both reports when the check read fails', ({ page }) =>
    mint({
      setup: async () => {
        const { respond, reports } = await arrange(page)
        await respond({
          state: 'error',
          observedAt: reports.observedAt,
          error: { kind: 'unreachable', message: 'Timeout' },
        })
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async () => {
        await expect(page.getByText(/Checks unavailable: Timeout/)).toBeInViewport()
        await expect(page.getByText(/Last reported/)).toHaveCount(0)
        await expect(
          page.locator('[data-panel-status]').filter({ hasText: 'Failed' }),
        ).toBeInViewport({ ratio: 1 })
      },
    }))
})
