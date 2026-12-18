import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type Page, test } from '@playwright/test'

test.use({
  ...(process.env.PW_UPGRADE_ENDPOINT
    ? { connectOptions: { wsEndpoint: process.env.PW_UPGRADE_ENDPOINT } }
    : {
        launchOptions: async ({ launchOptions }, use) =>
          use({
            ...launchOptions,
            args: [
              ...(launchOptions.args ?? []),
              `--ignore-certificate-errors-spki-list=${process.env.FIXTURE_SPKI}`,
            ],
          }),
      }),
  baseURL: process.env.PW_TEST_ORIGIN?.replace('public.dashboard.test', 'preview.dashboard.test'),
})
function file(name: string) {
  const directory = process.env.PW_TEST_DIRECTORY
  if (!directory) throw Error('Run through npm run test:browser')
  return join(directory, name)
}
function transfers() {
  return readFileSync(file('transfers'), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
}
async function openBoard(page: Page, id: string) {
  await page.goto(`/boards/${id}`)
  return page.frameLocator('iframe[title="Widget for feed"]')
}
test.describe('eager packages', () => {
  test.beforeEach(() => {
    writeFileSync(file('mode'), '')
    writeFileSync(file('transfers'), '')
  })
  async function warm(page: Page, id = 'first') {
    const first = await openBoard(page, id)
    await first.getByText('checkout stalled · checkout delayed').waitFor({ timeout: 5000 })
    await first.getByText(id === 'first' ? /First v1/ : /Second v1/).waitFor({ timeout: 3000 })
    return transfers()
  }
  for (const [previous, id, label, entry, runtime] of [
    ['first', 'second', 'Second v1', 200, 304],
    ['second', 'third', 'Second v2', 304, 200],
  ] as const)
    test(`upgrade to ${label}`, ({ page }) =>
      mint({
        setup: () => warm(page, previous),
        exercise: () => openBoard(page, id),
        verify: async (frame, first) => {
          await expect(frame.getByRole('status')).toContainText('checkout stalled')
          await expect(frame.getByText(label, { exact: false })).toBeVisible()
          const next = transfers().slice(first.length)
          expect(first.map((t) => t.status)).toEqual([200, 200, 200, 200])
          expect(next.filter((t) => t.status === 304).map((t) => t.bytes)).toEqual([0, 0])
          console.log({ first, next })
          expect(Object.fromEntries(next.map((t) => [t.name, t.status]))).toEqual({
            entry,
            policy: 200,
            summary: 304,
            runtime,
          })
          expect(next).toHaveLength(4)
        },
      }))
  test('cold second release sends no credentials or referrer to the publisher', ({ page }) =>
    mint({
      setup: async () => {
        await page.context().addCookies([
          {
            name: 'publisher-session',
            value: 'fixture',
            domain: 'host.docker.internal',
            path: '/',
            secure: true,
            sameSite: 'None',
          },
        ])
        return { page }
      },
      exercise: ({ page }) => openBoard(page, 'second'),
      verify: async (frame) => {
        await expect(frame.getByRole('status')).toContainText('checkout stalled')
        expect(transfers().flatMap((t) => t.privateHeaders)).toEqual([])
        console.log({ cold: transfers() })
        expect(transfers().map((t) => t.status)).toEqual([200, 200, 200, 200])
      },
    }))
  test('renders a gzip dependency of exactly 1 MiB decoded', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'limit'),
      verify: async (frame) => {
        await expect(frame.getByRole('status')).toContainText('checkout stalled')
      },
    }))
  test('refuses a gzip dependency one byte over 1 MiB decoded', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'oversize'),
      verify: async () => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Widget download failed' }),
        ).toBeVisible()
      },
    }))
  test('warm runtime redirect fails without contacting the unlisted target', ({ page }) =>
    mint({
      setup: async () => {
        const first = await warm(page)
        writeFileSync(file('mode'), 'redirect')
        return first
      },
      exercise: () => openBoard(page, 'second'),
      verify: async (_, first) => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Widget download failed' }),
        ).toBeVisible()
        const next = transfers().slice(first.length)
        expect(next).toContainEqual(expect.objectContaining({ name: 'runtime', status: 302 }))
        expect(next.map((t) => t.name)).not.toContain('unlisted-runtime')
      },
    }))
  test('a revalidated runtime must still match the new manifest', ({ page }) =>
    mint({
      setup: () => warm(page),
      exercise: () => openBoard(page, 'mismatch'),
      verify: async (_, first) => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Widget integrity check failed' }),
        ).toBeVisible()
        expect(transfers().slice(first.length)).toContainEqual(
          expect.objectContaining({ name: 'runtime', status: 304, bytes: 0 }),
        )
      },
    }))
  for (const [mode, reason] of [
    ['runtime', 'Widget download failed'],
    ['policy', 'Widget policy download failed'],
    ['tamper', 'Widget integrity check failed'],
  ] as const)
    test(`warm cache rejects ${mode}`, ({ page }) =>
      mint({
        setup: async () => {
          await warm(page)
          writeFileSync(file('mode'), mode)
          await page.addInitScript(() =>
            window.addEventListener('message', (e) => {
              if (e.data === 'tampered') document.title = 'tampered'
            }),
          )
        },
        exercise: () => openBoard(page, 'second'),
        verify: async () => {
          await expect(page.getByRole('alert').filter({ hasText: reason })).toBeVisible()
          expect(await page.title()).not.toBe('tampered')
        },
      }))
})

test.describe('deferred history', () => {
  test.beforeEach(() => {
    writeFileSync(file('mode'), '')
    writeFileSync(file('transfers'), '')
  })
  async function summary(page: Page, id = 'history') {
    const frame = await openBoard(page, id)
    await frame.getByText(/2026-12-18 · 2 incidents/).waitFor({ timeout: 5000 })
    return frame
  }
  test('the same chart listed eagerly transfers before readiness', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'preload'),
      verify: async (frame) => {
        await expect(frame.getByText('History · 2026-12-18 · 2 incidents')).toBeVisible()
        expect(
          transfers()
            .map((t) => t.name)
            .sort(),
        ).toEqual(['chart', 'entry', 'policy', 'runtime'])
        console.log({ eager: transfers() })
      },
    }))
  test('summary transfers no chart', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'history'),
      verify: async (frame) => {
        await expect(frame.getByText('History · 2026-12-18 · 2 incidents')).toBeVisible()
        expect(
          transfers()
            .map((t) => t.name)
            .sort(),
        ).toEqual(['entry', 'policy', 'runtime'])
        console.log({ ready: transfers() })
      },
    }))
  test('open, close and reopen share the snapshot and one chart download', ({ page }) =>
    mint({
      setup: async () => {
        const evaluations: string[] = []
        page.on('console', (message) => {
          if (message.text() === 'chart evaluated') evaluations.push(message.text())
        })
        return { frame: await summary(page, 'trace'), evaluations }
      },
      exercise: async ({ frame }) => {
        const open = frame.getByRole('button', { name: 'Open chart' })
        await open.click()
        await frame.getByRole('list', { name: 'Incidents by day' }).waitFor()
        await frame.getByRole('button', { name: 'Close chart' }).click()
        await open.click()
      },
      verify: async (_, { frame, evaluations }) => {
        const chart = frame.getByRole('list', { name: 'Incidents by day' })
        await expect(chart).toBeVisible()
        expect(evaluations).toHaveLength(1)
        await expect(chart.getByRole('listitem')).toHaveText([
          '2026-12-16 1',
          '2026-12-17 3',
          '2026-12-18 2',
        ])
        expect(
          transfers()
            .map((t) => t.name)
            .sort(),
        ).toEqual(['chart', 'entry', 'policy', 'runtime'])
        expect(transfers().flatMap((t) => t.privateHeaders)).toEqual([])
      },
    }))
  async function warmChart(page: Page) {
    const first = await summary(page)
    await first.getByRole('button', { name: 'Open chart' }).click()
    await first.getByRole('list', { name: 'Incidents by day' }).waitFor()
    return transfers().length
  }
  test('a label upgrade revalidates the shared chart on expansion', ({ page }) =>
    mint({
      setup: async () => {
        const start = await warmChart(page)
        const frame = await summary(page, 'latest')
        return { start, frame }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'Open chart' }).click(),
      verify: async (_, { start, frame }) => {
        await expect(frame.getByRole('list', { name: 'Incidents by day' })).toBeVisible()
        console.log({ expanded: transfers().slice(0, start) })
        expect(
          transfers()
            .slice(start)
            .map((t) => [t.name, t.status])
            .sort(),
        ).toEqual([
          ['chart', 304],
          ['entry', 200],
          ['policy', 200],
          ['runtime', 304],
        ])
      },
    }))
  for (const [id, mode, expected] of [
    ['history', 'corrupt-chart', [['chart', 200]]],
    ['history', 'redirect-chart', [['chart', 302]]],
    ['history', 'chart', [['chart', 404]]],
    ['unknown', 'undeclared', []],
    ['repinned', 'changed pin', [['chart', 304]]],
  ] as const)
    test(`${mode} leaves the summary and reports unavailable`, ({ page }) =>
      mint({
        setup: async () => {
          await page.addInitScript(() =>
            window.addEventListener('message', (e) => {
              if (e.data === 'tampered') document.title = 'tampered'
            }),
          )
          await warmChart(page)
          const frame = await summary(page, id)
          writeFileSync(file('mode'), mode)
          return { frame, start: transfers().length }
        },
        exercise: ({ frame }) => frame.getByRole('button', { name: 'Open chart' }).click(),
        verify: async (_, { frame, start }) => {
          await expect(frame.getByText('⚠ Chart unavailable')).toBeVisible()
          await expect(frame.getByText(/2026-12-18 · 2 incidents/)).toBeVisible()
          expect(await page.title()).not.toBe('tampered')
          expect(
            transfers()
              .slice(start)
              .map((t) => [t.name, t.status]),
          ).toEqual(expected)
        },
      }))
})
