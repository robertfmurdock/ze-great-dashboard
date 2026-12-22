import type { RunningAnimation } from '@ze-great-dashboard/shared/browser'
import type { CSSProperties, Ref } from 'react'
import { FallingShapesField } from './FallingShapesField.tsx'
import { FlightPathField } from './FlightPathField.tsx'
import { ReleaseTransitField } from './ReleaseTransitField.tsx'
import styles from './RunningField.module.css'
import { SnowmanField } from './SnowmanField.tsx'
import { StatusWeatherField } from './StatusWeatherField.tsx'
import { TelemetryBloomField } from './TelemetryBloomField.tsx'

export type RunningFieldAnimation = Extract<
  RunningAnimation,
  | 'telemetry-bloom'
  | 'release-transit'
  | 'status-weather'
  | 'falling-shapes'
  | 'snowman'
  | 'flight-path'
>

export function isRunningFieldAnimation(
  animation: Exclude<RunningAnimation, 'off'>,
): animation is RunningFieldAnimation {
  return [
    'telemetry-bloom',
    'release-transit',
    'status-weather',
    'falling-shapes',
    'snowman',
    'flight-path',
  ].includes(animation)
}

export function RunningField({
  bloomRef,
  animation,
  compactChecks,
  progress,
  estimatedDurationMs,
  overdue,
  indeterminate,
  seed,
}: {
  bloomRef?: Ref<HTMLDivElement>
  animation: RunningFieldAnimation
  compactChecks?: boolean
  progress: number
  estimatedDurationMs?: number
  overdue: boolean
  indeterminate: boolean
  seed?: number
}) {
  const style = {
    '--running-progress': bloomRef ? 'var(--bloom-progress)' : `${progress * 100}%`,
  } as CSSProperties
  return (
    <div
      className={`${styles.field} ${overdue ? styles.overdue : ''}`}
      data-animation={animation}
      ref={bloomRef}
      data-running-field
      data-compact-checks={compactChecks || undefined}
      data-overdue={overdue || undefined}
      data-indeterminate={indeterminate || undefined}
      aria-hidden="true"
      style={style}
    >
      {animation === 'telemetry-bloom' && <TelemetryBloomField />}
      {animation === 'release-transit' && <ReleaseTransitField />}
      {animation === 'status-weather' && <StatusWeatherField />}
      {animation === 'falling-shapes' && (
        <FallingShapesField
          progress={progress}
          estimatedDurationMs={estimatedDurationMs}
          overdue={overdue}
          seed={seed}
        />
      )}
      {animation === 'snowman' && (
        <SnowmanField
          progress={progress}
          estimatedDurationMs={estimatedDurationMs}
          overdue={overdue}
          seed={seed}
        />
      )}
      {animation === 'flight-path' && (
        <FlightPathField progress={progress} indeterminate={indeterminate} />
      )}
    </div>
  )
}
