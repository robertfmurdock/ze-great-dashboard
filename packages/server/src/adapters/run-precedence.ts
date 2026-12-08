import type { PipelineStatus } from '@ze-great-dashboard/shared'

/**
 * A queue deeper than this window hides every started run, and the panel then shows the newest run
 * as queued.
 */
export const RECENT_RUN_WINDOW = 10

/**
 * The one `pipeline-status` selection rule: the newest started run is displayed, running or
 * finished, so runs waiting behind it can neither displace a running build nor hide its result.
 */
export function displayedRun<Run>(
  newestFirst: readonly Run[],
  status: (run: Run) => PipelineStatus['status'],
): Run | undefined {
  return newestFirst.find((run) => status(run) !== 'queued') ?? newestFirst[0]
}

export function disclosedRunStart(
  status: PipelineStatus['status'],
  startedAt: string | undefined,
): Pick<PipelineStatus, 'runStartedAt'> {
  return status !== 'queued' && startedAt ? { runStartedAt: startedAt } : {}
}
