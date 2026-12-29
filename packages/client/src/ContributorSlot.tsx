import {
  type BuildTransfer,
  type CommitReading,
  includesContributorNames,
  type PipelineStatus,
  readingDetail,
} from '@ze-great-dashboard/shared/browser'
import { useMemo } from 'react'
import type { PanelProps } from './panel-props.ts'
import { ReadingSlot } from './ReadingSlot.tsx'

type CommitSignal = Pick<PipelineStatus, 'sourceRunId' | 'sourceCommit' | 'contributors'>

function commitReading(
  signal: CommitSignal,
  selection: BuildTransfer,
  contributors: boolean | undefined,
): CommitReading | undefined {
  if (includesContributorNames(selection) && !contributors) return
  const fields = selection === 'contributors-v1' ? ['author', 'coAuthors'] : selection
  const data: CommitReading = {}
  if (fields.includes('headSha') && signal.sourceCommit) data.headSha = signal.sourceCommit
  if (signal.contributors?.state === 'complete') {
    if (fields.includes('author')) data.author = signal.contributors.author
    if (fields.includes('coAuthors')) data.coAuthors = [...signal.contributors.coAuthors]
  }
  return Object.keys(data).length ? data : undefined
}

export function transferSession(
  signal: CommitSignal,
  selection: BuildTransfer,
  contributors: boolean | undefined,
) {
  const data = commitReading(signal, selection, contributors)
  if (data && signal.sourceRunId && (signal.sourceCommit || selection !== 'contributors-v1'))
    return { run: signal.sourceRunId, commit: signal.sourceCommit, data, selection }
}

export function ContributorSlot({ signal, ...props }: PanelProps & { signal: CommitSignal }) {
  const reading = readingDetail(props.panel)?.reading
  const selection =
    props.panel.contributors_widget || reading === 'contributors'
      ? 'contributors-v1'
      : Array.isArray(reading)
        ? reading
        : undefined
  const data = useMemo(
    () => selection && commitReading(signal, selection, props.panel.contributors),
    [signal, selection, props.panel.contributors],
  )
  if (!data) return null
  return (
    <ReadingSlot
      {...props}
      data={data}
      label={selection === 'contributors-v1' ? 'Head commit contributors' : 'Head commit fields'}
    />
  )
}
