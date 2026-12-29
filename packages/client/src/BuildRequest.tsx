import { publicWidgetBinding, type requestDetail } from '@ze-great-dashboard/shared/browser'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { crewSession } from './ContributorSlot.tsx'
import type { PanelProps } from './panel-props.ts'
import styles from './RemotePanel.module.css'
import { WidgetAlert } from './RemotePanel.tsx'
import { requestApproval } from './useWidgetReadings.ts'
import { RequestSession, useRequestWidget } from './WidgetRequestPanel.tsx'

export function BuildRequest(
  props: PanelProps & {
    detail: NonNullable<ReturnType<typeof requestDetail>>
    crew: ReturnType<typeof crewSession>
  },
) {
  const {
    panel,
    crew,
    requestContext,
    reportWidgetEvidence,
    detail: { label, request },
  } = props
  const approved = requestApproval(props.detail)
  const widget = useRequestWidget(request, approved)
  const slot = useRef<HTMLDivElement>(null)
  const minimum = useRef<HTMLDivElement>(null)
  const [fits, setFits] = useState<boolean>()
  useLayoutEffect(() => {
    const area = slot.current
    const required = minimum.current
    if (!area || !required) return
    const restoreFocus = () => {
      if (area.contains(document.activeElement)) {
        const host = area.closest('section')
        const target = host?.querySelector<HTMLElement>('[data-panel-action=source]') ?? host
        target?.focus()
      }
    }
    const measure = () => {
      const enough =
        area.clientHeight >= required.offsetHeight && area.clientWidth >= required.offsetWidth
      if (!enough) restoreFocus()
      setFits(enough)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(area)
    observer.observe(required)
    measure()
    return () => {
      observer.disconnect()
      restoreFocus()
    }
  }, [])
  useEffect(() => {
    if (fits === false) return reportWidgetEvidence?.(panel, { state: 'too-small' })
  }, [fits, reportWidgetEvidence, panel])
  return (
    <div ref={slot} className={styles.buildRequest}>
      <div ref={minimum} className={styles.minimum} />
      {fits === false && (
        <span className={styles.tooSmall}>⚠ {label} needs more space · See Warnings</span>
      )}
      {fits &&
        (!approved ? (
          <WidgetAlert>Widget not approved for this panel</WidgetAlert>
        ) : widget &&
          widget.mode !== 'page' &&
          (!crew || !widget.imageBinding) &&
          requestContext ? (
          <RequestSession
            {...props}
            widget={widget}
            label={label}
            transfer={crew && { approval: approved, names: crew.names }}
            binding={request}
            context={requestContext}
            key={JSON.stringify([
              requestContext.env.board,
              publicWidgetBinding(request),
              approved,
              crew,
            ])}
          />
        ) : (
          <WidgetAlert>Request widget unavailable</WidgetAlert>
        ))}
    </div>
  )
}
