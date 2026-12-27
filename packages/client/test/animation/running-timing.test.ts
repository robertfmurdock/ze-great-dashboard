import { mint } from '@continuous-excellence/testmints-js/vitest'
import { renderHook } from '@testing-library/react'
import { act, useLayoutEffect } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { reconcileProgress } from '../../src/RunningTreatment.tsx'
import { useRunningTiming } from '../../src/running-timing.ts'

afterEach(() => vi.useRealTimers())
describe('active-run clock', () => {
  for (const [situation, animationTime, expected] of [
    ['leaves a frame slightly behind wall time alone', 125_950, 125_950],
    ['catches up after a forward clock change', 66_000, 126_000],
    ['rewinds after a backward clock change', 186_000, 126_000],
  ] as const)
    test(
      situation,
      mint({
        setup: () => ({ progress: { currentTime: animationTime } }),
        exercise: ({ progress }) => reconcileProgress(progress, 126_000),
        verify: (_, { progress }) => expect(progress.currentTime).toBe(expected),
      }),
    )

  test(
    'field text reports an exceeded estimate between elapsed seconds',
    mint({
      setup: () => {
        vi.useFakeTimers()
        vi.setSystemTime(1000)
        const start = new Date(0).toISOString()
        return renderHook(() => useRunningTiming(start, 1550, 'readout'))
      },
      exercise: ({ result }) => {
        act(() => vi.advanceTimersByTime(550))
        const before = result.current
        act(() => vi.advanceTimersByTime(1))
        return { before, after: result.current }
      },
      verify: ({ before, after }) => {
        expect(before).toMatchObject({ elapsedMs: 1000, overdue: false })
        expect(after).toMatchObject({ elapsedMs: 1551, overdue: true })
      },
    }),
  )
  for (const [state, estimate] of [
    ['unknown', undefined],
    ['overdue', 1000],
  ] as const)
    test(
      `updates ${state} progress only when the elapsed second changes`,
      mint({
        setup: () => {
          vi.useFakeTimers()
          const start = new Date(0).toISOString()
          vi.setSystemTime(2250)
          const { result } = renderHook(() => useRunningTiming(start, estimate))
          return { result }
        },
        exercise: ({ result }) => {
          act(() => vi.advanceTimersByTime(749))
          const before = result.current.elapsedMs
          act(() => vi.advanceTimersByTime(1))
          return { before, after: result.current.elapsedMs }
        },
        verify: (samples) => expect(samples).toEqual({ before: 2250, after: 3000 }),
      }),
    )

  test(
    'extending an overdue estimate resumes motion until the new estimate is exceeded',
    mint({
      setup: () => {
        vi.useFakeTimers()
        vi.setSystemTime(1500)
        const start = new Date(0).toISOString()
        return renderHook((estimate) => useRunningTiming(start, estimate), { initialProps: 1000 })
      },
      exercise: ({ result, rerender }) => {
        rerender(2000)
        act(() => vi.advanceTimersByTime(20))
        const moving = result.current
        act(() => vi.advanceTimersByTime(480))
        const atEstimate = result.current
        act(() => vi.advanceTimersByTime(20))
        return { moving, atEstimate, later: result.current }
      },
      verify: ({ moving, atEstimate, later }) => {
        expect(moving.progress).toBe(1520 / 2000)
        expect(atEstimate).toMatchObject({ progress: 1, overdue: false })
        expect(later).toMatchObject({ progress: 1, overdue: true })
      },
    }),
  )

  test(
    'the first visible progress after an idle period uses the current time',
    mint({
      setup: () => {
        vi.useFakeTimers()
        const startedAt = '2026-08-18T12:00:00.000Z'
        vi.setSystemTime(new Date(startedAt))
        const visibleProgress: number[] = []
        const { rerender } = renderHook((start: string | undefined) => {
          const { progress, hasEstimate } = useRunningTiming(start, 60_000)
          useLayoutEffect(() => {
            if (hasEstimate) visibleProgress.push(progress)
          }, [hasEstimate, progress])
        })
        vi.advanceTimersByTime(30_000)
        return { startedAt, rerender, visibleProgress }
      },
      exercise: ({ rerender, startedAt }) => rerender(startedAt),
      verify: (_, { visibleProgress }) => expect(visibleProgress[0]).toBe(0.5),
    }),
  )
  test(
    'an idle field wakes at current progress when an estimate arrives',
    mint({
      setup: () => {
        vi.useFakeTimers()
        vi.setSystemTime(0)
        const start = new Date(0).toISOString()
        const hook = renderHook((estimate?: number) => useRunningTiming(start, estimate, 'field'))
        vi.advanceTimersByTime(30_000)
        return hook
      },
      exercise: ({ result, rerender }) => {
        const idle = result.current.elapsedMs
        rerender(60_000)
        const first = result.current.progress
        act(() => vi.advanceTimersByTime(20))
        return { idle, first, moving: result.current.progress }
      },
      verify: (progress) =>
        expect(progress).toEqual({ idle: 0, first: 0.5, moving: 30_020 / 60_000 }),
    }),
  )

  test(
    'a visible readout catches up after a clock jump and realigns the next second',
    mint({
      setup: () => {
        vi.useFakeTimers()
        vi.setSystemTime(1000)
        const hook = renderHook(() =>
          useRunningTiming(new Date(0).toISOString(), 60_000, 'readout'),
        )
        vi.setSystemTime(13_750)
        return hook
      },
      exercise: ({ result }) => {
        act(() => {
          document.dispatchEvent(new Event('visibilitychange'))
        })
        const visible = result.current.elapsedMs
        act(() => vi.advanceTimersByTime(250))
        return { visible, next: result.current.elapsedMs }
      },
      verify: (timing) => expect(timing).toEqual({ visible: 13_750, next: 14_000 }),
    }),
  )

  test(
    'advances local elapsed progress without an upstream poll',
    mint({
      setup: () => {
        vi.useFakeTimers()
        const startedAt = '2026-08-18T12:00:00.000Z'
        const elapsedMs = 120000
        const estimatedDurationMs = 300000
        vi.setSystemTime(new Date(Date.parse(startedAt) + elapsedMs))
        const hook = renderHook(() => useRunningTiming(startedAt, estimatedDurationMs))
        return {
          hook,
          initial: hook.result.current,
          elapsedMs,
          estimatedDurationMs,
          advanceMs: 1000,
        }
      },
      exercise: ({ hook, advanceMs }) => {
        act(() => vi.advanceTimersByTime(advanceMs))
        return hook.result.current
      },
      verify: (timing, { initial, elapsedMs, estimatedDurationMs, advanceMs }) => {
        expect(initial).toMatchObject({
          elapsedMs,
          hasEstimate: true,
          overdue: false,
          progress: elapsedMs / estimatedDurationMs,
        })
        expect(timing).toMatchObject({
          elapsedMs: elapsedMs + advanceMs,
          estimatedDurationMs,
          hasEstimate: true,
          overdue: false,
          progress: (elapsedMs + advanceMs) / estimatedDurationMs,
        })
      },
    }),
  )
  test(
    'caps progress while keeping an overdue run active',
    mint({
      setup: () => {
        vi.useFakeTimers()
        const startedAt = '2026-08-18T12:00:00.000Z'
        const elapsedMs = 300000
        vi.setSystemTime(new Date(Date.parse(startedAt) + elapsedMs))
        return { startedAt, elapsedMs, estimatedDurationMs: 60000 }
      },
      exercise: ({ startedAt, estimatedDurationMs }) =>
        renderHook(() => useRunningTiming(startedAt, estimatedDurationMs)),
      verify: (hook, { elapsedMs }) =>
        expect(hook.result.current).toMatchObject({
          elapsedMs,
          hasEstimate: true,
          overdue: true,
          progress: 1,
        }),
    }),
  )
})
