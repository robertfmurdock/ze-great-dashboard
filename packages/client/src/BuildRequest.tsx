import { publicWidgetBinding, type requestDetail } from '@ze-great-dashboard/shared/browser'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  type DetailPlacement,
  fitBuildDetail,
  observeBuildDetail,
  restoreBuildFocus,
} from './build-detail.ts'
import type { transferSession } from './ContributorSlot.tsx'
import type { PanelProps } from './panel-props.ts'
import styles from './RemotePanel.module.css'
import { WidgetAlert } from './RemotePanel.tsx'
import { requestApproval } from './useWidgetReadings.ts'
import { RequestSession, useRequestWidget } from './WidgetRequestPanel.tsx'

export function BuildRequest(
  props: PanelProps & {
    detail: NonNullable<ReturnType<typeof requestDetail>>
    transfer: ReturnType<typeof transferSession>
  },
) {
  const {
    panel,
    transfer,
    requestContext,
    reportWidgetEvidence,
    detail: { label, request },
  } = props
  const approved = requestApproval(props.detail)
  const widget = useRequestWidget(request, approved)
  const slot = useRef<HTMLDivElement>(null)
  const minimum = useRef<HTMLDivElement>(null)
  const [placement, setPlacement] = useState<DetailPlacement>()
  const fits = placement === 'full' || placement === 'compact'
  useLayoutEffect(() => {
    const area = slot.current
    return () => {
      if (area) restoreBuildFocus(area)
    }
  }, [])
  useLayoutEffect(() => {
    const area = slot.current
    const required = minimum.current
    if (!area || !required) return
    const enoughSpace = () =>
      area.clientHeight >= required.offsetHeight && area.clientWidth >= required.offsetWidth
    const beside = panel.detail_placement === 'beside-status'
    const compact = Boolean(transfer && approved && panel.contributor_display === 'status')
    const measure = () => {
      const next = beside
        ? fitBuildDetail(area, enoughSpace, compact)
        : enoughSpace()
          ? 'full'
          : 'too-small'
      if (next === 'too-small') restoreBuildFocus(area)
      setPlacement(next)
    }
    return observeBuildDetail(area, beside, measure, required)
  })
  useEffect(() => {
    if (placement === 'too-small') return reportWidgetEvidence?.(panel, { state: 'too-small' })
  }, [placement, reportWidgetEvidence, panel])
  return (
    <div ref={slot} className={styles.buildRequest}>
      <div ref={minimum} className={styles.minimum} />
      {placement === 'too-small' && (
        <span className={styles.tooSmall}>⚠ {label} needs more space · See Warnings</span>
      )}
      {fits &&
        (!approved ? (
          <WidgetAlert>Widget not approved for this panel</WidgetAlert>
        ) : widget && widget.mode !== 'page' && requestContext ? (
          <RequestSession
            {...props}
            compact={placement === 'compact'}
            widget={widget}
            label={label}
            transfer={
              transfer && { approval: approved, data: transfer.data, selection: transfer.selection }
            }
            binding={request}
            context={requestContext}
            key={JSON.stringify([
              requestContext.env.board,
              publicWidgetBinding(request),
              approved,
              transfer,
            ])}
          />
        ) : (
          <WidgetAlert>Request widget unavailable</WidgetAlert>
        ))}
    </div>
  )
}
