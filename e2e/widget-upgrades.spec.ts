import { writeFileSync } from 'node:fs'
import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, type FrameLocator, type Page } from '@playwright/test'
import { observeEvaluation, observeScriptRefusals } from './widget-probe'
import {
  file,
  openBoard,
  transfers as readTransfers,
  test,
  watchForTampering,
} from './widget-upgrade-support'

const transfers = () => readTransfers('modules-transfers')
function observeReads(page: Page) {
  const reads: string[] = []
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (pathname.startsWith('/api/widget/')) reads.push(pathname)
  })
  return reads
}

test.beforeEach(() => {
  writeFileSync(file('modules-mode'), '')
  writeFileSync(file('modules-transfers'), '')
})

test.describe('pinned packages', () => {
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
  test('publisher can serve a pinned module above the old 1 MiB limit', ({ page }) =>
    mint({
      setup: () => ({ page }),
      exercise: ({ page }) => openBoard(page, 'oversize'),
      verify: async (frame) => {
        await expect(frame.getByRole('status')).toContainText('checkout stalled')
      },
    }))
  test('a same-publisher redirect can be followed but cannot replace the runtime', ({ page }) =>
    mint({
      setup: async () => {
        const first = await warm(page)
        writeFileSync(file('modules-mode'), 'redirect')
        return { first, evaluations: watchForTampering(page) }
      },
      exercise: () => openBoard(page, 'second'),
      verify: async (_, { first, evaluations }) => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Widget module unavailable' }),
        ).toBeVisible()
        const next = transfers().slice(first.length)
        expect(next).toContainEqual(expect.objectContaining({ name: 'runtime', status: 302 }))
        expect(next).toContainEqual(expect.objectContaining({ name: 'alternate', status: 200 }))
        expect(evaluations).toEqual([])
      },
    }))
  test('a revalidated runtime must still match the new manifest', ({ page }) =>
    mint({
      setup: async () => {
        const first = await warm(page)
        return { first, exchanges: observeReads(page) }
      },
      exercise: () => openBoard(page, 'mismatch'),
      verify: async (_, { first, exchanges }) => {
        await expect(
          page.getByRole('alert').filter({ hasText: 'Widget module unavailable' }),
        ).toBeVisible()
        expect(exchanges).toEqual([])
        expect(transfers().slice(first.length)).toContainEqual(
          expect.objectContaining({ name: 'runtime', status: 304, bytes: 0 }),
        )
      },
    }))
  for (const [mode, reason, transfer] of [
    ['runtime', 'Widget module unavailable', { name: 'runtime', status: 404 }],
    ['policy', 'Widget policy download failed', { name: 'policy', status: 404 }],
    ['tamper', 'Widget module unavailable', { name: 'runtime', status: 200, substituted: true }],
  ] as const)
    test(`warm cache rejects ${mode}`, ({ page }) =>
      mint({
        setup: async () => {
          const first = await warm(page)
          writeFileSync(file('modules-mode'), mode)
          return { first, evaluations: watchForTampering(page) }
        },
        exercise: () => openBoard(page, 'second'),
        verify: async (_, { first, evaluations }) => {
          await expect(page.getByRole('alert').filter({ hasText: reason })).toBeVisible()
          expect(transfers().slice(first.length)).toContainEqual(expect.objectContaining(transfer))
          expect(evaluations).toEqual([])
        },
      }))
})

test.describe('deferred history', () => {
  async function summary(page: Page, id = 'history') {
    const frame = await openBoard(page, id)
    await frame.getByText(/2026-12-18 · 2 incidents/).waitFor({ timeout: 5000 })
    return frame
  }
  test('a static chart import transfers before readiness', ({ page }) =>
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
  test('open, close and reopen share the snapshot and one chart download', ({ page }) =>
    mint({
      setup: async () => {
        writeFileSync(file('modules-mode'), 'trace')
        const evaluations = observeEvaluation(page, 'chart evaluated')
        const reads = observeReads(page)
        return { frame: await summary(page, 'trace'), evaluations, reads }
      },
      exercise: async ({ frame }) => {
        const open = frame.getByRole('button', { name: 'Open chart' })
        await open.click()
        await frame.getByRole('list', { name: 'Incidents by day' }).waitFor()
        await frame.getByRole('button', { name: 'Close chart' }).click()
        await open.click()
      },
      verify: async (_, { frame, evaluations, reads }) => {
        const chart = frame.getByRole('list', { name: 'Incidents by day' })
        await expect(chart).toBeVisible()
        expect(reads).toEqual(['/api/widget/trace/feed'])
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
  async function warmChart(frame: FrameLocator) {
    await frame.getByRole('button', { name: 'Open chart' }).click()
    await frame.getByRole('list', { name: 'Incidents by day' }).waitFor()
  }
  test('a label upgrade revalidates the shared chart only on expansion', ({ page }) =>
    mint({
      setup: async () => {
        const reads = observeReads(page)
        const first = await openBoard(page, 'history')
        await first.getByText('History · 2026-12-18 · 2 incidents').waitFor()
        const cold = transfers()
        await warmChart(first)
        const start = transfers().length
        const frame = await openBoard(page, 'latest')
        await frame.getByText('Latest · 2026-12-18 · 2 incidents').waitFor()
        const ready = transfers()
        return { cold, frame, reads, ready, start }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'Open chart' }).click(),
      verify: async (_, { cold, frame, reads, ready, start }) => {
        await expect(frame.getByRole('list', { name: 'Incidents by day' })).toBeVisible()
        expect(reads).toEqual(['/api/widget/history/feed', '/api/widget/latest/feed'])
        expect(cold.map((t) => t.name).sort()).toEqual(['entry', 'policy', 'runtime'])
        expect(
          ready
            .slice(start)
            .map((t) => [t.name, t.status])
            .sort(),
        ).toEqual([
          ['entry', 200],
          ['policy', 200],
          ['runtime', 304],
        ])
        expect(
          transfers()
            .slice(ready.length)
            .map((t) => [t.name, t.status]),
        ).toEqual([['chart', 304]])
      },
    }))
  async function warmSummary(page: Page, id: string) {
    await warmChart(await summary(page))
    return summary(page, id)
  }
  for (const [problem, load, id, mode, expected] of [
    ['a foreign redirect', summary, 'history', 'foreign', [{ name: 'chart', status: 302 }]],
    [
      'a substituted chart',
      summary,
      'history',
      'corrupt-chart',
      [{ name: 'chart', status: 200, substituted: true }],
    ],
    [
      'a same-origin redirect',
      summary,
      'history',
      'redirect-chart',
      [
        { name: 'chart', status: 302 },
        { name: 'alternate', status: 200 },
      ],
    ],
    [
      'withdrawal after prior use',
      warmSummary,
      'history',
      'chart',
      [{ name: 'chart', status: 404 }],
    ],
    [
      'a changed pin after prior use',
      warmSummary,
      'repinned',
      '',
      [{ name: 'chart', status: 304, bytes: 0 }],
    ],
  ] as const)
    test(`${problem} leaves the summary and reports the chart unavailable`, ({ page }) =>
      mint({
        setup: async () => {
          const evaluations = watchForTampering(page)
          const frame = await load(page, id)
          writeFileSync(file('modules-mode'), mode)
          return { frame, evaluations, start: transfers().length }
        },
        exercise: ({ frame }) => frame.getByRole('button', { name: 'Open chart' }).click(),
        verify: async (_, { frame, start, evaluations }) => {
          await expectUnavailable(frame)
          expect(evaluations).toEqual([])
          expect(transfers().slice(start)).toEqual(
            expected.map((transfer) => expect.objectContaining(transfer)),
          )
        },
      }))
  test('an undeclared chart stays blocked after prior use and keeps the summary', ({ page }) =>
    mint({
      setup: async () => {
        const blocked = await observeScriptRefusals(page)
        const frame = await warmSummary(page, 'unknown')
        return { frame, blocked, start: transfers().length }
      },
      exercise: ({ frame }) => frame.getByRole('button', { name: 'Open chart' }).click(),
      verify: async (_, { frame, blocked, start }) => {
        await expectUnavailable(frame)
        await expect.poll(() => blocked).toEqual([expect.stringMatching(/\/chart\.js$/)])
        expect(transfers().slice(start)).toEqual([])
      },
    }))
  async function expectUnavailable(frame: FrameLocator) {
    await expect(frame.getByText('⚠ Chart unavailable')).toBeVisible()
    await expect(frame.getByText(/2026-12-18 · 2 incidents/)).toBeVisible()
  }
})
