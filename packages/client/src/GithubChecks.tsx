import type { PipelineStatus } from '@ze-great-dashboard/shared/browser'
import styles from './GithubChecks.module.css'
import { PanelHint } from './PanelFrame.tsx'
import { ObservedAt } from './TimeAge.tsx'

export function GithubChecks({
  evidence,
  progress,
}: {
  progress?: string[] | undefined
  evidence: NonNullable<PipelineStatus['githubChecks']>
}) {
  if (evidence.state === 'error')
    return <PanelHint>⚠ Checks unavailable: {evidence.error.message}</PanelHint>
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: The named scroll region must be keyboard scrollable.
    <section aria-label="GitHub checks" className={styles.checks} tabIndex={0}>
      <PanelHint>Checks for commit {evidence.commit.slice(0, 7)}</PanelHint>
      {evidence.ambiguousWorkflowRuns && (
        <details>
          <summary>⚠ Check-to-run association is unclear</summary>
          <p>Multiple workflow runs share this commit; checks may belong to another run.</p>
        </details>
      )}
      {evidence.missingNames.map((name) => (
        <PanelHint key={name}>⚠ Check not found: {name}</PanelHint>
      ))}
      {evidence.checks.map((check) => {
        const active = ['queued', 'in_progress', 'waiting', 'pending', 'requested'].includes(
          check.status,
        )
        const state = check.status === 'completed' ? (check.conclusion ?? 'unknown') : check.status
        const glyph = active
          ? '◌'
          : check.status === 'completed' && state === 'success'
            ? '✓'
            : check.status === 'completed' &&
                (state === 'failure' || state === 'timed_out' || state === 'action_required')
              ? '✕'
              : '⚠'
        const featured =
          check.status === 'in_progress' && progress?.includes(check.name)
            ? check.summary?.trim()
            : undefined
        return (
          <div
            key={check.id}
            className={featured ? `${styles.run} ${styles.featured}` : styles.run}
          >
            <PanelHint>
              {glyph} {check.name} · {check.status}
              {check.conclusion
                ? ` · ${check.conclusion}`
                : check.status === 'completed'
                  ? ' · unknown'
                  : ''}
              {check.provider ? ` · ${check.provider.name}` : ''}
            </PanelHint>
            {check.title && (!featured || check.title !== check.name) && (
              <PanelHint>{check.title}</PanelHint>
            )}
            {featured && <CheckProgress summary={featured} />}
            {check.summary && (
              <details>
                <summary>Check summary</summary>
                <p>{check.summary}</p>
              </details>
            )}
            {check.startedAt && (
              <PanelHint>
                Started: <time dateTime={check.startedAt}>{check.startedAt}</time>
              </PanelHint>
            )}
            {check.completedAt && (
              <PanelHint>
                Completed: <time dateTime={check.completedAt}>{check.completedAt}</time>
              </PanelHint>
            )}
            {check.detailsLink && (
              <a href={check.detailsLink} target="_blank" rel="noopener noreferrer">
                View {check.name} details
              </a>
            )}
          </div>
        )
      })}
      {evidence.moreRunsReported && (
        <PanelHint>⚠ More checks were reported; this list is incomplete.</PanelHint>
      )}
      <ObservedAt value={evidence.observedAt} label="Checks observed" />
    </section>
  )
}

function CheckProgress({ summary }: { summary: string }) {
  const lines = summary
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const preview = lines.slice(0, 3).map((line, index) => {
    const characters = Array.from(line)
    const omitted = characters.length > 80 || (index === 2 && lines.length > 3)
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: Fixed preview slots can contain identical text.
      <span key={index}>
        {index > 0 && '\n'}
        {reportLine(characters.slice(0, 80).join(''))}
        {omitted && '…'}
      </span>
    )
  })
  return (
    <PanelHint className={styles.progress}>
      Last reported: <span>{preview}</span>
    </PanelHint>
  )
}

function reportLine(line: string) {
  const marker = line.match(/^(?:#{1,6}|[-*+]) (?=\S)/)?.[0]
  const body = line.slice(marker?.length)
  const code = body.match(/^([^`]*)`([^`]+)`([^`]*)$/)
  return (
    <>
      {marker && <span className={styles.marker}>{marker}</span>}
      {code ? (
        <>
          {code[1]}
          <span className={styles.marker}>`</span>
          <strong>{code[2]}</strong>
          <span className={styles.marker}>`</span>
          {code[3]}
        </>
      ) : (
        body
      )}
    </>
  )
}

export function projectGithubChecks(evidence: NonNullable<PipelineStatus['githubChecks']>) {
  if (evidence.state === 'error') return { state: evidence.state, kind: evidence.error.kind }
  return {
    state: evidence.state,
    moreRunsReported: evidence.moreRunsReported,
    ambiguousWorkflowRuns: evidence.ambiguousWorkflowRuns,
    missingNames: evidence.missingNames,
    checks: evidence.checks.map(({ id, name, status, conclusion }) => ({
      id,
      name,
      status,
      conclusion,
    })),
  }
}
