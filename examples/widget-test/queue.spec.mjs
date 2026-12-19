import { mint } from '@continuous-excellence/testmints-js/playwright'
import { showWidget } from '@continuous-excellence/ze-great-dashboard-client/testing/dashboard.mjs'
import { test as base, expect } from '@playwright/test'

const test = base.extend({ showWidget })

test.describe('Queue on the dashboard', () => {
  for (const [name, size, count] of [
    ['compact', [3, 4], 0],
    ['wide', [9, 6], 12345],
  ]) {
    test(name, ({ showWidget }) =>
      mint({
        setup: () => ({ widget: './queue.mjs', size, respond: () => ({ count }) }),
        exercise: (options) => showWidget(options),
        verify: async (panel) => {
          await expect(panel.getByRole('status')).toHaveText(`${count} open`)
          await expect(panel.getByRole('status')).toBeInViewport({ ratio: 1 })
        },
      }),
    )
  }

  test('service unavailable', ({ showWidget }) =>
    mint({
      setup: () => ({
        widget: './queue.mjs',
        respond: () => {
          throw Error('offline')
        },
      }),
      exercise: (options) => showWidget(options),
      verify: async (panel) => {
        await expect(panel.getByRole('status')).toHaveText('⚠ Unavailable')
        await expect(panel.getByRole('status')).toBeInViewport({ ratio: 1 })
      },
    }))
})
