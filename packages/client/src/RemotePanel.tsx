import {
  type ContributorNames,
  httpValueSchema,
  pipelineStatusSchema,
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

function sourceStatus({ panel, envelope, updateHealth }: PanelProps) {
  if (!envelope) return updateHealth ? '⚠ Signal unavailable' : '… Loading signal'
  if (envelope.state === 'error') return `⚠ ${errorPresentation(envelope.error.kind).label}`
  if (panel.type === 'http-value')
    return httpValueSchema.safeParse(envelope.signal).success ? '✓ Value read' : '⚠ Invalid value'
  const pipeline = pipelineStatusSchema.safeParse(envelope.signal)
  if (!pipeline.success) return '⚠ Invalid pipeline'
  const { glyph, label } = statusSymbols[pipeline.data.status]
  return `${glyph} ${label}`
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

export function WidgetFrame<T extends NonNullable<PanelProps['envelope']> | ContributorNames>({
  panel,
  diagnostics,
  reportWidgetEvidence,
  widget,
  exchange,
  data,
  title,
  children,
}: Pick<PanelProps, 'panel' | 'diagnostics' | 'reportWidgetEvidence'> & {
  widget: Parameters<typeof startWidget>[1]
  exchange?: Parameters<typeof startWidget>[3]
  data: T | null
  title: string
  children: (
    frame: React.ReactNode,
    failure: string | undefined,
    loading: boolean,
  ) => React.ReactNode
}) {
  const [evidence, setEvidence] = useState<WidgetEvidence>({ state: 'loading' })
  const paused = useContext(MotionPaused)
  const frame = useRef<HTMLIFrameElement>(null)
  const session = useRef<ReturnType<typeof startWidget<T>> | null>(null)
  useLayoutEffect(() => {
    if (!frame.current) return
    const current = startWidget<T>(frame.current, widget, setEvidence, exchange)
    session.current = current
    return current.close
  }, [widget, exchange])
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
        {!exchange && state === 'loading' && <span>… Loading widget</span>}
        {widget.mode === 'page' && !exchange && state === 'ready' && (
          <span>External display · Content unverified</span>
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
        <strong>{sourceStatus(props)}</strong>
        {envelope && <ObservedAt value={envelope.observedAt} />}
        {envelope && updateHealth && <UpdateHealth health={updateHealth} />}
        {rejectedPipeline && <span>⚠ Older pipeline update rejected</span>}
        {props.notice}
      </div>
      {failure ? <strong role="alert">⚠ {failure}</strong> : children}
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
