import {
  approvedDisplay,
  dashboardMode,
  publicWidgetBinding,
  readWidgetManifest,
  type SessionWidget,
} from '@ze-great-dashboard/shared/browser'
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { dashboardFetch } from './dashboard-fetch.ts'
import { PanelFrame } from './PanelFrame.tsx'
import type { PanelProps } from './panel-props.ts'
import styles from './RemotePanel.module.css'
import { WidgetAlert, WidgetFrame } from './RemotePanel.tsx'
import { ObservedAt } from './TimeAge.tsx'

type Binding = NonNullable<PanelProps['panel']['request_widget']>
type Context = NonNullable<PanelProps['requestContext']>

export function publisherPageWarning(
  binding: Binding | NonNullable<PanelProps['panel']['page']>,
  widget = 'url' in binding
    ? { mode: 'page', url: binding.url }
    : readWidgetManifest(binding.manifest)?.widget,
) {
  if (widget?.mode !== 'page') return
  if (new URL(widget.url).origin === window.location.origin)
    return {
      summary: 'Page shares Dashboard’s origin',
      remedy: 'Ask the board administrator to use a dedicated publisher origin.',
    }
  if (
    'url' in binding
      ? !approvedDisplay(binding)
      : !('pageApproved' in binding) || binding.pageApproved !== true
  )
    return {
      summary: 'Page approval unconfirmed',
      remedy: 'Ask the board administrator to check whether Dashboard approved this page release.',
    }
}

export function PublisherPagePanel(props: PanelProps) {
  const { panel } = props
  const binding = dashboardMode(props.prerelease).widgets === 'enabled' ? panel.page : undefined
  const widget = useMemo(() => binding && approvedDisplay(binding), [binding])
  const warning = binding && publisherPageWarning(binding)
  if (!binding || !widget || warning)
    return (
      <PanelFrame panel={panel} busy={false} error>
        <WidgetAlert>
          {warning ? `${warning.summary}. See Warnings` : 'Widget disabled'}
        </WidgetAlert>
      </PanelFrame>
    )
  return (
    <WidgetFrame
      {...props}
      key={JSON.stringify(widget)}
      widget={widget}
      data={null}
      title={`Display for ${panel.label ?? panel.id}`}
    >
      {(frame, failure) => (
        <PanelFrame panel={panel} busy={false} error={Boolean(failure)}>
          {failure ? <WidgetAlert>{failure}</WidgetAlert> : frame}
        </PanelFrame>
      )}
    </WidgetFrame>
  )
}

export function WidgetRequestPanel(props: PanelProps) {
  const binding =
    dashboardMode(props.prerelease).widgets === 'enabled' ? props.panel.request_widget : undefined
  const widget = useMemo(() => {
    if (!binding) return
    const manifest = readWidgetManifest(binding.manifest)
    return (
      manifest && {
        ...manifest.widget,
        imageBinding: manifest.images ? publicWidgetBinding(binding) : undefined,
        config: { resource: binding.resource },
      }
    )
  }, [binding])
  if (!binding || !props.requestContext)
    return (
      <PanelFrame panel={props.panel} busy={false} error>
        <WidgetAlert>Widget disabled</WidgetAlert>
      </PanelFrame>
    )
  if (!widget)
    return (
      <PanelFrame panel={props.panel} busy={false} error>
        <WidgetAlert>Invalid widget manifest</WidgetAlert>
      </PanelFrame>
    )
  const warning = publisherPageWarning(binding, widget)
  if (warning)
    return (
      <PanelFrame panel={props.panel} busy={false} error>
        <RequestDetails binding={binding} />
        <WidgetAlert>{`${warning.summary}. See Warnings`}</WidgetAlert>
      </PanelFrame>
    )
  return (
    <RequestSession
      {...props}
      widget={widget}
      binding={binding}
      context={props.requestContext}
      key={JSON.stringify([props.requestContext.env.board, publicWidgetBinding(binding)])}
    />
  )
}

function RequestDetails({ binding }: { binding: Binding }) {
  const id = useId()
  return (
    <>
      <button type="button" className={styles.notice} popoverTarget={id}>
        Details
      </button>
      <div id={id} className={styles.details} popover="auto">
        Source <strong>{new URL(binding.endpoint).host}</strong>
        <br />
        Resource <code>{binding.resource}</code>
        <p>
          Dashboard reports request failures and the age of the last response. The widget interprets
          the response.
        </p>
      </div>
    </>
  )
}

function RequestSession({
  binding,
  widget,
  context,
  ...props
}: PanelProps & { binding: Binding; widget: SessionWidget; context: Context }) {
  const { panel } = props
  const [last, setLast] = useState<number>()
  const [failed, setFailed] = useState(false)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000)
    return () => clearInterval(timer)
  }, [])
  const exchange = useCallback(
    async (body: string, signal: AbortSignal) => {
      const { env, auth } = context
      try {
        const response = await dashboardFetch(
          env,
          `${env.proxyPath}/widget/${encodeURIComponent(env.board)}/${encodeURIComponent(panel.id)}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            redirect: 'error',
            signal: AbortSignal.any([signal, AbortSignal.timeout(7500)]),
            body: JSON.stringify({ ...publicWidgetBinding(binding), body }),
          },
          globalThis.fetch,
          { accessToken: auth?.accessToken },
        )
        if (!response.ok) throw new Error()
        const reply = await response.json()
        if (reply?.state !== 'received' || !Object.hasOwn(reply, 'result')) throw new Error()
        if (!signal.aborted) {
          setFailed(false)
          setLast(Date.now())
        }
        return reply.result
      } catch {
        if (!signal.aborted) setFailed(true)
        throw new Error('Request failed')
      }
    },
    [context, binding, panel.id],
  )
  const stale = last !== undefined && now - last >= 120000
  return (
    <WidgetFrame
      {...props}
      widget={widget}
      exchange={exchange}
      data={null}
      title={`Widget for ${panel.label ?? panel.id}`}
    >
      {(frame, failure, loading) => (
        <PanelFrame panel={panel} busy={false} error={failed || stale || Boolean(failure)}>
          <div className={styles.evidence}>
            <div role="status" aria-label="Request status" className={styles.requestStatus}>
              {failed && <strong className={styles.failure}>⚠ Request failed</strong>}
              {stale && <strong className={styles.warning}>⚠ Exchange stale</strong>}
              {last === undefined && !failed && !failure && (
                <span className={styles.pending}>
                  {loading ? '… Loading widget' : '… No response yet'}
                </span>
              )}
              {last !== undefined && (
                <ObservedAt label="Response" value={new Date(last).toISOString()} />
              )}
            </div>
            <RequestDetails binding={binding} />
          </div>
          {failure ? <WidgetAlert>{failure}</WidgetAlert> : frame}
        </PanelFrame>
      )}
    </WidgetFrame>
  )
}
