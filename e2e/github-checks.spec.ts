import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Locator, type Page, test } from '@playwright/test'
import { createApp } from '../packages/server/src/app.ts'
import { loadConfig } from '../packages/server/src/config.ts'
import { publicFailureEvidence, runningFieldGeometry, stubDashboard } from './client-support'

const nativeBrowser = process.env.PW_TEST_NATIVE_BROWSER === '1'
test.use(publicFailureEvidence)
if (nativeBrowser) {
  test.use({
    launchOptions: async ({ launchOptions }, use) =>
      use({ ...launchOptions, ignoreDefaultArgs: ['--hide-scrollbars'] }),
  })
}

test('keeps completed status and timing aligned when one build adds a check', ({ page }) =>
  mint({
    setup: async () => {
      await page.setViewportSize({ width: 1700, height: 1440 })
      const observedAt = new Date().toISOString()
      const panels = ['basic', 'checked'].map((id, index) => ({
        id,
        type: 'pipeline-status',
        position: { x: index * 3, y: 0, w: 3, h: 4 },
      }))
      const checks = runningChecks(observedAt, 'a'.repeat(40), { Gradle: 'Done' })
      const githubChecks = {
        ...checks,
        checks: checks.checks.map((check) => ({
          ...check,
          status: 'completed',
          conclusion: 'success',
          completedAt: observedAt,
        })),
      }
      const signal = {
        type: 'pipeline-status',
        status: 'passed',
        rawStatus: 'success',
        name: 'Build',
        branch: 'main',
        durationMs: 517000,
      }
      await stubDashboard(page, {
        panels: [panels[0], { ...panels[1], github_checks: { names: ['Gradle'] } }],
      })
      await page.route('**/api/panel/**', (route) => {
        const panelId = new URL(route.request().url()).pathname.split('/').at(-1)
        return route.fulfill({
          json: {
            panelId,
            state: 'ok',
            observedAt,
            link: 'https://example.com/build',
            signal: panelId === 'basic' ? signal : { ...signal, githubChecks },
          },
        })
      })
    },
    exercise: () => page.goto('/'),
    verify: async () => {
      const checks = page.getByRole('region', { name: 'GitHub checks' })
      await expect(checks.getByText(/Gradle ·/)).toBeInViewport()
      for (const reading of [page.locator('[data-panel-status]'), page.getByText('Took 8m 37s')]) {
        await expect(reading).toHaveCount(2)
        const [basic, checked] = await reading.evaluateAll((nodes) =>
          nodes.map((node) => node.getBoundingClientRect().top),
        )
        expect(checked).toBeCloseTo(basic ?? NaN, 0)
      }
    },
  }))

async function stubFailedCheck(
  page: Page,
  position: { x: number; y: number; w: number; h: number },
) {
  const panel = {
    id: 'checkout',
    type: 'pipeline-status',
    position,
    github_checks: { names: ['Gradle'] },
    test_results: { artifact: 'test-count', entry: 'counts.json' },
  }
  const observedAt = new Date().toISOString()
  const reports = runningChecks(observedAt, 'a'.repeat(40), {
    Gradle: '1248 tests · checking Kotlin',
  })
  const signal = {
    type: 'pipeline-status',
    name: 'Build',
    branch: 'main',
    status: 'failed',
    rawStatus: 'failure',
    durationMs: 65000,
    testResults: {
      state: 'ok',
      observedAt,
      signal: { type: 'test-count', status: 'reported', total: 1248, successful: true },
    },
    githubChecks: {
      ...reports,
      checks: reports.checks.map((check) => ({
        ...check,
        status: 'completed',
        conclusion: 'failure',
        completedAt: observedAt,
      })),
    },
  }
  await stubDashboard(page, { panels: [panel] })
  await page.route('**/api/panel/ze-great-team/checkout', (route) =>
    route.fulfill({
      json: {
        panelId: panel.id,
        state: 'ok',
        observedAt,
        link: 'https://example.com/build',
        signal,
      },
    }),
  )
}

for (const { width, height, columns } of [
  { width: 1198, height: 715, columns: 4 },
  { width: 1592, height: 732, columns: 3 },
]) {
  test(`shows the failure word beside its glyph on a 378×360 build at ${width}px`, ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width, height })
        await stubFailedCheck(page, { x: 0, y: 0, w: columns, h: 8 })
      },
      exercise: () => page.goto('/'),
      verify: async () => {
        const word = page.getByText('Failed', { exact: true })
        const glyph = page.getByText('✕', { exact: true })
        await expect(word).toBeInViewport({ ratio: 1 })
        const panel = await page.locator('[data-panel]').boundingBox()
        expect(panel?.width).toBeCloseTo(378, 0)
        expect(panel?.height).toBeCloseTo(360, 0)
        await expect(glyph).toBeInViewport({ ratio: 1 })
        const icon = await glyph.boundingBox()
        const label = await word.boundingBox()
        if (!icon || !label) throw new Error('Missing status')
        expect(label.x).toBeGreaterThanOrEqual(icon.x + icon.width)
        expect(icon.y + icon.height / 2).toBeGreaterThan(label.y)
        expect(icon.y + icon.height / 2).toBeLessThan(label.y + label.height)
        await expect(
          page.locator('summary').filter({ hasText: 'Gradle · failure' }),
        ).toBeInViewport({ ratio: 1 })
      },
    }))
}

for (const width of [1280, 1920]) {
  test(`keeps the failed check readable below the test count at ${width}×720`, ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width, height: 720 })
        await stubFailedCheck(page, { x: 8, y: 8, w: 4, h: 4 })
      },
      exercise: () => page.goto('/'),
      verify: async () => {
        const failure = page.locator('summary').filter({ hasText: 'Gradle · failure' })
        await expect(failure).toBeInViewport({ ratio: 1 })
        await expect(page.getByText('Took 1m 5s')).toBeInViewport({ ratio: 1 })
        await expect(page.getByText('1,248 tests', { exact: true })).toBeInViewport({ ratio: 1 })
      },
    }))
}

test.describe('commit check progress', () => {
  test('keeps runway timing separate from age after the first check registers', ({ page }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 1280, height: 900 })
        const observedAt = new Date().toISOString()
        const commit = 'a'.repeat(40)
        const name = 'Gradle'
        const panel = {
          id: 'build',
          type: 'pipeline-status',
          running_animation: 'runway' as const,
          position: { x: 0, y: 0, w: 4, h: 6 },
          github_checks: { names: [name, 'Scan'], progress: [name], defer_missing: true },
        }
        await stubDashboard(page, { panels: [panel] })
        const signal = {
          type: 'pipeline-status',
          status: 'running',
          rawStatus: 'in_progress',
          name: 'Build',
          runStartedAt: new Date(Date.now() - 64000).toISOString(),
          estimatedDurationMs: 160000,
          githubChecks: {
            state: 'ok',
            observedAt,
            commit,
            checks: [
              {
                id: '1',
                name,
                commit,
                status: 'queued',
                conclusion: null,
                provider: null,
                title: null,
                summary: null,
                startedAt: null,
                completedAt: null,
                detailsLink: null,
              },
            ],
            missingNames: ['Scan'],
            moreRunsReported: false,
            ambiguousWorkflowRuns: false,
          },
        }
        await page.route('**/api/panel/ze-great-team/build', (route) =>
          route.fulfill({
            json: { panelId: panel.id, state: 'ok', observedAt, signal, link: null },
          }),
        )
        return { name }
      },
      exercise: () => page.goto('/'),
      verify: async (_, { name }) => {
        const checks = page.getByRole('region', { name: 'GitHub checks' })
        await expect(checks.getByText(new RegExp(name))).toBeVisible()
        await expect(checks.getByText(/Check not found/)).toHaveCount(0)
        const runway = page.locator('[data-running-progress="runway"]')
        const age = page.getByText(/Started 1m ago/)
        await expect(age).toBeInViewport()
        await expect(runway.getByText(/~2:40/)).toBeInViewport()
        expect(await runway.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
      },
    }))
  const gradle = gradleReport(':app:test')
  const browser = 'Running shard 3 of 8 · Firefox'
  const scan = '<img src="/leak"> Scanning dependencies'

  for (const task of [':tools-tests:tagger:test', ':tools-tests:tagger:build']) {
    test(`shows the entire reported ${task} beside an overdue build's timing`, ({ page }) =>
      mint({
        setup: () => stubCrowdedBuild(page, gradleReport(task)),
        exercise: () => page.goto('/'),
        verify: async (_, { build }) => {
          const report = build.getByRole('note', { name: 'Last reported' })
          const reportedTask = report.getByText(task, { exact: true })
          await expect(reportedTask).toBeInViewport({ ratio: 1 })
          expect(await reportedTask.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
          await expect(build.getByText('Build › Build')).toBeInViewport({ ratio: 1 })
          await expect(build.getByText(/8:37\/~8:14/)).toBeInViewport()
          await expect(build.getByText(/Started 8m ago/)).toBeInViewport()
          const field = build.locator('[data-running-field]')
          await expect(field).toBeInViewport()
          expect((await runningFieldGeometry(field)).fillsPanel).toBe(true)
        },
      }))
  }
  test('fits both provider reports below a missing check warning on a compact build', ({ page }) =>
    mint({
      setup: () =>
        stubCrowdedBuild(page, gradleReport(':tools-tests:tagger:build'), 'Shard 3 of 8 · Firefox'),
      exercise: () => page.goto('/'),
      verify: async (_, { build }) => {
        await expect(build.getByText(/Check not found: Browser tests/)).toBeInViewport({ ratio: 1 })
        for (const provider of ['Provider', 'Build service']) {
          const row = build.locator('summary').filter({ hasText: provider })
          await expect(row.getByRole('note')).toBeInViewport({ ratio: 1 })
        }
      },
    }))

  test.describe('plain check details', () => {
    test.use({ hasTouch: true })
    test('taps the provider to open a long report below the warning', ({ page }) =>
      mint({
        setup: async () => {
          const { build } = await stubCrowdedBuild(
            page,
            `First task\n${'long:'.repeat(45)}\nFinal task`,
            'Second report',
            'failure',
          )
          await page.goto('/')
          return { build }
        },
        exercise: ({ build }) => build.getByText('✕ Gradle · failure · Provider').tap(),
        verify: async (_, { build }) => {
          await expect(build.getByText(/Check not found: Browser tests/)).toBeInViewport({
            ratio: 1,
          })
          const report = build.getByText(/Final task/)
          expect(await reportLines(report, 'First task')).toMatchObject({
            visible: true,
            fits: true,
          })
          await expect(build.getByText('Second report')).toBeHidden()
        },
      }))
    for (const first of ['failure', 'success'] as const) {
      test(`fits plain Gradle identities with ${first} first`, ({ page }) =>
        mint({
          setup: () => stubCrowdedBuild(page, gradle, 'Second report', first),
          exercise: () => page.goto('/'),
          verify: async (_, { build }) => {
            await expect(build.getByText(/Check not found: Browser tests/)).toBeInViewport({
              ratio: 1,
            })
            expect((await build.boundingBox())?.width).toBeCloseTo(405, 0)
            expect((await build.boundingBox())?.height).toBeCloseTo(407, 0)
            const identities =
              first === 'failure'
                ? [
                    '✕ Gradle · failure · Provider',
                    '✓ Gradle · success · Build service integration team',
                  ]
                : [
                    '✓ Gradle · success · Provider',
                    '✕ Gradle · failure · Build service integration team',
                  ]
            for (const identity of identities)
              await expect(build.getByText(identity, { exact: true })).toBeInViewport({ ratio: 1 })
          },
        }))
    }
  })
  const task = ':tools-tests:tagger:test'
  const path = `:tools:${'subproject'.repeat(14)}:build`
  const last = 'Finished collecting task results'
  async function crowdedReport(page: Page) {
    const summary = [gradleReport(task), path, last].join('\n')
    const { build } = await stubCrowdedBuild(page, summary)
    await page.goto('/')
    // The remote browser forces hidden scrollbars. Reserve the same width there.
    await page.addStyleTag({
      content: nativeBrowser
        ? '::-webkit-scrollbar { width: 15px; height: 15px } ::-webkit-scrollbar-thumb { background: silver }'
        : 'section[aria-label="GitHub checks"]:has(details[open]) { border-right: 15px solid transparent }',
    })
    const checks = build.getByRole('region', { name: 'GitHub checks' })
    const disclosure = checks.locator('summary').filter({ hasText: 'Gradle' })
    await disclosure.focus()
    const report = checks.locator('details > p').filter({ hasText: last })
    return { build, checks, disclosure, report, position: await build.boundingBox() }
  }

  function reportLines(report: Locator, value: string) {
    return report.evaluate((p, value) => {
      const region = p.closest('section')
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
      let text = walker.nextNode()
      while (text && !text.textContent?.includes(value)) text = walker.nextNode()
      if (!region || !(text instanceof Text)) throw new Error('Missing check report text or region')
      const bounds = region.getBoundingClientRect()
      const start = text.data.indexOf(value)
      const range = document.createRange()
      range.setStart(text, start)
      range.setEnd(text, start + value.length)
      const lines = Array.from(range.getClientRects())
      return {
        count: lines.length,
        fits: lines.every(
          (r) => r.left >= bounds.left && r.right <= bounds.left + region.clientWidth,
        ),
        visible:
          lines.length > 0 &&
          lines.every((r) => r.top >= bounds.top && r.bottom <= bounds.top + region.clientHeight),
      }
    }, value)
  }

  test('opens Gradle with the first task in view and wraps the long path', ({ page }) =>
    mint({
      setup: () => crowdedReport(page),
      exercise: ({ disclosure }) => disclosure.click(),
      verify: async (_, context) => {
        const { build, checks, position } = context
        expect(position?.width).toBeCloseTo(405, 0)
        expect(position?.height).toBeCloseTo(407, 0)
        await expect(checks.getByRole('note', { name: 'Last reported' })).toHaveCount(0)
        expect(
          await checks.evaluate((el) => ({
            gutter: el.offsetWidth - el.clientWidth,
            overflow: el.scrollWidth - el.clientWidth,
          })),
        ).toEqual({ gutter: 15, overflow: 0 })
        expect(await reportLines(context.report, task)).toMatchObject({ fits: true, visible: true })
        const wrapped = await reportLines(context.report, path)
        expect(wrapped.count).toBeGreaterThan(1)
        expect(wrapped.fits).toBe(true)
        expect(await build.boundingBox()).toEqual(position)
      },
    }))

  async function openedReport(page: Page) {
    const context = await crowdedReport(page)
    await page.keyboard.press('Enter')
    await context.report.waitFor()
    return context
  }

  test('scrolls to the final Gradle line with End', ({ page }) =>
    mint({
      setup: async () => {
        const context = await openedReport(page)
        return { ...context, before: await reportLines(context.report, last) }
      },
      exercise: () => page.keyboard.press('End'),
      verify: async (_, context) => {
        expect(context.before.visible).toBe(false)
        await expect
          .poll(() => reportLines(context.report, last))
          .toMatchObject({ visible: true, fits: true })
        expect(await context.build.boundingBox()).toEqual(context.position)
      },
    }))

  test('returns to the focused Gradle preview after reading the report', ({ page }) =>
    mint({
      setup: async () => {
        const context = await openedReport(page)
        await context.checks.evaluate((el) => {
          el.scrollTop = el.scrollHeight
        })
        return context
      },
      exercise: () => page.keyboard.press('Enter'),
      verify: async (_, { report, disclosure, build, position }) => {
        await expect(report).toBeHidden()
        await expect(disclosure).toBeFocused()
        const preview = disclosure.getByRole('note', { name: 'Last reported' })
        await expect(preview).toHaveText(
          `Running now · ${task} — 8s · 12 tasks finished · 30s since reporting started…`,
        )
        await expect(preview.getByText(task, { exact: true })).toBeInViewport({ ratio: 1 })
        expect(await build.boundingBox()).toEqual(position)
      },
    }))

  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 2560, height: 1440 },
  ]) {
    test(`fits three check rows beside animation, tests and timing at ${viewport.width}px`, ({
      page,
    }) =>
      mint({
        setup: async () => {
          await page.setViewportSize(viewport)
          const reports = { Gradle: gradle, 'Browser tests': browser, 'Security scan': scan }
          const names = Object.keys(reports)
          const observedAt = new Date().toISOString()
          await stubDashboard(page, {
            panels: [
              {
                id: 'build',
                type: 'pipeline-status',
                running_animation: 'telemetry-bloom',
                github_checks: { names, progress: names.slice(0, 2) },
                position: { x: 0, y: 0, w: 6, h: 6 },
              },
              { id: 'tests', type: 'test-count', position: { x: 6, y: 0, w: 6, h: 6 } },
              { id: 'deploy', type: 'pipeline-status', position: { x: 6, y: 6, w: 6, h: 6 } },
            ],
          })
          const signals = {
            build: {
              type: 'pipeline-status',
              status: 'running',
              rawStatus: 'in_progress',
              name: 'Build',
              branch: 'main',
              runStartedAt: new Date(Date.now() - 92000).toISOString(),
              estimatedDurationMs: 300000,
              testResults: {
                state: 'ok',
                observedAt,
                signal: { type: 'test-count', status: 'reported', total: 1248, successful: true },
              },
              githubChecks: runningChecks(observedAt, 'a'.repeat(40), reports),
            },
            tests: {
              type: 'test-count',
              status: 'reported',
              total: 3421,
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
          const reports = checks.getByRole('note', { name: 'Last reported' })
          const build = page.locator('[data-panel-id="build"]')
          await expect(reports).toHaveCount(2)
          const browserReport = reports.filter({ hasText: browser })
          const gradlePreview = reports.filter({ hasText: ':app:test' })
          await expectTogetherInViewport(page, {
            fullyVisible: [
              page.locator('[data-panel-status]').filter({ hasText: 'Failed' }),
              gradlePreview.getByText(':app:test', { exact: true }),
              ...names.map((name) => checks.getByText(`◌ ${name}`, { exact: true })),
              gradlePreview,
              browserReport,
            ],
            inViewport: [
              page.getByText('1,248 tests'),
              build.locator('[data-running-field]'),
              build.getByText(/~5:00/),
              build.getByText(/Started 1m ago/),
              checks.getByText(/Commit aaaaaaa/),
              checks.getByText(/Checks read just now/),
              checks.getByText('◌ in_progress'),
            ],
          })
          expect(
            await checks.evaluate((el) => ({
              horizontal: el.scrollWidth - el.clientWidth,
              vertical: el.scrollHeight - el.clientHeight,
            })),
          ).toEqual({ horizontal: 0, vertical: 0 })
          expect(await browserReport.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
          const count = gradlePreview.getByText(/12 tasks finished/)
          expect(
            await count.evaluate((element) => {
              const text = [...element.childNodes].find((node) =>
                node.textContent?.includes('12 tasks finished'),
              )
              if (!text || !element.parentElement) throw new Error('Missing report line')
              const range = document.createRange()
              range.setStart(text, 0)
              range.setEnd(text, (text.textContent ?? '').indexOf('finished') + 'finished'.length)
              return (
                range.getBoundingClientRect().right <=
                element.parentElement.getBoundingClientRect().right
              )
            }),
          ).toBe(true)
        },
      }))
  }
  for (const scenario of [
    {
      name: 'shows two selected reports on a supported laptop board',
      width: 1366,
      height: 768,
      progress: ['Gradle', 'Browser tests'],
      expected: [
        'Running now · :app:test — 8s · 12 tasks finished · 30s since reporting started…',
        browser,
      ],
      prerelease: false,
    },
    {
      name: 'moves progress to the scan on a wall',
      width: 2560,
      height: 1440,
      progress: ['Security scan'],
      expected: [scan],
      prerelease: true,
    },
    {
      name: 'keeps summaries collapsed when progress is omitted',
      width: 1366,
      height: 768,
      progress: undefined,
      expected: [],
      prerelease: false,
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
              ENABLE_PRERELEASE_FEATURES: String(scenario.prerelease),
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
          await stubDashboard(page, board, 'ze-great-team', undefined, scenario.prerelease)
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
          await expect(checks.getByRole('group')).toHaveCount(3)
          await expect(checks.getByRole('note', { name: 'Last reported' })).toHaveText(
            scenario.expected,
          )
          for (const report of await checks.getByRole('note', { name: 'Last reported' }).all())
            await expect(report).toBeInViewport({ ratio: 1 })
          await expect(checks.getByText(/◌ Security scan/)).toBeInViewport({
            ratio: 1,
          })
          await expect(checks.getByText(/Unselected/)).toHaveCount(0)
          await expect(checks.locator('details > p').filter({ hasText: scan })).toBeHidden()
          expect(leaks).toEqual([])
        },
      }),
    )
  }
})

test.describe('GitHub checks on a failed workflow', () => {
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
  async function failedWorkflow(page: Page, now: Date) {
    await stubDashboard(page, {
      panels: [
        {
          id: 'build',
          type: 'pipeline-status',
          github_checks: { names: [name], progress: [name] },
          position: { x: 0, y: 0, w: 6, h: 12 },
        },
      ],
    })
    return (githubChecks: unknown) =>
      page.route(path, (route) =>
        route.fulfill({
          json: {
            state: 'ok',
            panelId: 'build',
            observedAt: now.toISOString(),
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
  }
  const longTask = `:app:${'module:'.repeat(15)}test`
  async function arrange(page: Page, summary = 'Starting') {
    const now = new Date()
    await page.clock.install({ time: now })
    const respond = await failedWorkflow(page, now)
    const first = {
      ...run('1', summary),
      title: 'Scanning files',
      detailsLink: 'https://example.com/check/1',
    }
    const sibling = run('2', 'Collecting')
    const reports = {
      state: 'ok',
      observedAt: new Date(now.getTime() - 120_000).toISOString(),
      commit,
      checks: [first, sibling],
      missingNames: ['Security scan'],
      moreRunsReported: false,
      ambiguousWorkflowRuns: true,
    }
    await respond(reports)
    await page.goto('/')
    const disclosure = page.locator('summary').filter({ hasText: name }).first()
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
  test('opens the focused report with Enter', ({ page }) =>
    mint({
      setup: () => arrange(page),
      exercise: () => page.keyboard.press('Enter'),
      verify: async (_, { first, disclosure }) => {
        await expect(disclosure).toBeFocused()
        await expect(page.getByText(first.title)).toBeVisible()
        await expect(page.locator('details > p').filter({ hasText: first.summary })).toBeVisible()
        await expect(
          page.getByRole('link', { name: `View ${first.name} details` }),
        ).toHaveAttribute('href', first.detailsLink)
      },
    }))
  test('bounds a refreshed task path without moving focus or replacing its sibling', ({ page }) =>
    mint({
      setup: async () => {
        const { respond, reports, first, sibling, disclosure } = await arrange(page)
        await respond({ ...reports, checks: [{ ...first, summary: longTask }, sibling] })
        return { disclosure, sibling }
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { disclosure, sibling }) => {
        const checks = page.getByRole('region', { name: 'GitHub checks' })
        await expect(checks.getByRole('note', { name: 'Last reported' })).toHaveText([
          `${longTask.slice(0, 80)}…`,
          sibling.summary,
        ])
        expect(await checks.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
        await expect(disclosure).toBeFocused()
        await retainedEvidence(page)
      },
    }))
  test('keeps disclosure focus as a report completes', ({ page }) =>
    mint({
      setup: async () => {
        const { respond, reports, first, sibling, disclosure } = await arrange(page, longTask)
        await disclosure
          .getByRole('note', { name: 'Last reported' })
          .filter({ hasText: /module:.*…/ })
          .waitFor()
        await respond({
          ...reports,
          checks: [{ ...first, status: 'completed', conclusion: 'success' }, sibling],
        })
        return { disclosure, sibling }
      },
      exercise: () => page.clock.fastForward(60000),
      verify: async (_, { disclosure, sibling }) => {
        await expect(disclosure.getByText(/Browser tests · success/)).toBeInViewport()
        await expect(disclosure).toBeFocused()
        await expect(page.getByRole('note', { name: 'Last reported' })).toHaveText([
          sibling.summary,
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
        await expect(page.getByText('Checks read 3m ago')).toBeInViewport()
        await expect(page.getByText('Report time unknown')).toBeInViewport()
        await expect(disclosure).toBeFocused()
        await expect(page.getByRole('note', { name: 'Last reported' })).toHaveCount(2)
        await retainedEvidence(page)
      },
    }))
  test('keeps the check error and failed workflow in view together', ({ page }) =>
    mint({
      setup: async () => {
        const now = new Date()
        const respond = await failedWorkflow(page, now)
        await respond({
          state: 'error',
          observedAt: now.toISOString(),
          error: { kind: 'unreachable', message: 'Timeout' },
        })
      },
      exercise: () => page.goto('/'),
      verify: async () => {
        await expect(page.getByText(/Checks unavailable: Timeout/)).toBeInViewport({ ratio: 1 })
        await expect(
          page.locator('[data-panel-status]').filter({ hasText: 'Failed' }),
        ).toBeInViewport({ ratio: 1 })
      },
    }))
})

async function expectTogetherInViewport(
  page: Page,
  { fullyVisible, inViewport }: { fullyVisible: Locator[]; inViewport: Locator[] },
) {
  const targets = [...fullyVisible, ...inViewport]
  await expect
    .poll(async () => {
      const matches = await Promise.all(targets.map((target) => target.elementHandles()))
      try {
        for (const [index, group] of matches.entries()) {
          if (group.length !== 1) return [`${targets[index]} matched ${group.length} elements`]
        }
        return await page.evaluate(
          clippedReadings,
          matches.flat().map((node, index) => ({
            node,
            full: index < fullyVisible.length,
          })),
        )
      } finally {
        await Promise.all(matches.flat().map((handle) => handle.dispose()))
      }
    })
    .toEqual([])
}

async function clippedReadings(readings: { node: Node; full: boolean }[]) {
  // A fresh observer gives one frame for every reading, including ancestor clipping.
  const entries = await new Promise<IntersectionObserverEntry[]>((resolve) => {
    const observer = new IntersectionObserver((entries) => {
      observer.disconnect()
      resolve(entries)
    })
    for (const { node } of readings) {
      if (!(node instanceof Element)) throw new Error('Expected a reading element')
      observer.observe(node)
    }
  })
  if (entries.length !== readings.length) return ['Expected one distinct box per reading']
  const issues: string[] = []
  for (const { node, full } of readings) {
    const entry = entries.find(({ target }) => target === node)
    if (!entry || !node.isConnected) return ['Reading detached']
    const { boundingClientRect: box, intersectionRect: visible, intersectionRatio: ratio } = entry
    if (!box.width || !box.height) return [`${node.textContent || 'running field'} has no area`]
    if (ratio > 0 && (!full || ratio === 1)) continue
    const edges = [
      visible.left > box.left && 'left',
      visible.top > box.top && 'top',
      visible.right < box.right && 'right',
      visible.bottom < box.bottom && 'bottom',
    ].filter(Boolean)
    issues.push(`${node.textContent || 'running field'} clipped ${edges.join(', ')} (${ratio})`)
  }
  return issues
}

function gradleReport(task: string) {
  return `### Running now\n- \`${task}\` — 8s\n\n12 tasks finished · 30s since reporting started\n\n- \`:app:compileKotlin — from cache\``
}

async function stubCrowdedBuild(
  page: Page,
  summary: string,
  secondReport?: string,
  plainFirstResult?: 'failure' | 'success',
) {
  await page.setViewportSize({ width: 1700, height: 1440 })
  const now = Date.now()
  await page.clock.setFixedTime(now)
  const observedAt = new Date(now).toISOString()
  const commit = '60d68b8'.padEnd(40, '0')
  const name = 'Gradle'
  const checks = runningChecks(observedAt, commit, { [name]: summary })
  const missingNames = secondReport ? ['Browser tests'] : []
  if (secondReport) {
    const [first] = checks.checks
    if (!first) throw new Error('Expected a Gradle check')
    checks.checks.push({
      ...first,
      id: '2',
      provider: {
        id: '2',
        name: plainFirstResult ? 'Build service integration team' : 'Build service',
        slug: 'build',
      },
      summary: secondReport,
    })
  }
  const panel = {
    id: 'ze-great-tools-build',
    label: 'ze-great-tools-build (main)',
    type: 'pipeline-status',
    running_animation: 'falling-shapes',
    github_checks: {
      names: [name, ...missingNames],
      progress: plainFirstResult ? undefined : [name],
      defer_missing: false,
    },
    position: { x: 0, y: 0, w: 3, h: 4 },
  }
  await stubDashboard(page, {
    panels: [
      panel,
      {
        id: 'ze-great-dashboard-build',
        type: panel.type,
        running_animation: 'telemetry-bloom',
        position: { x: 3, y: 0, w: 3, h: 4 },
      },
      { id: 'deploy', type: panel.type, position: { x: 6, y: 0, w: 3, h: 4 } },
    ],
  })
  const running = {
    type: panel.type,
    status: 'running',
    rawStatus: 'in_progress',
    name: 'Build',
    branch: 'main',
    activity: { kind: 'step', parent: 'Build', name: 'Build' },
    runStartedAt: new Date(now - (8 * 60 + 37) * 1000).toISOString(),
    estimatedDurationMs: (8 * 60 + 14) * 1000,
  }
  const signals = {
    [panel.id]: {
      ...running,
      testResults: {
        state: 'ok',
        observedAt,
        signal: { type: 'test-count', status: 'pending' },
      },
      githubChecks: {
        ...checks,
        missingNames,
        checks: plainFirstResult
          ? checks.checks.map((check, i) => ({
              ...check,
              status: 'completed',
              conclusion:
                i === 0 ? plainFirstResult : plainFirstResult === 'failure' ? 'success' : 'failure',
              startedAt: new Date(now - 60000).toISOString(),
              completedAt: observedAt,
              detailsLink: `https://example.com/${check.id}`,
            }))
          : checks.checks,
      },
    },
    'ze-great-dashboard-build': {
      ...running,
      testResults: {
        state: 'ok',
        observedAt,
        signal: { type: 'test-count', status: 'reported', total: 1248, successful: true },
      },
    },
    deploy: { type: panel.type, status: 'failed', rawStatus: 'failure', name: 'Deploy' },
  }
  for (const [panelId, signal] of Object.entries(signals))
    await page.route(`**/api/panel/ze-great-team/${panelId}`, (route) =>
      route.fulfill({
        json: {
          panelId,
          state: 'ok',
          observedAt,
          signal,
          link: 'https://example.com/build',
        },
      }),
    )
  return { build: page.locator(`[data-panel-id="${panel.id}"]`) }
}

function runningChecks(observedAt: string, commit: string, reports: Record<string, string>) {
  return {
    state: 'ok',
    observedAt,
    commit,
    missingNames: [],
    moreRunsReported: false,
    ambiguousWorkflowRuns: false,
    checks: Object.entries(reports).map(([name, summary], index) => ({
      id: String(index + 1),
      name,
      commit,
      status: 'in_progress',
      conclusion: null,
      provider: { id: '1', name: 'Provider', slug: 'provider' },
      title: name,
      summary,
      startedAt: observedAt,
      completedAt: null,
      detailsLink: null,
    })),
  }
}
