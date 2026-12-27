import { mint } from '@continuous-excellence/testmints-js/vitest'
import { renderHook } from '@testing-library/react'
import { act } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { MotionPaused, useReducedMotion } from '../../src/motion-preference.ts'

afterEach(() => vi.unstubAllGlobals())

function systemPreference(reduced: boolean) {
  const listeners = new Set<() => void>()
  const media = {
    matches: reduced,
    addEventListener: (_: string, notify: () => void) => listeners.add(notify),
    removeEventListener: (_: string, notify: () => void) => listeners.delete(notify),
  }
  vi.stubGlobal('matchMedia', () => media)
  return {
    listeners,
    change(matches: boolean) {
      act(() => {
        media.matches = matches
        for (const notify of listeners) notify()
      })
    },
  }
}

describe('reduced motion', () => {
  test(
    'two mounted fields follow the system preference together',
    mint({
      setup: () => {
        const system = systemPreference(true)
        const first = renderHook(useReducedMotion)
        const second = renderHook(useReducedMotion)
        const readings = () => [first.result.current, second.result.current]
        return { system, readings, initial: readings() }
      },
      exercise: ({ system }) => system.change(false),
      verify: (_, { initial, readings }) => {
        expect(initial).toEqual([true, true])
        expect(readings()).toEqual([false, false])
      },
    }),
  )

  for (const [reduced, outcome] of [
    [true, 'keeps fields still if the system requested less motion during Pause'],
    [false, 'allows movement if the system lifted its restriction during Pause'],
  ] as const)
    test(
      `resuming ${outcome}`,
      mint({
        setup: () => {
          const system = systemPreference(!reduced)
          let paused = true
          const field = renderHook(useReducedMotion, {
            wrapper: ({ children }) => <MotionPaused value={paused}>{children}</MotionPaused>,
          })
          system.change(reduced)
          return {
            field,
            pausedReading: field.result.current,
            resume() {
              paused = false
              field.rerender()
            },
          }
        },
        exercise: ({ resume }) => resume(),
        verify: (_, { pausedReading, field }) => {
          expect(pausedReading).toBe(true)
          expect(field.result.current).toBe(reduced)
        },
      }),
    )

  test(
    'unmount releases the preference listener even after a remount',
    mint({
      setup: () => {
        const { listeners } = systemPreference(false)
        renderHook(useReducedMotion).unmount()
        const field = renderHook(useReducedMotion)
        return { listeners, field, mounted: listeners.size }
      },
      exercise: ({ field }) => field.unmount(),
      verify: (_, { listeners, mounted }) => {
        expect(mounted).toBe(1)
        expect(listeners.size).toBe(0)
      },
    }),
  )

  test(
    'allows motion by default without matchMedia',
    mint({
      setup: () => {
        vi.stubGlobal('matchMedia', undefined)
      },
      exercise: () => renderHook(useReducedMotion),
      verify: ({ result }) => expect(result.current).toBe(false),
    }),
  )
})
