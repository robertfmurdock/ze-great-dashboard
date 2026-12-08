import type { PipelineStatus } from '@ze-great-dashboard/shared'

/**
 * How many recent runs a provider lists so queued runs cannot hide the newest started run behind
 * them. A deeper queue than this pushes every started run out of the window; the panel then shows
 * the newest run as queued, which is true of the source but loses the started run.
 */
export const RECENT_RUN_WINDOW = 10

/**
 * The one `pipeline-status` selection rule, shared by every CI adapter: given runs newest first, the
 * newest started run is displayed, running or finished. Runs waiting behind it (a concurrency
 * group, a busy agent pool) cannot displace a running build or hide a finished result. A queued run
 * is displayed only when no run in the window has started.
 */
export function displayedRun<Run>(
  newestFirst: readonly Run[],
  status: (run: Run) => PipelineStatus['status'],
): Run | undefined {
  return newestFirst.find((run) => status(run) !== 'queued') ?? newestFirst[0]
}

/** A queued run has not begun, so it discloses no start for the client's elapsed timer. */
export function disclosedRunStart(
  status: PipelineStatus['status'],
  startedAt: string | undefined,
): Pick<PipelineStatus, 'runStartedAt'> {
  return status !== 'queued' && startedAt ? { runStartedAt: startedAt } : {}
}
