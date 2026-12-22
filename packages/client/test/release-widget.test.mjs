import { mint } from '@continuous-excellence/testmints-js/vitest'
import { within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { render } from '../../../examples/widgets/release.mjs'

function reading(value) {
  return { state: 'ok', signal: { type: 'http-value', value } }
}

test(
  'an unchanged release clears the previous comparison',
  mint({
    setup: () => {
      const container = document.createElement('main')
      const first = '5.8.1'
      const next = '5.9.2'
      let deliver
      render({
        container,
        config: { product: 'TypeScript' },
        data: reading(first),
        onData: (show) => {
          deliver = show
        },
      })
      deliver(reading(next))
      const view = within(container)
      const before = view.getByText(/Previous reading/).textContent
      return { view, first, next, before, deliver }
    },
    exercise: ({ deliver, next }) => deliver(reading(next)),
    verify: (_, { view, first, next, before }) => {
      expect(before).toBe(`Previous reading · ${first}`)
      expect(view.getByText('Same as last reading')).toBeTruthy()
      expect(view.getByRole('status').textContent).toBe(next)
      expect(view.queryByText(/Previous reading/)).toBeNull()
    },
  }),
)
