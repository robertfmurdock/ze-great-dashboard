import { PanelMetadata } from './PanelFrame.tsx'
import type { PanelUpdateHealth } from './panel-props.ts'
import { useElapsedTime } from './useElapsedTime.ts'

export function ObservedAt({ value, label = 'Observed' }: { value: string; label?: string }) {
  return <TimeAge value={value} label={label} />
}

export function PipelineAge({
  sourceUpdatedAt,
  observedAt,
  running,
  runStartedAt,
  motionId,
}: {
  sourceUpdatedAt?: string
  observedAt: string
  running: boolean
  runStartedAt?: string
  motionId?: string
}) {
  if (running && runStartedAt)
    return <TimeAge value={runStartedAt} label="Started" motionId={motionId} />
  return (
    <TimeAge
      value={sourceUpdatedAt ?? observedAt}
      label={sourceUpdatedAt ? 'Last update' : 'Observed'}
      motionId={motionId}
    />
  )
}

export function UpdateHealth({ health }: { health: PanelUpdateHealth }) {
  const unavailable = health.consecutiveFailures >= 3
  const label = unavailable ? 'Updates unavailable' : 'Updates delayed'
  return (
    <>
      <PanelMetadata
        glyph="⚠"
        label={label}
        value={`${label} · ${health.message}`}
        title={health.message}
        emphasis={unavailable ? 'serious' : 'warning'}
      />
      {health.lastConfirmedAt && <TimeAge value={health.lastConfirmedAt} label="Last confirmed" />}
    </>
  )
}

export function LastConfirmedAge({ value }: { value: string }) {
  return <TimeAge value={value} label="Last confirmed" />
}

function TimeAge({ value, label, motionId }: { value: string; label: string; motionId?: string }) {
  const timestamp = Date.parse(value)
  const age = useAge(timestamp)
  return <AgeLabel timestamp={timestamp} age={age} label={label} motionId={motionId} />
}

export function AgeLabel({
  timestamp,
  age,
  label,
  motionId,
}: {
  timestamp: number
  age: number
  label: string
  motionId?: string
}) {
  const formatted = new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  const content = `${label} ${formatAge(age)}`
  return (
    <PanelMetadata
      glyph="◷"
      label={label}
      value={content}
      compact={{ kind: 'short-value', value: formatCompactAge(age) }}
      title={`${label} at ${formatted}`}
      observed
      motionId={motionId}
    />
  )
}

export function useAge(timestamp: number) {
  return useElapsedTime(timestamp, 'minute')
}

export function formatAge(milliseconds: number) {
  if (milliseconds < 60_000) return 'just now'
  const minutes = Math.floor(milliseconds / 60_000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ${minutes % 60}m ago`
}

export function formatCompactAge(milliseconds: number) {
  if (milliseconds < 60_000) return 'now'
  const minutes = Math.floor(milliseconds / 60_000)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ${minutes % 60}m`
}
