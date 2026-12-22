import { useEffect, useReducer } from 'react'

const VISUAL_TICK_MS = 20

export type RunningTiming = {
  elapsedMs: number | undefined
  estimatedDurationMs: number | undefined
  hasEstimate: boolean
  overdue: boolean
  progress: number
}

export function useRunningTiming(
  runStartedAt?: string,
  estimatedDurationMs?: number,
  part: 'field' | 'readout' | 'inline' = 'inline',
): RunningTiming {
  const now = Date.now()
  const startedAt = runStartedAt ? Date.parse(runStartedAt) : Number.NaN
  const elapsedMs = Number.isFinite(startedAt) ? Math.max(0, now - startedAt) : undefined
  const hasEstimate = elapsedMs !== undefined && estimatedDurationMs !== undefined
  const overdue = hasEstimate && elapsedMs > estimatedDurationMs
  const progress = hasEstimate ? Math.min(elapsedMs / estimatedDurationMs, 1) : 0
  const advancing = hasEstimate && !overdue
  const cadence = advancing && part !== 'readout' ? 'visual' : part === 'field' ? 'idle' : 'seconds'
  const overdueAt =
    advancing && part === 'readout' ? startedAt + Math.floor(estimatedDurationMs) + 1 : undefined
  useClock(startedAt, cadence, overdueAt)
  return { elapsedMs, estimatedDurationMs, hasEstimate, overdue, progress }
}

function useClock(startedAt: number, cadence: 'visual' | 'idle' | 'seconds', overdueAt?: number) {
  const [, refresh] = useReducer((tick: number) => tick + 1, 0)
  useEffect(() => {
    if (!Number.isFinite(startedAt) || cadence === 'idle') return
    if (cadence === 'visual') {
      // A coarse interval plus a CSS transition produces visible sawtooth motion.
      const interval = window.setInterval(refresh, VISUAL_TICK_MS)
      return () => window.clearInterval(interval)
    }
    let timer: number
    function scheduleReadout() {
      const now = Date.now()
      const nextSecond = 1000 - ((now - startedAt) % 1000)
      const delay = overdueAt === undefined ? nextSecond : Math.min(nextSecond, overdueAt - now)
      timer = window.setTimeout(
        () => {
          refresh()
          if (overdueAt === undefined || Date.now() < overdueAt) scheduleReadout()
        },
        Math.max(1, delay),
      )
    }
    scheduleReadout()
    function resume() {
      if (!document.hidden) refresh()
    }
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [startedAt, cadence, overdueAt])
}

export function timingDescription(
  elapsedMs: number | undefined,
  estimatedDurationMs: number | undefined,
  overdue: boolean,
) {
  const elapsed =
    elapsedMs === undefined ? 'Run in progress' : `Elapsed ${formatDuration(elapsedMs)}`
  const expected =
    estimatedDurationMs === undefined
      ? 'Expected duration unavailable'
      : `Expected ≈ ${formatDuration(estimatedDurationMs)}`
  return `${elapsed} · ${expected}${overdue ? ' · Over estimate' : ''}`
}

export function compactTiming(
  elapsedMs: number | undefined,
  estimatedDurationMs: number | undefined,
  overdue: boolean,
) {
  const elapsed = elapsedMs === undefined ? '—' : formatClockDuration(elapsedMs)
  const expected =
    estimatedDurationMs === undefined ? '?' : `~${formatClockDuration(estimatedDurationMs)}`
  return `${overdue ? '⚠' : '\u00a0'}${elapsed}/${expected}`
}

function formatDuration(durationMs: number) {
  const totalSeconds = Math.floor(durationMs / 1_000)
  const hours = Math.floor(totalSeconds / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

function formatClockDuration(durationMs: number) {
  const totalSeconds = Math.floor(durationMs / 1_000)
  const hours = Math.floor(totalSeconds / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60
  const clock = `${minutes}:${String(seconds).padStart(2, '0')}`
  return hours > 0 ? `${hours}:${clock.padStart(5, '0')}` : clock
}
