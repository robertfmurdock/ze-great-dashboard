import { httpValueSchema, pipelineStatusSchema } from '@ze-great-dashboard/shared/browser'
import { useEffect, useId, useRef, useState } from 'react'
import { errorPresentation } from './error-presentation.ts'
import { PanelFrame } from './PanelFrame.tsx'
import type { PanelProps } from './panel-props.ts'
import { statusSymbols } from './panel-symbols.ts'
import styles from './RemotePanel.module.css'
import { ObservedAt, UpdateHealth } from './TimeAge.tsx'
import { failures, startWidget, type WidgetState } from './widget-session.ts'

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
  return (
    <WidgetEvidence {...props} failure="Widget disabled. Check prerelease settings and reload." />
  )
}

export function RemotePanel(props: PanelProps) {
  const { panel, envelope, diagnostics } = props

  const [state, setState] = useState<WidgetState>('loading')
  const frame = useRef<HTMLIFrameElement>(null)
  const session = useRef<ReturnType<typeof startWidget> | null>(null)
  useEffect(() => {
    if (!frame.current || !panel.widget) return
    const current = startWidget(frame.current, panel.widget, (next) => {
      setState(next)
      if (next !== 'ready' && next !== 'loading')
        diagnostics?.record({ kind: 'widget-failure', panelId: panel.id, reason: next })
    })
    session.current = current
    return current.close
  }, [panel, diagnostics])
  useEffect(() => session.current?.push(envelope ?? null), [envelope])
  const failure = state === 'loading' || state === 'ready' ? undefined : failures[state]
  return (
    <WidgetEvidence {...props} failure={failure}>
      {state === 'loading' && <span>… Loading widget</span>}
      <iframe
        ref={frame}
        title={`Widget for ${panel.label ?? panel.id}`}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        className={styles.frame}
        style={{ visibility: state === 'ready' ? 'visible' : 'hidden' }}
      />
    </WidgetEvidence>
  )
}

function WidgetEvidence(
  props: PanelProps & { failure?: string | undefined; children?: React.ReactNode },
) {
  const { panel, envelope, updateHealth, rejectedPipeline, attentionActive, failure, children } =
    props
  const notice = useId()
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
        <button type="button" className={styles.notice} popoverTarget={notice}>
          Unverified widget data
        </button>
        <div id={notice} className={styles.details} popover="auto">
          The dashboard checks the source signal. The widget controls its display and can read other
          data.
        </div>
      </div>
      {failure ? <strong role="alert">⚠ {failure}</strong> : children}
    </PanelFrame>
  )
}
