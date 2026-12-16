import type { Panel } from '@ze-great-dashboard/shared/browser'
import { useCallback, useState } from 'react'
import type { WidgetFailure } from './widget-session.ts'

// Key by the mounted panel object. A replacement board can reuse its IDs.
export function useWidgetFailures() {
  const [failures, setFailures] = useState(() => new Map<Panel, WidgetFailure>())
  const reportFailure = useCallback((panel: Panel, reason: WidgetFailure) => {
    setFailures((previous) => new Map(previous).set(panel, reason))
    return () =>
      setFailures((previous) => {
        const remaining = new Map(previous)
        remaining.delete(panel)
        return remaining
      })
  }, [])
  return { failures, reportFailure }
}
