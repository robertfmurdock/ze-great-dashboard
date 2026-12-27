import { useElapsedTime } from './useElapsedTime.ts'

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
  const startedAt = runStartedAt ? Date.parse(runStartedAt) : Number.NaN
  const elapsed = useElapsedTime(startedAt, part, estimatedDurationMs)
  const elapsedMs = Number.isFinite(startedAt) ? Math.max(0, elapsed) : undefined
  const hasEstimate = elapsedMs !== undefined && estimatedDurationMs !== undefined
  const overdue = hasEstimate && elapsedMs > estimatedDurationMs
  const progress = hasEstimate ? Math.min(elapsedMs / estimatedDurationMs, 1) : 0
  return { elapsedMs, estimatedDurationMs, hasEstimate, overdue, progress }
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
