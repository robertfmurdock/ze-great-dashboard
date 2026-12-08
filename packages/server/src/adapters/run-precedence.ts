import type { PipelineStatus } from '@ze-great-dashboard/shared'

/**
 * How many recent runs a provider lists so queued runs cannot hide the running run ahead of them.
 * A deeper queue than this pushes the running run out of the window; the panel then shows the
 * newest run as queued, which is true of the source but loses the active run.
 */
export const RECENT_RUN_WINDOW = 10

/**
 * The one `pipeline-status` selection rule, shared by every CI adapter. Given runs newest first, the
 * newest started run stays on the panel while it is still running, so a run waiting behind it (a
 * concurrency group, a busy agent pool) cannot displace it. Otherwise the newest run is displayed,
 * which discloses a waiting run as queued.
 */
export function displayedRun<Run>(
  newestFirst: readonly Run[],
  status: (run: Run) => PipelineStatus['status'],
): Run | undefined {
  const newestStarted = newestFirst.find((run) => status(run) !== 'queued')
  if (newestStarted && status(newestStarted) === 'running') return newestStarted
  return newestFirst[0]
}

/** A queued run has not begun, so it discloses no start for the client's elapsed timer. */
export function disclosedRunStart(
  status: PipelineStatus['status'],
  startedAt: string | undefined,
): Pick<PipelineStatus, 'runStartedAt'> {
  return status !== 'queued' && startedAt ? { runStartedAt: startedAt } : {}
}
