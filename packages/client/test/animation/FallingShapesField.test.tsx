import { mint } from '@continuous-excellence/testmints-js/vitest'
import { act, render } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { FallingShapesField } from '../../src/FallingShapesField.tsx'
import { FALLING_PIECE_INTERVAL_MS } from '../../src/falling-simulation.ts'
import { MotionPaused } from '../../src/motion-preference.ts'

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

function phases(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[data-piece]'), (piece) =>
    piece.getAttribute('data-piece-phase'),
  )
}

function fieldFixture(reducedMotion = false) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 1200,
    height: 180,
  } as DOMRect)
  if (reducedMotion)
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    )
  return { progress: 0.4, overdue: false, seed: 7 }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('FallingShapesField', () => {
  test(
    'admits another piece on the next tick without losing the first when progress increases',
    mint({
      setup: () => {
        vi.useFakeTimers()
        const fieldProps = fieldFixture()
        const field = render(<FallingShapesField {...fieldProps} progress={0.01} />)
        advance(2 * FALLING_PIECE_INTERVAL_MS + 25)
        return { field, fieldProps, before: phases(field.container) }
      },
      exercise: ({ field, fieldProps }) => {
        field.rerender(<FallingShapesField {...fieldProps} />)
        advance(25)
        return phases(field.container)
      },
      verify: (after, { before }) => {
        expect(before).toEqual(['settled'])
        expect(after).toEqual(['settled', 'entry'])
      },
    }),
  )

  test(
    'stops ticking on Pause, starts fresh on resume and releases the timer on unmount',
    mint({
      setup: () => {
        vi.useFakeTimers()
        const props = fieldFixture()
        const view = (paused: boolean) => (
          <MotionPaused.Provider value={paused}>
            <FallingShapesField {...props} />
          </MotionPaused.Provider>
        )
        const field = render(view(false))
        advance(FALLING_PIECE_INTERVAL_MS)
        return { field, view, moving: phases(field.container) }
      },
      exercise: ({ field, view }) => {
        field.rerender(view(true))
        advance(FALLING_PIECE_INTERVAL_MS)
        const paused = phases(field.container)
        const pausedTimers = vi.getTimerCount()
        field.rerender(view(false))
        advance(FALLING_PIECE_INTERVAL_MS)
        const resumed = phases(field.container)
        field.unmount()
        advance(FALLING_PIECE_INTERVAL_MS)
        return { paused, pausedTimers, resumed }
      },
      verify: ({ paused, pausedTimers, resumed }, { moving }) => {
        expect(moving).toEqual(['entry'])
        expect(paused).toEqual(['settled', 'settled'])
        expect(pausedTimers).toBe(0)
        expect(resumed).toEqual(moving)
        expect(vi.getTimerCount()).toBe(0)
      },
    }),
  )

  test(
    'chooses horizontal geometry for a wide panel',
    mint({
      setup: () => ({ fieldProps: fieldFixture() }),
      exercise: ({ fieldProps }) => render(<FallingShapesField {...fieldProps} />).container,
      verify: (rendered) => {
        expect(
          rendered
            .querySelector('[data-running-part="falling-shapes-field"]')
            ?.getAttribute('data-direction'),
        ).toBe('horizontal')
      },
    }),
  )

  test(
    'renders settled pieces when reduced motion is requested',
    mint({
      setup: () => ({ fieldProps: fieldFixture(true) }),
      exercise: ({ fieldProps }) => render(<FallingShapesField {...fieldProps} />).container,
      verify: (rendered) => {
        const pieces = phases(rendered)
        expect(pieces.length).toBeGreaterThan(0)
        expect(pieces.every((phase) => phase === 'settled')).toBe(true)
      },
    }),
  )
})
