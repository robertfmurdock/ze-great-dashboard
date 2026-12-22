import { type Panel, parseDuration } from '@ze-great-dashboard/shared/browser'
import { useEffect, useState } from 'react'
import { PanelEvidence, PanelFrame, PanelStatus } from './PanelFrame.tsx'
import styles from './PipelineAnimationDemoPanel.module.css'
import { isRunningFieldAnimation } from './RunningField.tsx'
import { LiveRunningField, RunningReadout } from './RunningTreatment.tsx'
import { visualSeed } from './visual-seed.ts'

const DEFAULT_RUN_DURATION_MS = 20_000
const ESTIMATED_DURATION_MS = 15_000
const DEFAULT_REVIEW_DURATION_MS = 300_000
const REVIEW_CYCLE_MULTIPLIER = 1.25
const variants = [
  'radial',
  'runway',
  'orbit',
  'signal-field',
  'telemetry-bloom',
  'release-transit',
  'status-weather',
  'falling-shapes',
  'snowman',
  'flight-path',
] as const

/**
 * A local comparison aid for the active-run treatments. It deliberately creates no signal or
 * diagnostic evidence: its state is derived only from the wall clock and repeats forever.
 */
export function PipelineAnimationDemoPanel({ panel }: { panel: Panel }) {
  const now = useClock()
  // A configured visible treatment turns the local comparison aid into a stable review panel.
  // `off` retains the rotating default: the demo exists to render a treatment.
  const fixedAnimation =
    panel.running_animation === undefined || panel.running_animation === 'off'
      ? undefined
      : panel.running_animation
  const runDurationMs = durationMillis(panel.demo_run_duration, DEFAULT_RUN_DURATION_MS)
  const reviewDurationMs = durationMillis(panel.demo_review_duration, DEFAULT_REVIEW_DURATION_MS)
  const durationMs = fixedAnimation
    ? Math.ceil(reviewDurationMs * REVIEW_CYCLE_MULTIPLIER)
    : runDurationMs
  const runNumber = Math.floor(now / durationMs)
  const animation = fixedAnimation ?? variants[runNumber % variants.length] ?? 'radial'
  const runStartedAt = runNumber * durationMs

  return (
    <DemoRun
      panel={panel}
      animation={animation}
      runStartedAt={runStartedAt}
      estimatedDurationMs={fixedAnimation ? reviewDurationMs : ESTIMATED_DURATION_MS}
    />
  )
}

function durationMillis(value: Panel['demo_run_duration'], fallback: number): number {
  if (!value) return fallback
  return parseDuration(value) ?? fallback
}

function DemoRun({
  panel,
  animation,
  runStartedAt,
  estimatedDurationMs,
}: {
  panel: Panel
  animation: (typeof variants)[number]
  runStartedAt: number
  estimatedDurationMs: number
}) {
  const run = { runStartedAt: new Date(runStartedAt).toISOString(), estimatedDurationMs }
  return (
    <PanelFrame
      panel={panel}
      field={
        isRunningFieldAnimation(animation) ? (
          <LiveRunningField
            key={`${animation}-${runStartedAt}`}
            animation={animation}
            {...run}
            seed={visualSeed(panel.id)}
          />
        ) : undefined
      }
    >
      <PanelEvidence>
        <PanelStatus status="running" glyph="↻" label="Running" />
        <p className={styles.variant}>
          <span className={styles.variantPrefix}>Demo treatment · </span>
          {animation}
        </p>
        <RunningReadout animation={animation} {...run} />
      </PanelEvidence>
    </PanelFrame>
  )
}

function useClock() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1_000)
    return () => window.clearInterval(interval)
  }, [])
  return now
}
