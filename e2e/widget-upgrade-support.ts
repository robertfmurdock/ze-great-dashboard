import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test as base, type Page } from '@playwright/test'

export const test = base.extend({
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
export function file(name: string) {
  const directory = process.env.PW_TEST_DIRECTORY
  if (!directory) throw Error('Run through npm run test:browser')
  return join(directory, name)
}
export function transfers(log: string) {
  return readFileSync(file(log), 'utf8')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
}
export function watchForTampering(page: Page) {
  return page.addInitScript(() =>
    window.addEventListener('message', (e) => {
      if (e.data === 'tampered') document.title = 'tampered'
    }),
  )
}
export async function openBoard(page: Page, id: string) {
  await page.goto(`/boards/${id}`)
  return page.frameLocator('iframe[title="Widget for feed"]')
}
