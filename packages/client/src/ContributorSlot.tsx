import type { ContributorNames, PipelineStatus } from '@ze-great-dashboard/shared/browser'
import { useMemo } from 'react'
import type { PanelProps } from './panel-props.ts'
import { ReadingSlot } from './ReadingSlot.tsx'

function contributorNames(evidence: PipelineStatus['contributors']): ContributorNames | undefined {
  if (evidence?.state === 'complete')
    return { author: evidence.author, coAuthors: [...evidence.coAuthors] }
}

export function crewSession(
  signal: Pick<PipelineStatus, 'sourceRunId' | 'sourceCommit' | 'contributors'>,
) {
  const names = contributorNames(signal.contributors)
  if (names && signal.sourceRunId && signal.sourceCommit)
    return { run: signal.sourceRunId, commit: signal.sourceCommit, names }
}

export function ContributorSlot({
  evidence,
  ...props
}: PanelProps & { evidence: PipelineStatus['contributors'] }) {
  const names = useMemo(() => contributorNames(evidence), [evidence])

  if (!props.panel.contributors || !names) return null
  return <ReadingSlot {...props} data={names} label="Head commit contributors" />
}
