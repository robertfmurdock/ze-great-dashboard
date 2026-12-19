import type { Envelope, Panel } from '@ze-great-dashboard/shared/browser'
import { useCallback, useState } from 'react'

function readingBinding(panel: Panel) {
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
    if (!panel.widget && !panel.contributors_widget) return
    const binding = readingBinding(panel)
    if (!binding || headers.get('x-dashboard-reading') !== binding) {
      // Revoke before parsing. A failed response can leave the old signal on screen.
      setReadings((previous) => new Map(previous).set(panel, null))
      return
    }

    return ({ source, host }: { source: Envelope; host: Envelope }) => {
      // Whole widgets receive only the source. Contributor slots run inside the
      // built-in host, which projects names from its own presentation.
      const displayed = panel.widget ? source : host
      setReadings((previous) => new Map(previous).set(panel, displayed))
      return displayed
    }
  }, [])

  return { readingAllowed, checkReading, resetReadings }
}
