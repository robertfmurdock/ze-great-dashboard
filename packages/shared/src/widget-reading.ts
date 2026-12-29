import type { Panel } from './board-config.ts'
import type { ContributorNames } from './envelope.ts'

export type CheckProgress = { completed: number; total: number }
export type DetailReading = ContributorNames | CheckProgress

export function readingDetail(panel: Panel) {
  const detail = panel.detail_widget
  return detail && typeof detail === 'object' && !('request' in detail) && 'reading' in detail
    ? detail
    : undefined
}

export function requestDetail(panel: Panel) {
  const detail = panel.detail_widget
  return detail && typeof detail === 'object' && !('reading' in detail) && 'request' in detail
    ? detail
    : undefined
}

export function hasReadingWidget(panel: Panel) {
  return Boolean(panel.widget || panel.contributors_widget || readingDetail(panel))
}
