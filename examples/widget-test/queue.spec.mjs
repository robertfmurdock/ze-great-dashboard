import { mint } from '@continuous-excellence/testmints-js/playwright'
import { showWidget } from '@continuous-excellence/ze-great-dashboard-tools'
import { test as base, expect } from '@playwright/test'

const test = base.extend({ showWidget })

async function expectReading(panel, text) {
  const reading = panel.getByRole('status')
  await expect(reading).toHaveText(text)
  await expect(reading).toBeInViewport({ ratio: 1 })
}

test.describe('Queue on the dashboard', () => {
  for (const [name, size, count] of [
    ['compact', [3, 4], 0],
    ['wide', [9, 6], 12345],
  ]) {
    test(name, ({ showWidget }) =>
      mint({
        setup: () => ({ widget: './queue.mjs', size, respond: () => ({ count }) }),
        exercise: (options) => showWidget(options),
        verify: (panel) => expectReading(panel, `${count} open`),
      }),
    )
  }

  test('two rows on a laptop without scrolling', ({ page, showWidget }) =>
    mint({
      setup: async () => {
        await page.setViewportSize({ width: 1366, height: 768 })
        return { widget: './queue.mjs', size: [5, 2], respond: () => ({ count: 42 }) }
      },
      exercise: (options) => showWidget(options),
      verify: (panel) => expectReading(panel, '42 open'),
    }))

  test('service unavailable', ({ showWidget }) =>
    mint({
      setup: () => ({
        widget: './queue.mjs',
        respond: () => Response.error(),
      }),
      exercise: (options) => showWidget(options),
      verify: (panel) => expectReading(panel, '⚠ Unavailable'),
    }))
})
