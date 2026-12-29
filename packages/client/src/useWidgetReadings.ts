import {
  type Envelope,
  hasReadingWidget,
  type Panel,
  requestDetail,
} from '@ze-great-dashboard/shared/browser'
import { useCallback, useState } from 'react'

export function needsReadingApproval(panel: Panel) {
  return hasReadingWidget(panel) || Boolean(requestDetail(panel)?.transfer)
}

export function requestApproval(detail: ReturnType<typeof requestDetail>) {
  return detail && 'approved' in detail && typeof detail.approved === 'string' && detail.approved
    ? detail.approved
    : undefined
}

function readingBinding(panel: Panel) {
  const detail = requestDetail(panel)
  if (detail?.transfer) return requestApproval(detail)
  const binding = panel.readingBinding
  return typeof binding === 'string' && binding.length > 0 ? binding : undefined
}

export function useWidgetReadings(signals: Record<string, Envelope | undefined>) {
  const [readings, setReadings] = useState(() => new Map<Panel, Envelope | null>())
  const resetReadings = useCallback(() => setReadings(new Map()), [])

  function readingAllowed(panel: Panel) {
    // Before the first poll a board grant permits startup. An explicit null revokes
    // it even when there is no reading. Panel IDs can survive a board replacement.
    return readingBinding(panel) !== undefined && readings.get(panel) === signals[panel.id]
  }

  const checkReading = useCallback((panel: Panel, headers: Headers) => {
    if (!needsReadingApproval(panel)) return
    const binding = readingBinding(panel)
    const header = requestDetail(panel)?.transfer ? 'x-dashboard-transfer' : 'x-dashboard-reading'
    if (!binding || headers.get(header) !== binding) {
      // Revoke before parsing. A failed response can leave the old signal on screen.
      setReadings((previous) => new Map(previous).set(panel, null))
      return
    }

    return ({ source, host }: { source: Envelope; host: Envelope }) => {
      // Whole widgets receive only the source. Detail blocks project approved fields from the host.
      const displayed = panel.widget ? source : host
      setReadings((previous) => new Map(previous).set(panel, displayed))
      return displayed
    }
  }, [])

  return { readingAllowed, checkReading, resetReadings }
}
