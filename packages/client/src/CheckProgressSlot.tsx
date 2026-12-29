import type { CheckProgress, PipelineStatus } from '@ze-great-dashboard/shared/browser'
import { useMemo } from 'react'
import type { PanelProps } from './panel-props.ts'
import { ReadingSlot } from './ReadingSlot.tsx'

export function CheckProgressSlot({ signal, ...props }: PanelProps & { signal: PipelineStatus }) {
  const names = props.panel.github_checks?.names
  const counts = useMemo(() => checkProgress(signal, names), [signal, names])
  if (!counts) return null
  return <ReadingSlot {...props} data={counts} label="Check progress" />
}

// Decide from the original observation, before the native panel defers missing-check warnings.
export function checkProgress(
  signal: Pick<PipelineStatus, 'githubChecks' | 'sourceCommit'>,
  names: string[] | undefined,
): CheckProgress | undefined {
  const evidence = signal.githubChecks
  const commit = signal.sourceCommit?.toLowerCase()
  if (
    !names?.length ||
    !commit ||
    evidence?.state !== 'ok' ||
    evidence.commit.toLowerCase() !== commit ||
    evidence.ambiguousWorkflowRuns ||
    evidence.moreRunsReported ||
    evidence.missingNames.length
  )
    return
  const remaining = new Set(names)
  if (remaining.size !== names.length) return
  let completed = 0
  for (const check of evidence.checks) {
    if (check.commit.toLowerCase() !== commit || !remaining.delete(check.name)) return
    if (check.status === 'completed') completed++
  }
  if (remaining.size) return
  return { completed, total: names.length }
}
