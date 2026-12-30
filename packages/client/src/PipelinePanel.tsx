import {
  dashboardMode,
  type Envelope,
  type Panel,
  type PipelineStatus,
  pipelineStatusSchema,
  type RunningAnimation,
  readingDetail,
  requestDetail,
  visibleRunningAnimations,
} from '@ze-great-dashboard/shared/browser'
import { useId, useMemo, useRef, useState } from 'react'
import { BuildRequest } from './BuildRequest.tsx'
import { CheckProgressSlot } from './CheckProgressSlot.tsx'
import { ContributorSlot, transferSession } from './ContributorSlot.tsx'
import type { RenderedPanelDiagnostic } from './diagnostics.ts'
import { errorPresentation } from './error-presentation.ts'
import { GithubChecks, projectGithubChecks } from './GithubChecks.tsx'
import { PanelEvidence, PanelFrame, PanelHint, PanelMetadata, PanelStatus } from './PanelFrame.tsx'
import styles from './PipelinePanel.module.css'
import type { PanelProps } from './panel-props.ts'
import { statusPresentation } from './panel-status.ts'
import { formatPipelineActivity } from './pipeline-activity.ts'
import { isRunningFieldAnimation } from './RunningField.tsx'
import { LiveRunningField, RunningReadout } from './RunningTreatment.tsx'
import { projectTestEvidence, RunTestResults } from './TestEvidence.tsx'
import { LastConfirmedAge, PipelineAge, UpdateHealth } from './TimeAge.tsx'
import { visualSeed } from './visual-seed.ts'

export function PipelinePanel(props: PanelProps) {
  const { panel, envelope, attentionActive, updateHealth, rejectedPipeline, testDirection } = props
  const signal = useMemo(
    () => pipelineStatusSchema.safeParse(envelope?.state === 'ok' ? envelope.signal : undefined),
    [envelope],
  )
  const animation = useRunningAnimation(panel, signal.data?.status)
  const preview = dashboardMode(props.prerelease).widgets === 'enabled'
  const request = preview ? requestDetail(panel) : undefined
  const transfer =
    request?.transfer && !updateHealth && !rejectedPipeline && signal.data
      ? transferSession(signal.data, request.transfer, panel.contributors)
      : undefined
  const supplement =
    request && (!request.transfer || transfer) && (envelope || rejectedPipeline || updateHealth) ? (
      <BuildRequest {...props} detail={request} transfer={transfer} />
    ) : undefined
  if (!envelope && rejectedPipeline) return rejectedFrame(panel, rejectedPipeline, supplement)
  if (!envelope)
    return (
      <PanelFrame panel={panel} attentionActive={attentionActive} supplement={supplement}>
        <PanelEvidence>
          {updateHealth ? <UpdateHealth health={updateHealth} /> : <PanelHint>Loading…</PanelHint>}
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
        supplement={supplement}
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
        supplement={supplement}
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
  const slot =
    readingDetail(panel)?.reading === 'check-progress' ? (
      <CheckProgressSlot {...props} signal={signal.data} />
    ) : panel.contributors_widget || readingDetail(panel) ? (
      <ContributorSlot {...props} signal={signal.data} />
    ) : null
  return signalFrame({
    preview,
    panel,
    envelope,
    signal: signal.data,
    testDirection,
    updateHealth,
    attentionActive,
    animation,
    slot,
    supplement,
  })
}

function rejectedFrame(
  panel: Panel,
  rejected: NonNullable<PanelProps['rejectedPipeline']>,
  supplement: React.ReactNode,
) {
  const presentation = statusPresentation(rejected.status)
  return (
    <PanelFrame
      panel={panel}
      supplement={supplement}
      sourceLink={rejected.link}
      busy={false}
      layout="status-band"
    >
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

function useRunningAnimation(panel: Panel, status?: PipelineStatus['status']) {
  const [defaultAnimation, setDefaultAnimation] = useState<RunningAnimation | undefined>(() =>
    status === 'running' ? selectDefaultRunningAnimation() : undefined,
  )
  const previousStatusRef = useRef(status)
  if (status !== previousStatusRef.current) {
    const wasRunning = previousStatusRef.current === 'running'
    previousStatusRef.current = status
    if (panel.running_animation === undefined && !wasRunning && status === 'running') {
      setDefaultAnimation((previousAnimation) => selectDefaultRunningAnimation(previousAnimation))
    }
  }
  return panel.running_animation ?? defaultAnimation ?? 'off'
}

function signalFrame({
  preview,
  animation,
  supplement,
  slot,
  panel,
  envelope,
  signal,
  updateHealth,
  attentionActive,
  testDirection,
}: {
  preview: boolean
  panel: Panel
  envelope: Envelope
  signal: PipelineStatus
  animation: RunningAnimation
  supplement: React.ReactNode
  slot: React.ReactNode
  testDirection?: PanelProps['testDirection']
  updateHealth?: PanelProps['updateHealth']
  attentionActive?: boolean
}) {
  const presentation = statusPresentation(signal.status)
  const progress = panel.github_checks?.progress
  const checks = visibleChecks(
    signal,
    Boolean(panel.github_checks && panel.github_checks.defer_missing !== false && !updateHealth),
  )
  const compact = Boolean(progress?.length && checks)
  const activeRun = signal.status === 'running' && animation !== 'off'
  const beside = preview && panel.detail_placement === 'beside-status'
  const onStatus = preview && panel.contributor_display === 'status' && panel.contributors
  const credits = signal.contributors ?? { state: 'unavailable' as const }
  const status = {
    status: signal.status,
    glyph: presentation.glyph,
    label: presentation.label,
    motionId: 'status',
  }
  const run = { runStartedAt: signal.runStartedAt, estimatedDurationMs: signal.estimatedDurationMs }
  return (
    <PanelFrame
      panel={panel}
      envelope={envelope}
      attentionActive={attentionActive}
      supplement={supplement ?? (beside && slot)}
      detailAction={panel.contributors && !onStatus && <HeadCommit evidence={credits} />}
      layoutMotionKey={signal.status}
      layout={activeRun || checks ? undefined : 'status-band'}
      field={
        activeRun && isRunningFieldAnimation(animation) ? (
          <LiveRunningField
            compactChecks={compact}
            animation={animation}
            {...run}
            seed={visualSeed(panel.id)}
          />
        ) : undefined
      }
    >
      <div className={styles.buildStatus} data-panel-anchor="status">
        {onStatus ? <HeadCommit evidence={credits} status={status} /> : <PanelStatus {...status} />}
      </div>
      <PanelEvidence
        priority={
          checks && beside && onStatus && requestDetail(panel)?.transfer ? 'primary' : 'secondary'
        }
        className={checks ? `${styles.details} ${styles.withChecks}` : styles.details}
        anchor="evidence"
      >
        <div className={styles.facts}>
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
          {activeRun && <RunningReadout animation={animation} {...run} />}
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
        </div>
        <div className={styles.facts}>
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
        </div>
        {checks && <GithubChecks evidence={checks} progress={progress} />}
        {updateHealth && <UpdateHealth health={updateHealth} />}
        {!beside && slot}
      </PanelEvidence>
    </PanelFrame>
  )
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

function HeadCommit({
  evidence,
  status,
}: {
  evidence: NonNullable<PipelineStatus['contributors']>
  status?: React.ComponentProps<typeof PanelStatus>
}) {
  const id = useId()
  const detail = ['Head commit']
  const warning =
    evidence.state === 'unavailable'
      ? '⚠ Contributors unavailable'
      : evidence.state === 'partial'
        ? '⚠ Contributors incomplete'
        : undefined
  if (warning) detail.push(warning)
  if (evidence.state !== 'unavailable') {
    if (evidence.author) detail.push(`Author ${evidence.author}`)
    if (evidence.coAuthors.length) detail.push(`Co-authors ${evidence.coAuthors.join(', ')}`)
  }
  const label = detail.join(' · ')
  return (
    <>
      {status ? (
        <>
          <PanelStatus {...status} disclosure={{ target: id, label }} />
          {warning && <span className={styles.creditWarning}>{warning}</span>}
        </>
      ) : (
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
      )}
      <div id={id} popover="auto" className={styles.commit}>
        {detail.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <small>Names are self-reported for this commit only.</small>
      </div>
    </>
  )
}
