import {
  dashboardMode,
  publicWidgetBinding,
  readDisplayManifest,
  readWidgetManifest,
  type SessionWidget,
} from '@ze-great-dashboard/shared/browser'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { dashboardFetch } from './dashboard-fetch.ts'
import { PanelFrame } from './PanelFrame.tsx'
import type { PanelProps } from './panel-props.ts'
import styles from './RemotePanel.module.css'
import { WidgetFrame } from './RemotePanel.tsx'
import { ObservedAt } from './TimeAge.tsx'

type Binding = NonNullable<PanelProps['panel']['request_widget']>
type Context = NonNullable<PanelProps['requestContext']>

export function publisherPageWarning(
  binding: Binding | NonNullable<PanelProps['panel']['page']>,
  widget = ('resource' in binding ? readWidgetManifest : readDisplayManifest)(
    binding.manifest,
  )?.widget,
) {
  if (widget?.mode !== 'page') return
  if (new URL(widget.url).origin === window.location.origin)
    return {
      summary: 'Page shares Dashboard’s origin',
      remedy: 'Ask the board administrator to use a dedicated publisher origin.',
    }
  if (!('pageApproved' in binding) || binding.pageApproved !== true)
    return {
      summary: 'Page approval unconfirmed',
      remedy: 'Ask the board administrator to check whether Dashboard approved this page release.',
    }
}

export function PublisherPagePanel(props: PanelProps) {
  const { panel } = props
  const binding = dashboardMode(props.prerelease).widgets === 'enabled' ? panel.page : undefined
  const widget = useMemo(() => binding && readDisplayManifest(binding.manifest)?.widget, [binding])
  const warning = binding && publisherPageWarning(binding, widget)
  if (!binding || !widget || warning)
    return (
      <PanelFrame panel={panel} busy={false} error>
        <strong role="alert">
          ⚠{' '}
          {warning
            ? `${warning.summary}. See Warnings`
            : binding
              ? 'Invalid display manifest'
              : 'Widget disabled'}
        </strong>
      </PanelFrame>
    )
  return (
    <WidgetFrame
      {...props}
      key={binding.integrity}
      widget={widget}
      data={null}
      title={`Display for ${panel.label ?? panel.id}`}
    >
      {(frame, failure) => (
        <PanelFrame panel={panel} busy={false} error={Boolean(failure)}>
          {failure ? <strong role="alert">⚠ {failure}</strong> : frame}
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
        <strong role="alert">⚠ Widget disabled</strong>
      </PanelFrame>
    )
  if (!widget)
    return (
      <PanelFrame panel={props.panel} busy={false} error>
        <strong role="alert">⚠ Invalid widget manifest</strong>
      </PanelFrame>
    )
  const warning = publisherPageWarning(binding, widget)
  if (warning)
    return (
      <PanelFrame panel={props.panel} busy={false} error>
        <strong role="alert">⚠ {warning.summary}. See Warnings</strong>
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
      {(frame, failure) => (
        <PanelFrame panel={panel} busy={false} error={failed || stale || Boolean(failure)}>
          <div className={styles.evidence} aria-live="polite">
            <strong>
              {new URL(binding.endpoint).host} · {binding.resource}
            </strong>
            {failed && <strong>⚠ Request failed</strong>}
            {stale && <strong>⚠ Exchange stale</strong>}
            {last === undefined ? (
              <span>… No response yet</span>
            ) : (
              <ObservedAt label="Response" value={new Date(last).toISOString()} />
            )}
            <span>◇ Widget interpretation</span>
          </div>
          {failure ? <strong role="alert">⚠ {failure}</strong> : frame}
        </PanelFrame>
      )}
    </WidgetFrame>
  )
}
