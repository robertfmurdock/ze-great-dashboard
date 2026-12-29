import {
  approvedDisplay,
  type BuildTransfer,
  type CommitReading,
  dashboardMode,
  publicWidgetBinding,
  readWidgetManifest,
  type SessionWidget,
} from '@ze-great-dashboard/shared/browser'
import { useCallback, useId, useMemo, useState } from 'react'
import { commitFields } from './commit-fields.ts'
import { PanelFrame } from './PanelFrame.tsx'
import type { PanelProps } from './panel-props.ts'
import styles from './RemotePanel.module.css'
import { WidgetAlert, WidgetFrame } from './RemotePanel.tsx'
import { AgeLabel, formatAge, formatCompactAge } from './TimeAge.tsx'
import { useElapsedTime } from './useElapsedTime.ts'
import { requestWidget, type Watch } from './widget-reads.ts'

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

export function useRequestWidget(binding?: Binding, approved?: string) {
  return useMemo(() => {
    if (!binding) return
    const manifest = readWidgetManifest(binding.manifest)
    return (
      manifest && {
        ...manifest.widget,
        imageBinding: manifest.images ? { ...publicWidgetBinding(binding), approved } : undefined,
        config: { resource: binding.resource },
      }
    )
  }, [binding, approved])
}

export function WidgetRequestPanel(props: PanelProps) {
  const binding =
    dashboardMode(props.prerelease).widgets === 'enabled' ? props.panel.request_widget : undefined
  const widget = useRequestWidget(binding)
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

function RequestDetails({
  compactDetail,
  binding,
  selection,
  declaresImages,
  mixed,
}: {
  compactDetail?: React.ReactNode
  binding: Binding
  selection?: BuildTransfer | undefined
  declaresImages?: boolean
  mixed?: boolean
}) {
  const id = useId()
  return (
    <>
      <button type="button" className={styles.notice} popoverTarget={id}>
        Details
      </button>
      <div id={id} className={styles.details} popover="auto">
        {compactDetail}
        Source <strong>{new URL(binding.endpoint).host}</strong>
        <br />
        Resource <code>{binding.resource}</code>
        {selection && (
          <p>
            {selection === 'contributors-v1'
              ? 'Head commit names (author and co-authors) go to this module.'
              : `This module can receive ${commitFields(selection)} when available.`}{' '}
            It can forward this data to the endpoint and read its full JSON reply.
            {declaresImages && ' If approved, image URLs can send both to each image provider.'}
          </p>
        )}
        <p>
          Dashboard reports request failures and the age of the last response. The widget interprets
          the response.
        </p>
        {mixed && (
          <p>
            Request tracks one-shot calls. Shared tracks scheduled reads. Each age measures time
            since its last successful response.
          </p>
        )}
      </div>
    </>
  )
}

type Exchange = { failed: boolean; last?: number | undefined }
const pending: Exchange = { failed: false }
const failedExchange = (previous: Exchange | undefined): Exchange => ({
  failed: true,
  last: previous?.last,
})

function useExchangeStatus() {
  const [state, setState] = useState<Exchange>()
  const age = useElapsedTime(state?.last ?? Number.NaN, 'exchange')
  return { state, setState, age, stale: age >= 120_000 }
}

function ExchangeBadge({
  label,
  status: { state, age, stale },
}: {
  label: string
  status: ReturnType<typeof useExchangeStatus>
}) {
  const failed = state?.failed
  const last = state?.last
  const description = last === undefined ? undefined : `Last successful response ${formatAge(age)}`
  return (
    <span className={failed ? styles.failure : stale ? styles.warning : styles.exchange}>
      {failed || stale ? '⚠' : last !== undefined ? '◷' : '…'} {label}
      {failed && ' failed'}
      {stale && (failed ? ' · stale' : ' stale')}{' '}
      {last !== undefined ? (
        <time
          dateTime={new Date(last).toISOString()}
          title={description}
          aria-description={description}
        >
          {formatCompactAge(age)}
        </time>
      ) : (
        !failed && 'waiting'
      )}
    </span>
  )
}

function compactExchange(
  request: ReturnType<typeof useExchangeStatus>,
  shared: ReturnType<typeof useExchangeStatus>,
) {
  const exchanges = [request, shared].filter((exchange) => exchange.state)
  if (exchanges.some((exchange) => exchange.state?.failed)) return '⚠ Failed'
  if (exchanges.some((exchange) => exchange.stale)) return '⚠ Stale'
  if (!exchanges.length || exchanges.some((exchange) => exchange.state?.last === undefined))
    return '… Waiting'
  return `◷ ${formatCompactAge(Math.max(...exchanges.map((exchange) => exchange.age)))}`
}

export function RequestSession({
  compact,
  label,
  transfer,
  binding,
  widget,
  context,
  ...props
}: PanelProps & {
  compact?: boolean
  binding: Binding
  widget: SessionWidget
  context: Context
  label?: string
  transfer?: { approval: string; data: CommitReading; selection: BuildTransfer } | undefined
}) {
  const { panel } = props
  // The parent replaces this session for a new run, commit, approval or ordered name list.
  const [data] = useState(() => transfer?.data ?? null)
  const approval = transfer?.approval
  const request = useExchangeStatus()
  const shared = useExchangeStatus()
  const { setState: setRequest } = request
  const { setState: setShared } = shared
  const exchange = useCallback(
    async (body: string, signal: AbortSignal) => {
      setRequest((previous) => previous ?? pending)
      try {
        const result = await requestWidget(context, panel, binding, body, signal, {
          transfer: approval,
        })
        if (!signal.aborted) setRequest({ failed: false, last: Date.now() })
        return result
      } catch {
        if (!signal.aborted) setRequest(failedExchange)
        throw new Error('Request failed')
      }
    },
    [context, binding, panel, approval, setRequest],
  )
  const watch = useMemo<Watch | undefined>(() => {
    const subscribe = context.reads?.(panel, binding, approval)
    if (!subscribe) return
    return (body, receive) => {
      setShared(pending)
      const stop = subscribe(body, (value) => {
        setShared(value.state === 'error' ? failedExchange : { failed: false, last: Date.now() })
        receive(value)
      })
      return () => {
        stop()
        setShared(undefined)
      }
    }
  }, [context, binding, panel, approval, setShared])
  const { age, stale, state } = shared.state ? shared : request
  const { last, failed } = state ?? pending
  const waiting = shared.state && !failed && last === undefined
  const mixed = Boolean(request.state && shared.state)
  const error = request.state?.failed || request.stale || shared.state?.failed || shared.stale
  return (
    <WidgetFrame
      {...props}
      widget={widget}
      exchange={exchange}
      watch={watch}
      data={data}
      title={label ?? `Widget for ${panel.label ?? panel.id}`}
    >
      {(frame, failure, loading) => {
        const exchangeStatus = (
          <div role="status" aria-label="Request status" className={styles.requestStatus}>
            {mixed ? (
              <div className={styles.exchanges}>
                <ExchangeBadge label="Request" status={request} />
                <ExchangeBadge label="Shared" status={shared} />
              </div>
            ) : (
              <>
                {failed && <strong className={styles.failure}>⚠ Request failed</strong>}
                {stale && <strong className={styles.warning}>⚠ Exchange stale</strong>}
                {waiting && !failure && (
                  <span className={styles.pending}>… Waiting for shared read</span>
                )}
                {!waiting && last === undefined && !failed && !failure && (
                  <span className={styles.pending}>
                    {loading ? '… Loading widget' : '… No response yet'}
                  </span>
                )}
                {last !== undefined && <AgeLabel label="Response" timestamp={last} age={age} />}
              </>
            )}
          </div>
        )
        const content = (
          <>
            <div className={styles.evidence}>
              {label && <strong title={label}>{label}</strong>}
              {compact ? (
                <span className={styles.compactState} role="status" aria-label="Widget exchange">
                  {failure ? '⚠ Failed' : compactExchange(request, shared)}
                </span>
              ) : (
                exchangeStatus
              )}
              <RequestDetails
                compactDetail={
                  compact && (
                    <>
                      <strong>{label}</strong>
                      {exchangeStatus}
                    </>
                  )
                }
                binding={binding}
                selection={transfer?.selection}
                declaresImages={Boolean(widget.imageBinding)}
                mixed={mixed}
              />
            </div>
            {failure ? <WidgetAlert>{failure}</WidgetAlert> : frame}
          </>
        )
        return label ? (
          content
        ) : (
          <PanelFrame panel={panel} busy={false} error={error || Boolean(failure)}>
            {content}
          </PanelFrame>
        )
      }}
    </WidgetFrame>
  )
}
