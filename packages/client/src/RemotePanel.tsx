import {
  type DetailReading,
  httpValueSchema,
  pipelineStatusSchema,
  readingDetail,
} from '@ze-great-dashboard/shared/browser'
import { useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { errorPresentation } from './error-presentation.ts'
import { MotionPaused } from './motion-preference.ts'
import { PanelFrame } from './PanelFrame.tsx'
import type { PanelProps } from './panel-props.ts'
import { statusSymbols } from './panel-symbols.ts'
import styles from './RemotePanel.module.css'
import { ObservedAt, UpdateHealth } from './TimeAge.tsx'
import { failures, startWidget, type WidgetEvidence } from './widget-session.ts'

export function WidgetAlert({ children }: { children: string }) {
  return (
    <strong role="alert" className={styles.alert}>
      ⚠ {children}
    </strong>
  )
}

function SourceStatus({ panel, envelope, updateHealth }: PanelProps) {
  if (!envelope)
    return updateHealth ? (
      <strong className={styles.failure}>⚠ Signal unavailable</strong>
    ) : (
      <span className={styles.pending}>… Loading signal</span>
    )
  if (envelope.state === 'error')
    return (
      <strong className={styles.failure}>⚠ {errorPresentation(envelope.error.kind).label}</strong>
    )
  if (panel.type === 'http-value')
    return httpValueSchema.safeParse(envelope.signal).success ? (
      <strong>✓ Value read</strong>
    ) : (
      <strong className={styles.failure}>⚠ Invalid value</strong>
    )
  const pipeline = pipelineStatusSchema.safeParse(envelope.signal)
  if (!pipeline.success) return <strong className={styles.failure}>⚠ Invalid pipeline</strong>
  const { status } = pipeline.data
  const { glyph, label } = statusSymbols[status]
  return (
    <strong
      className={
        status === 'failed' ? styles.failure : status === 'warning' ? styles.warning : undefined
      }
    >
      {glyph} {label}
    </strong>
  )
}

export function DisabledWidget(props: PanelProps) {
  return <WidgetShell {...props} failure="Widget disabled. Check prerelease settings and reload." />
}

export function RemotePanel(props: PanelProps) {
  const { panel, envelope } = props
  if (!panel.widget) return null
  if (!envelope) return <WidgetShell {...props} />
  return (
    <WidgetFrame
      {...props}
      widget={panel.widget}
      data={envelope ?? null}
      title={`Widget for ${panel.label ?? panel.id}`}
    >
      {(frame, failure) => (
        <WidgetShell {...props} failure={failure} notice={<WidgetNotice />}>
          {frame}
        </WidgetShell>
      )}
    </WidgetFrame>
  )
}

export function WidgetFrame<T extends NonNullable<PanelProps['envelope']> | DetailReading>({
  panel,
  diagnostics,
  reportWidgetEvidence,
  widget,
  exchange,
  watch,
  data,
  title,
  children,
}: Pick<PanelProps, 'panel' | 'diagnostics' | 'reportWidgetEvidence'> & {
  widget: Parameters<typeof startWidget>[1]
  exchange?: Parameters<typeof startWidget>[3]
  watch?: Parameters<typeof startWidget>[5]
  data: T | null
  title: string
  children: (
    frame: React.ReactNode,
    failure: string | undefined,
    loading: boolean,
  ) => React.ReactNode
}) {
  const reading = readingDetail(panel)?.reading
  const detail = Boolean(reading)
  const contributors = Boolean(panel.contributors_widget || reading === 'contributors')
  const [evidence, setEvidence] = useState<WidgetEvidence>({ state: 'loading' })
  const paused = useContext(MotionPaused)
  const frame = useRef<HTMLIFrameElement>(null)
  const session = useRef<ReturnType<typeof startWidget<T>> | null>(null)
  useLayoutEffect(() => {
    if (!frame.current) return
    const current = startWidget<T>(
      frame.current,
      widget,
      setEvidence,
      exchange,
      { detail, contributors },
      watch,
    )
    session.current = current
    return current.close
  }, [widget, exchange, detail, contributors, watch])
  useLayoutEffect(() => {
    session.current?.setMotionPaused(paused)
    session.current?.push(data)
  })
  const { state, failure: reason } = evidence
  useEffect(() => {
    if (reason) diagnostics?.record({ kind: 'widget-failure', panelId: panel.id, reason })
  }, [panel.id, reason, diagnostics])
  useEffect(() => reportWidgetEvidence?.(panel, evidence), [panel, evidence, reportWidgetEvidence])
  const failure = reason && failures[reason]
  return children(
    failure ? null : (
      <>
        {!exchange && state === 'loading' && (
          <span className={styles.pending}>… Loading widget</span>
        )}
        {widget.mode === 'page' && !exchange && state === 'ready' && (
          <span className={styles.display}>ⓘ External display · Content unverified</span>
        )}
        <iframe
          ref={frame}
          title={title}
          sandbox={widget.mode === 'page' ? 'allow-scripts allow-same-origin' : 'allow-scripts'}
          referrerPolicy="no-referrer"
          className={styles.frame}
          style={{ visibility: state === 'ready' ? 'visible' : 'hidden' }}
        />
      </>
    ),
    failure,
    state === 'loading',
  )
}

function WidgetShell(
  props: PanelProps & {
    failure?: string | undefined
    notice?: React.ReactNode
    children?: React.ReactNode
  },
) {
  const { panel, envelope, updateHealth, rejectedPipeline, attentionActive, failure, children } =
    props
  return (
    <PanelFrame
      panel={panel}
      envelope={envelope}
      attentionActive={attentionActive}
      error={Boolean(failure) || envelope?.state === 'error'}
    >
      <div className={styles.evidence}>
        <SourceStatus {...props} />
        {envelope && <ObservedAt value={envelope.observedAt} />}
        {envelope && updateHealth && <UpdateHealth health={updateHealth} />}
        {rejectedPipeline && (
          <span className={styles.warning}>⚠ Older pipeline update rejected</span>
        )}
        {props.notice}
      </div>
      {failure ? <WidgetAlert>{failure}</WidgetAlert> : children}
    </PanelFrame>
  )
}

function WidgetNotice() {
  const notice = useId()
  return (
    <>
      <button type="button" className={styles.notice} popoverTarget={notice}>
        Unverified widget data
      </button>
      <div id={notice} className={styles.details} popover="auto">
        The dashboard checks the source signal. The widget controls its display and can read other
        data.
      </div>
    </>
  )
}
