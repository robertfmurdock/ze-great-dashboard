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
  const compact = Boolean(progress?.length)
  const sharedStatus =
    compact &&
    evidence.checks.length > 1 &&
    evidence.checks.every((check) => check.status === 'in_progress' && !check.conclusion)
  const commit = evidence.commit.slice(0, 7)
  const observed = <ObservedAt value={evidence.observedAt} label="Checks observed" />
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: The named scroll region must be keyboard scrollable.
    <section aria-label="GitHub checks" className={styles.checks} tabIndex={0}>
      <div className={styles.context}>
        <PanelHint>
          {compact ? 'Last reported ·' : 'Checks for commit'} {commit}
        </PanelHint>
        {sharedStatus && <PanelHint>◌ in_progress</PanelHint>}
        {observed}
      </div>
      {evidence.ambiguousWorkflowRuns && (
        <details>
          <summary>⚠ Run association is unclear</summary>
          <p>Multiple workflow runs share this commit; checks may belong to another run.</p>
        </details>
      )}
      {evidence.missingNames.map((name) => (
        <PanelHint key={name} className={styles.warning}>
          ⚠ Check not found: {name}
        </PanelHint>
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
        const identity = (
          <>
            {glyph} {check.name}
            {!sharedStatus && ` · ${check.status}`}
            {check.conclusion
              ? ` · ${check.conclusion}`
              : check.status === 'completed'
                ? ' · unknown'
                : ''}
          </>
        )
        const metadata = (
          <>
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
          </>
        )
        if (compact) {
          const duplicate = evidence.checks.some(
            (other) => other.id !== check.id && other.name === check.name,
          )

          return (
            <details key={check.id} className={styles.row}>
              <summary>
                <span className={styles.identity}>
                  {identity}
                  {duplicate && check.provider && ` · ${check.provider.name}`}
                </span>
                {featured && <CheckProgress summary={featured} />}
              </summary>
              {sharedStatus && <PanelHint>{check.status}</PanelHint>}
              {!duplicate && check.provider && <PanelHint>{check.provider.name}</PanelHint>}
              {check.title && check.title !== check.name && <PanelHint>{check.title}</PanelHint>}
              {check.summary && <CheckReport summary={check.summary} />}
              {metadata}
            </details>
          )
        }
        return (
          <div key={check.id} className={styles.plain}>
            <PanelHint className={styles.identity}>
              {identity}
              {check.provider ? ` · ${check.provider.name}` : ''}
            </PanelHint>
            {check.title && <PanelHint>{check.title}</PanelHint>}
            {check.summary && (
              <details>
                <summary>Check summary</summary>
                <CheckReport summary={check.summary} />
              </details>
            )}
            {metadata}
          </div>
        )
      })}
      {evidence.moreRunsReported && (
        <PanelHint className={styles.warning}>
          ⚠ More checks were reported; this list is incomplete.
        </PanelHint>
      )}
    </section>
  )
}

function checkLine(line: string, preview = false) {
  const marker = line.match(/^(#{1,6}|[-*+]) (?=\S)/)
  const text = line.slice(marker?.[0].length ?? 0)
  const code = text.match(/^([^`]*)`([^`\s](?:[^`]*[^`\s])?)`([^`]*)$/)
  if (!marker && !code) return line
  const content = code ? (
    <>
      {code[1]}
      <strong>{code[2]}</strong>
      {code[3]}
    </>
  ) : (
    text
  )
  if (!marker || preview) return content
  return marker[1]?.startsWith('#') ? <strong>{content}</strong> : <>• {content}</>
}

function CheckReport({ summary }: { summary: string }) {
  const lines = summary.split(/\r\n?|\n/).map((line) => checkLine(line))
  if (lines.every((line) => typeof line === 'string'))
    return <p className={styles.report}>{summary}</p>
  return (
    <>
      <p className={styles.report}>
        {lines.map((line, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: Report lines can repeat and have no state.
          <span key={index}>
            {index > 0 && '\n'}
            {line}
          </span>
        ))}
      </p>
      <details className={styles.original}>
        <summary>Original text</summary>
        <pre className={styles.report}>{summary}</pre>
      </details>
    </>
  )
}

function CheckProgress({ summary }: { summary: string }) {
  const lines = summary
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  return (
    <span role="note" aria-label="Last reported" className={styles.progress}>
      {lines.slice(0, 3).map((line, index) => {
        const characters = Array.from(line)
        const omitted = characters.length > 80 || (index === 2 && lines.length > 3)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: Fixed preview slots can contain identical text.
          <span key={index}>
            {index > 0 && ' · '}
            {checkLine(characters.slice(0, 80).join(''), true)}
            {omitted && '…'}
          </span>
        )
      })}
    </span>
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
