import type { Panel } from './board-config.ts'
import type { ContributorNames } from './envelope.ts'

export type CheckProgress = { completed: number; total: number }
export type DetailReading = ContributorNames | CheckProgress

export function hasReadingWidget(panel: Panel) {
  return Boolean(panel.widget || panel.contributors_widget || panel.detail_widget)
}
