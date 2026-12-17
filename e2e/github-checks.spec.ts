import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, test } from '@playwright/test'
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
          await expect(checks.getByText(scan, { exact: true })).toBeHidden()
          expect(leaks).toEqual([])
        },
      }),
    )
  }
})
