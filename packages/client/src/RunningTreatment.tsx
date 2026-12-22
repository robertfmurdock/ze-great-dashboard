import type { RunningAnimation } from '@ze-great-dashboard/shared/browser'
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
  const timing = useRunningTiming(runStartedAt, estimatedDurationMs, 'field')
  return (
    <RunningField
      {...field}
      progress={timing.progress}
      estimatedDurationMs={estimatedDurationMs}
      overdue={timing.overdue}
      indeterminate={!timing.hasEstimate}
    />
  )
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
