import { mint } from '@continuous-excellence/testmints-js/vitest'
import { render } from '@testing-library/react'
import { act, type ComponentProps } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { MotionPaused } from '../../src/motion-preference.ts'
import { SnowmanField } from '../../src/SnowmanField.tsx'
import * as snow from '../../src/snowman.ts'

function snowmanFixture(props: ComponentProps<typeof SnowmanField>) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  )
  return props
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('SnowmanField', () => {
  test(
    'presents the assembling phase under reduced motion',
    mint({
      setup: () => ({
        props: snowmanFixture({
          progress: 0.7,
          estimatedDurationMs: 10_000,
          overdue: false,
          seed: 7,
        }),
      }),
      exercise: ({ props }) => render(<SnowmanField {...props} />).container,
      verify: (rendered) => {
        const field = rendered.querySelector('[data-running-part="snowman-field"]')
        expect(field?.getAttribute('data-snowman-phase')).toBe('assembling')
      },
    }),
  )

  test(
    'renders a dense completed scene under reduced motion',
    mint({
      setup: () => ({
        props: snowmanFixture({
          progress: 1,
          estimatedDurationMs: 10_000,
          overdue: true,
          seed: 7,
        }),
      }),
      exercise: ({ props }) => render(<SnowmanField {...props} />).container,
      verify: (rendered) => {
        const field = rendered.querySelector('[data-running-part="snowman-field"]')
        expect(field?.getAttribute('data-reduced-motion')).toBe('true')
        expect(Number(field?.getAttribute('data-snow-cell-count'))).toBeGreaterThan(100)
        expect(field?.getAttribute('data-snowman-toppled')).toBeNull()
      },
    }),
  )
})

function movingField(estimatedDurationMs?: number) {
  vi.useFakeTimers({ now: 10000 })
  const advance = vi.spyOn(snow, 'advanceSnowmanSimulation')
  let resize: () => void
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(update: () => void) {
        resize = update
      }
      observe() {}
      disconnect() {}
    },
  )
  const view = (progress: number, paused = false) => (
    <MotionPaused value={paused}>
      <SnowmanField progress={progress} estimatedDurationMs={estimatedDurationMs} overdue={false} />
    </MotionPaused>
  )
  const field = render(view(0.1))
  return {
    field,
    view,
    resize: () => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        width: 480,
        height: 240,
      } as DOMRect)
      act(() => resize())
    },
    frame() {
      advance.mockClear()
      act(() => vi.advanceTimersToNextFrame())
      return advance.mock.calls[0]?.[1].elapsed
    },
  }
}

test(
  'snowfall without an estimate keeps mount time across resize and Pause',
  mint({
    setup: () => movingField(),
    exercise: ({ field, view, resize, frame }) => {
      vi.setSystemTime(11024)
      resize()
      const resized = frame()
      field.rerender(view(0.1, true))
      const paused = frame()
      vi.setSystemTime(12000)
      field.rerender(view(0.1))
      const resumed = frame()
      field.unmount()
      return { resized, paused, resumed, afterUnmount: frame() }
    },
    verify: (result) =>
      expect(result).toEqual({
        resized: 1040,
        paused: undefined,
        resumed: 2016,
        afterUnmount: undefined,
      }),
  }),
)

test(
  'estimated snowfall advances from the latest progress reading between frames',
  mint({
    setup: () => movingField(10000),
    exercise: ({ field, view, frame }) => {
      const initial = frame()
      vi.setSystemTime(10512)
      field.rerender(view(0.4))
      return { initial, updated: frame() }
    },
    verify: (result) => expect(result).toEqual({ initial: 1016, updated: 4016 }),
  }),
)
