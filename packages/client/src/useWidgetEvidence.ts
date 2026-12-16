import type { Panel } from '@ze-great-dashboard/shared/browser'
import { useCallback, useState } from 'react'
import type { WidgetEvidence } from './widget-session.ts'

// Key by the mounted panel object. A replacement board can reuse its IDs.
export function useWidgetEvidence() {
  const [evidence, setEvidence] = useState(() => new Map<Panel, WidgetEvidence>())
  const reportEvidence = useCallback((panel: Panel, observation: WidgetEvidence) => {
    setEvidence((previous) => new Map(previous).set(panel, observation))
    return () =>
      setEvidence((previous) => {
        const remaining = new Map(previous)
        remaining.delete(panel)
        return remaining
      })
  }, [])
  return { evidence, reportEvidence }
}
