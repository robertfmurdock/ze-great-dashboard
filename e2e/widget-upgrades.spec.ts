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
