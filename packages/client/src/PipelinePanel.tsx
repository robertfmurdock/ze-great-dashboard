import {
  type Envelope,
  type Panel,
  type PipelineStatus,
  pipelineStatusSchema,
  type RunningAnimation,
  visibleRunningAnimations,
} from '@ze-great-dashboard/shared/browser'
import { type ReactNode, useId, useMemo, useRef, useState } from 'react'
import { ContributorSlot } from './ContributorSlot.tsx'
import type { RenderedPanelDiagnostic } from './diagnostics.ts'
import { errorPresentation } from './error-presentation.ts'
import { GithubChecks, projectGithubChecks } from './GithubChecks.tsx'
import { PanelEvidence, PanelFrame, PanelHint, PanelMetadata, PanelStatus } from './PanelFrame.tsx'
import styles from './PipelinePanel.module.css'
import type { PanelProps } from './panel-props.ts'
import { statusPresentation } from './panel-status.ts'
import { formatPipelineActivity } from './pipeline-activity.ts'
import { isRunningFieldAnimation, RunningField } from './RunningField.tsx'
import { RunningFieldTiming } from './RunningFieldTiming.tsx'
import { isLegacyRunningAnimation, RunningProgress } from './RunningProgress.tsx'
import { useRunningTiming } from './running-timing.ts'
import { projectTestEvidence, RunTestResults } from './TestEvidence.tsx'
import { LastConfirmedAge, PipelineAge, UpdateHealth } from './TimeAge.tsx'
import { visualSeed } from './visual-seed.ts'

export function PipelinePanel(props: PanelProps) {
  const { panel, envelope, attentionActive, updateHealth, rejectedPipeline, testDirection } = props
  const signal = useMemo(
    () => pipelineStatusSchema.safeParse(envelope?.state === 'ok' ? envelope.signal : undefined),
    [envelope],
  )
  if (!envelope && rejectedPipeline)
    return <RejectedPipelinePanel panel={panel} rejected={rejectedPipeline} />
  if (!envelope)
    return (
      <PanelFrame panel={panel} attentionActive={attentionActive}>
        <PanelEvidence>
          <PanelHint>Loading…</PanelHint>
        </PanelEvidence>
      </PanelFrame>
    )
  if (envelope.state === 'error') {
    const presentation = errorPresentation(envelope.error.kind)
    return (
      <PanelFrame
        panel={panel}
        envelope={envelope}
        attentionActive={attentionActive}
        error
        layout="status-band"
      >
        <div data-panel-anchor="status">
          <PanelStatus glyph="⚠" label={presentation.label} emphasis={presentation.emphasis} />
        </div>
        <PanelEvidence anchor="evidence">
          <PanelHint>{envelope.error.message}</PanelHint>
        </PanelEvidence>
      </PanelFrame>
    )
  }

  if (!signal.success)
    return (
      <PanelFrame
        panel={panel}
        envelope={envelope}
        attentionActive={attentionActive}
        error
        layout="status-band"
      >
        <div data-panel-anchor="status">
          <PanelStatus glyph="⚠" label="Invalid signal" />
        </div>
        <PanelEvidence anchor="evidence">
          <PanelHint>The received pipeline status could not be read.</PanelHint>
        </PanelEvidence>
      </PanelFrame>
    )
  return (
    <PipelineSignalPanel
      prerelease={props.prerelease}
      slot={<ContributorSlot {...props} evidence={signal.data.contributors} />}
      panel={panel}
      envelope={envelope}
      signal={signal.data}
      testDirection={testDirection}
      updateHealth={updateHealth}
      attentionActive={attentionActive}
    />
  )
}

function RejectedPipelinePanel({
  panel,
  rejected,
}: {
  panel: Panel
  rejected: NonNullable<PanelProps['rejectedPipeline']>
}) {
  const presentation = statusPresentation(rejected.status)
  return (
    <PanelFrame panel={panel} sourceLink={rejected.link} busy={false} layout="status-band">
      <div data-panel-anchor="status">
        <PanelStatus
          status={rejected.status}
          glyph={presentation.glyph}
          label={presentation.label}
        />
      </div>
      <PanelEvidence className={styles.details} anchor="evidence">
        <PanelHint>
          {rejected.github ? 'GitHub' : 'The source'} returned an older result; checking again
          {rejected.github && (
            <>
              {' · '}
              <a
                href="https://github.com/orgs/community/discussions/206725"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub API report
              </a>
            </>
          )}
        </PanelHint>
        <LastConfirmedAge value={rejected.sourceUpdatedAt} />
      </PanelEvidence>
    </PanelFrame>
  )
}

function visibleChecks(signal: PipelineStatus, deferMissing: boolean) {
  const evidence = signal.githubChecks
  if (
    !deferMissing ||
    evidence?.state !== 'ok' ||
    (signal.status !== 'queued' && signal.status !== 'running')
  )
    return evidence
  if (!evidence.checks.length && !evidence.ambiguousWorkflowRuns && !evidence.moreRunsReported)
    return undefined
  return { ...evidence, missingNames: [] }
}

function PipelineSignalPanel({
  prerelease,
  slot,
  panel,
  envelope,
  signal,
  updateHealth,
  attentionActive,
  testDirection,
}: {
  panel: Panel
  envelope: Envelope
  signal: PipelineStatus
  prerelease: PanelProps['prerelease']
  slot: React.ReactNode
  testDirection?: PanelProps['testDirection']
  updateHealth?: PanelProps['updateHealth']
  attentionActive?: boolean
}) {
  const presentation = statusPresentation(signal.status)
  const [defaultAnimation, setDefaultAnimation] = useState<RunningAnimation | undefined>(() =>
    signal.status === 'running' ? selectDefaultRunningAnimation() : undefined,
  )
  const previousStatusRef = useRef(signal.status)
  if (signal.status !== previousStatusRef.current) {
    const wasRunning = previousStatusRef.current === 'running'
    previousStatusRef.current = signal.status
    if (panel.running_animation === undefined && !wasRunning && signal.status === 'running') {
      setDefaultAnimation((previousAnimation) => selectDefaultRunningAnimation(previousAnimation))
    }
  }
  const animation = panel.running_animation ?? defaultAnimation ?? 'off'
  const progress = panel.github_checks?.progress
  const checks = visibleChecks(
    signal,
    Boolean(prerelease && panel.github_checks?.defer_missing && !updateHealth),
  )
  const compact = Boolean(progress?.length && checks)
  const activeRun = signal.status === 'running' && animation !== 'off'
  const timing = useRunningTiming(signal.runStartedAt, signal.estimatedDurationMs)
  const usesField = activeRun && isRunningFieldAnimation(animation)
  const usesLegacyProgress = activeRun && isLegacyRunningAnimation(animation)
  return (
    <PanelFrame
      panel={panel}
      envelope={envelope}
      attentionActive={attentionActive}
      detailAction={
        panel.contributors && (
          <HeadCommit evidence={signal.contributors ?? { state: 'unavailable' }} />
        )
      }
      layoutMotionKey={signal.status}
      layout={usesField || usesLegacyProgress || checks ? undefined : 'status-band'}
      field={
        usesField ? (
          <RunningField
            animation={animation}
            progress={timing.progress}
            estimatedDurationMs={timing.estimatedDurationMs}
            overdue={timing.overdue}
            indeterminate={!timing.hasEstimate}
            seed={visualSeed(panel.id)}
          />
        ) : undefined
      }
    >
      <div data-panel-anchor="status">
        <PanelStatus
          status={signal.status}
          glyph={presentation.glyph}
          label={presentation.label}
          motionId="status"
        />
      </div>
      <PanelEvidence className={styles.details} anchor="evidence">
        <PipelineFacts compact={compact}>
          {signal.status === 'running' && (
            <PanelMetadata
              glyph="⚙"
              label="Activity"
              value={formatPipelineActivity(signal.activity)}
              compact={{ kind: 'glyph-only' }}
              title={`Activity: ${formatPipelineActivity(signal.activity)}`}
              className={styles.activity}
            />
          )}
          {signal.testResults && (
            <RunTestResults
              envelope={signal.testResults}
              direction={testDirection}
              motionId="tests"
            />
          )}
        </PipelineFacts>
        {checks && <GithubChecks evidence={checks} progress={progress} />}
        <PipelineFacts compact={compact}>
          {signal.branch && (
            <PanelMetadata
              glyph="⎇"
              label="Branch"
              motionId="branch"
              value={<span className={styles.branch}>{signal.branch}</span>}
              compact={{
                kind: 'short-value',
                value: <span className={styles.branch}>{signal.branch}</span>,
              }}
              title={`Branch: ${signal.branch}`}
            />
          )}
          {usesField && (
            <RunningFieldTiming
              elapsedMs={timing.elapsedMs}
              estimatedDurationMs={signal.estimatedDurationMs}
              overdue={timing.overdue}
            />
          )}
          {usesLegacyProgress && <RunningProgress animation={animation} timing={timing} />}
          {signal.status !== 'running' && signal.durationMs !== undefined && (
            <PanelMetadata
              glyph="◷"
              label="Duration"
              value={`Took ${formatDuration(signal.durationMs)}`}
              compact={{ kind: 'short-value', value: formatDuration(signal.durationMs) }}
              title={`Duration: Took ${formatDuration(signal.durationMs)}`}
              className={styles.duration}
            />
          )}
          <PipelineAge
            sourceUpdatedAt={signal.sourceUpdatedAt}
            observedAt={envelope.observedAt}
            running={signal.status === 'running'}
            runStartedAt={signal.runStartedAt}
            motionId="age"
          />
        </PipelineFacts>
        {updateHealth && <UpdateHealth health={updateHealth} />}
        {slot}
      </PanelEvidence>
    </PanelFrame>
  )
}

function PipelineFacts({ compact, children }: { compact: boolean; children: ReactNode }) {
  return compact ? <div className={styles.facts}>{children}</div> : children
}

function selectDefaultRunningAnimation(previousAnimation?: RunningAnimation) {
  const candidates = visibleRunningAnimations.filter((animation) => animation !== previousAnimation)
  return candidates[Math.floor(Math.random() * candidates.length)] ?? 'telemetry-bloom'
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

export function projectPipelineDiagnostic(envelope: Envelope): RenderedPanelDiagnostic {
  const base = { state: envelope.state, link: envelope.link }
  if (envelope.state === 'error') return base
  const signal = pipelineStatusSchema.safeParse(envelope.signal)
  return {
    ...base,
    status: signal.success ? signal.data.status : undefined,
    ...(signal.success && signal.data.testResults
      ? { tests: projectTestEvidence(signal.data.testResults) }
      : {}),
    ...(signal.success && signal.data.githubChecks
      ? { checks: projectGithubChecks(signal.data.githubChecks) }
      : {}),
  }
}

function HeadCommit({ evidence }: { evidence: NonNullable<PipelineStatus['contributors']> }) {
  const id = useId()
  const detail = ['Head commit']
  if (evidence.state === 'unavailable') detail.push('⚠ Contributors unavailable')
  else {
    if (evidence.state === 'partial') detail.push('⚠ Contributors incomplete')
    if (evidence.author) detail.push(`Author ${evidence.author}`)
    if (evidence.coAuthors.length) detail.push(`Co-authors ${evidence.coAuthors.join(', ')}`)
  }
  const label = detail.join(' · ')
  return (
    <>
      <button
        type="button"
        className={styles.contributors}
        popoverTarget={id}
        aria-label={label}
        title={label}
      >
        {evidence.state === 'complete' ? (
          <svg
            aria-hidden="true"
            width="1.2em"
            height="1.2em"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="7" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        ) : (
          '⚠'
        )}
      </button>
      <div id={id} popover="auto" className={styles.commit}>
        {detail.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <small>Names are self-reported for this commit only.</small>
      </div>
    </>
  )
}
