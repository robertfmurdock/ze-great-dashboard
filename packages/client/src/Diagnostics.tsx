import { useState, useSyncExternalStore } from 'react'
import styles from './Diagnostics.module.css'
import type { BrowserDiagnosticStore } from './diagnostics.ts'
import { summarizeDiagnostics } from './diagnostics-summary.ts'
import type { UpdateActivitySnapshot } from './update-activity.ts'

export function Diagnostics({
  log,
  updateActivity,
}: {
  log: BrowserDiagnosticStore
  updateActivity?: () => UpdateActivitySnapshot
}) {
  const [open, setOpen] = useState(false)
  const { events, retention, githubConsistencyIncidents } = useSyncExternalStore(
    log.subscribe,
    log.snapshot,
    log.snapshot,
  )
  const incidentCount = githubConsistencyIncidents.length
  const summary = open ? summarizeDiagnostics(events, retention, incidentCount) : undefined
  const download = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          log.export(updateActivity ? { updateActivity: updateActivity() } : {}),
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    )
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `dashboard-diagnostics-${new Date().toISOString().replaceAll(':', '-')}.json`
    link.click()
    URL.revokeObjectURL(url)
  }
  const clear = () => {
    if (!window.confirm('Clear this browser’s retained dashboard diagnostics?')) return
    log.clear()
  }

  return (
    <section className={styles.diagnostics}>
      <button
        className={styles.button}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Diagnostics ({events.length}){incidentCount > 0 && ` · GitHub consistency ${incidentCount}`}
      </button>
      {summary && (
        <div className={styles.area}>
          <p>
            Client {log.clientVersion()} · assets {log.assetPath()}
          </p>
          <p>
            {summary.retained.eventCount} retained browser-local events across{' '}
            {summary.retained.sessionCount} session{summary.retained.sessionCount === 1 ? '' : 's'}
            {summary.retained.firstEventAt && summary.retained.lastEventAt
              ? ` (${formatWindow(summary.retained.firstEventAt, summary.retained.lastEventAt)})`
              : ''}
            . They are never uploaded.
          </p>
          {summary.retained.evidenceMayBeIncomplete && (
            <p className={styles.warning} role="alert">
              Earlier evidence was pruned: {summary.retained.retention.eventsPrunedByCount} at the
              2,000-event cap and {summary.retained.retention.eventsPrunedByAge} by the 7-day age
              limit. “No failures” applies only to the retained window.
            </p>
          )}
          <p>
            Update failures: {summary.failures.clientUpdate}; board fetch failures:{' '}
            {summary.failures.boardFetch}.
          </p>
          {incidentCount > 0 && (
            <p className={styles.warning} role="alert">
              GitHub API consistency incidents: {incidentCount}. A response older than the last
              accepted run was rejected; download diagnostics to report it.
            </p>
          )}
          {summary.panels.length > 0 && (
            <div className={styles.panels}>
              {summary.panels.map((panel) => (
                <p key={panel.panelId}>
                  <strong>{panel.panelId}</strong> — {panel.requests} requests
                  {Object.keys(panel.httpStatuses).length
                    ? `; HTTP ${Object.entries(panel.httpStatuses)
                        .map(([status, count]) => `${status}×${count}`)
                        .join(', ')}`
                    : ''}
                  ; parse/network failures {panel.parseFailures}/{panel.networkFailures}; visible
                  changes {panel.visibleStateChanges}; latest{' '}
                  {panel.latestRendered
                    ? `${panel.latestRendered.state}${panel.latestRendered.status ? `/${panel.latestRendered.status}` : ''}`
                    : 'not rendered'}
                  .
                  {panel.latestFailedObservation && (
                    <>
                      {' '}
                      Failure: {panel.latestFailedObservation.reason}. Support reference:{' '}
                      <code>
                        {panel.latestFailedObservation.supportReference ?? 'not provided'}
                      </code>
                      .
                    </>
                  )}
                </p>
              ))}
            </div>
          )}
          <div className={styles.actions}>
            <button className={styles.button} type="button" onClick={download}>
              Download
            </button>
            <button className={styles.button} type="button" onClick={clear}>
              Clear
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function formatWindow(first: string, last: string) {
  return first === last ? first : `${first} to ${last}`
}
