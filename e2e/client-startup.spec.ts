import { mint } from '@continuous-excellence/testmints-js/playwright'
import { expect, test } from '@playwright/test'
import { publicFailureEvidence } from './client-support'

test.use(publicFailureEvidence)

test('the production client loads and renders with CDN modules', ({ page }) =>
  mint({
    setup: async () => {
      const scenario = { board: 'public' }
      const browserErrors: string[] = []
      const loadedScripts: string[] = []
      page.on('response', (response) => {
        if (response.ok() && response.request().resourceType() === 'script')
          loadedScripts.push(response.url())
      })
      page.on('pageerror', (error) => browserErrors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') browserErrors.push(message.text())
      })
      page.on('requestfailed', (request) => {
        browserErrors.push(`${request.method()} ${request.url()}: ${request.failure()?.errorText}`)
      })

      return { scenario, browserErrors, loadedScripts }
    },
    exercise: () => page.goto('/'),
    verify: async (_, { scenario, browserErrors, loadedScripts }) => {
      await expect(page.getByRole('heading', { name: scenario.board })).toHaveText(scenario.board)
      await expect(page.locator('[data-board-footer]')).toContainText('Signals are read live')
      expect(browserErrors).toEqual([])
      const { imports } = JSON.parse(await page.locator('script[type="importmap"]').innerText())
      expect(loadedScripts).toContain(`${imports['react/']}compiler-runtime`)
    },
  }))
