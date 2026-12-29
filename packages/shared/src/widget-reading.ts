import { z } from 'zod'
import type { Panel } from './board-config.ts'
import type { ContributorNames } from './envelope.ts'

export type CheckProgress = { completed: number; total: number }
export type CommitReading = Partial<ContributorNames & { headSha: string }>
export type DetailReading = CommitReading | CheckProgress

const fields = ['headSha', 'author', 'coAuthors'] as const
export const buildFieldsSchema = z
  .array(z.enum(fields))
  .min(1)
  .max(fields.length)
  .refine((keys) => new Set(keys).size === keys.length, 'Choose each build field only once')
  .overwrite((keys) => fields.filter((field) => keys.includes(field)))
  .meta({ uniqueItems: true })

export const buildReadingSchema = z.union([
  z.enum(['contributors', 'check-progress']),
  buildFieldsSchema,
])
export const buildTransferSchema = z.union([z.literal('contributors-v1'), buildFieldsSchema])
export type BuildTransfer = z.infer<typeof buildTransferSchema>

export function includesContributorNames(
  selection: BuildTransfer | z.infer<typeof buildReadingSchema>,
) {
  return Array.isArray(selection)
    ? selection.includes('author') || selection.includes('coAuthors')
    : selection === 'contributors' || selection === 'contributors-v1'
}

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
