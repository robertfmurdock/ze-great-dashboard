import type { ContributorNames, PipelineStatus } from '@ze-great-dashboard/shared/browser'
import { useMemo } from 'react'
import type { PanelProps } from './panel-props.ts'
import { ReadingSlot } from './ReadingSlot.tsx'

export function ContributorSlot({
  evidence,
  ...props
}: PanelProps & { evidence: PipelineStatus['contributors'] }) {
  const names = useMemo<ContributorNames | undefined>(
    () =>
      evidence?.state === 'complete'
        ? { author: evidence.author, coAuthors: [...evidence.coAuthors] }
        : undefined,
    [evidence],
  )

  if (!props.panel.contributors || !names) return null
  return <ReadingSlot {...props} data={names} label="Head commit contributors" />
}
