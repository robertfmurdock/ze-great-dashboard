import type { RunningAnimation } from '@ze-great-dashboard/shared/browser'
import { useLayoutEffect, useRef } from 'react'
import {
  isRunningFieldAnimation,
  RunningField,
  type RunningFieldAnimation,
} from './RunningField.tsx'
import { RunningFieldTiming } from './RunningFieldTiming.tsx'
import { RunningProgress } from './RunningProgress.tsx'
import { useRunningTiming } from './running-timing.ts'

type Run = { runStartedAt?: string; estimatedDurationMs?: number }

export function LiveRunningField({
  runStartedAt,
  estimatedDurationMs,
  ...field
}: Run & { animation: RunningFieldAnimation; seed: number; compactChecks?: boolean }) {
  const native =
    field.animation === 'telemetry-bloom' &&
    estimatedDurationMs !== undefined &&
    typeof CSS !== 'undefined' &&
    typeof CSS.registerProperty === 'function' &&
    typeof Element.prototype.animate === 'function'
  const timing = useRunningTiming(runStartedAt, estimatedDurationMs, native ? 'readout' : 'field')
  const interpolate = native && timing.hasEstimate && !timing.overdue
  const ref = useBloomProgress(interpolate ? runStartedAt : undefined, estimatedDurationMs)
  return (
    <RunningField
      {...field}
      bloomRef={interpolate ? ref : undefined}
      progress={timing.progress}
      estimatedDurationMs={estimatedDurationMs}
      overdue={timing.overdue}
      indeterminate={!timing.hasEstimate}
    />
  )
}

function useBloomProgress(start: string | undefined, duration: number | undefined) {
  const field = useRef<HTMLDivElement>(null)
  const animation = useRef<Animation | null>(null)
  useLayoutEffect(() => {
    if (!start || !duration || !field.current) return
    const progress = field.current.animate(
      [{ '--bloom-progress': '0%' }, { '--bloom-progress': '100%' }],
      { duration, fill: 'both' },
    )
    progress.currentTime = Date.now() - Date.parse(start)
    animation.current = progress
    return () => {
      progress.cancel()
      animation.current = null
    }
  }, [start, duration])

  useLayoutEffect(() => {
    const progress = animation.current
    if (!start || !progress) return
    const elapsed = Date.now() - Date.parse(start)
    reconcileProgress(progress, elapsed)
  })
  return field
}

// Animation time is sampled on frames. Ordinary frame lag should not seek the animation.
const DRIFT_TOLERANCE_MS = 100

export function reconcileProgress(progress: Pick<Animation, 'currentTime'>, elapsedMs: number) {
  if (Math.abs(elapsedMs - Number(progress.currentTime)) > DRIFT_TOLERANCE_MS)
    progress.currentTime = elapsedMs
}

export function RunningReadout({
  animation,
  runStartedAt,
  estimatedDurationMs,
}: Run & { animation: Exclude<RunningAnimation, 'off'> }) {
  const field = isRunningFieldAnimation(animation)
  const timing = useRunningTiming(runStartedAt, estimatedDurationMs, field ? 'readout' : 'inline')
  return field ? (
    <RunningFieldTiming
      elapsedMs={timing.elapsedMs}
      estimatedDurationMs={estimatedDurationMs}
      overdue={timing.overdue}
    />
  ) : (
    <RunningProgress animation={animation} timing={timing} />
  )
}
