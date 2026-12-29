import {
  type analyzeBoardLayout,
  type ClientEnv,
  dashboardMode,
  isZeroPosition,
  type Panel,
  requestDetail,
} from '@ze-great-dashboard/shared/browser'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import styles from './App.module.css'
import type { DashboardAuth } from './dashboard-fetch.ts'
import { dashboardFetch } from './dashboard-fetch.ts'
import { publisherPageWarning } from './WidgetRequestPanel.tsx'

export function BoardWarnings({
  panels,
  evidence,
  layout,
  env,
  auth,
}: {
  evidence?: ReadonlyMap<Panel, import('./widget-session.ts').WidgetEvidence>
  panels: Panel[]
  layout: ReturnType<typeof analyzeBoardLayout>
  env: ClientEnv
  auth?: DashboardAuth
}) {
  const board = env.board
  const pages = useMemo(() => {
    if (dashboardMode(env.prerelease).widgets !== 'enabled') return []
    return panels.flatMap((panel) => {
      const binding = panel.page ?? panel.request_widget
      if (!binding || isZeroPosition(panel.position)) return []
      const warning = publisherPageWarning(binding)
      return warning ? [{ panel, warning }] : []
    })
  }, [panels, env.prerelease])
  const hidden = panels.flatMap((panel) => {
    const detail = requestDetail(panel)
    return detail && evidence?.get(panel)?.state === 'too-small' ? [{ panel, detail }] : []
  })
  const count = layout.issues.length + pages.length + hidden.length
  const [open, setOpen] = useState(false)
  const [downloadError, setDownloadError] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogId = `board-warnings-${board}`

  const closeWarning = useCallback(() => {
    setOpen(false)
    triggerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeWarning()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [closeWarning, open])

  const boardPath = `${env.proxyPath}/boards/${encodeURIComponent(board)}`
  async function requestDownload(kind: 'rendered' | 'authored') {
    setDownloadError(false)
    try {
      await downloadLayout(env, `${boardPath}/${kind}`, auth)
    } catch {
      setDownloadError(true)
    }
  }

  if (!count) return null
  return (
    <div className={styles.layoutWarning} data-layout-warning>
      <button
        ref={triggerRef}
        className={styles.layoutWarningButton}
        type="button"
        aria-label={`Warnings (${count})`}
        aria-expanded={open}
        aria-controls={dialogId}
        onClick={() => {
          if (open) closeWarning()
          else setOpen(true)
        }}
      >
        <span aria-hidden="true">⚠</span>
        <span>Warnings ({count})</span>
      </button>
      {open && (
        <aside
          className={styles.layoutWarningDialog}
          id={dialogId}
          role="dialog"
          aria-labelledby={`${dialogId}-title`}
          aria-modal="false"
        >
          <div className={styles.layoutWarningHeading}>
            <strong id={`${dialogId}-title`}>Warnings</strong>
            <button
              className={styles.layoutWarningClose}
              type="button"
              aria-label="Close warnings"
              onClick={closeWarning}
            >
              ×
            </button>
          </div>
          {hidden.length > 0 && (
            <section>
              <strong>Build widgets</strong>
              <ul>
                {hidden.map(({ panel, detail }) => (
                  <li key={panel.id}>
                    <strong>
                      {panel.label ?? panel.id} · {detail.label}
                    </strong>{' '}
                    — Not enough room. Enlarge the panel to load this widget. Source{' '}
                    {new URL(detail.request.endpoint).host} · Resource {detail.request.resource}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {pages.length > 0 && (
            <section>
              <strong>Publisher pages</strong>
              <ul>
                {pages.map(({ panel, warning }) => (
                  <li key={panel.id}>
                    <strong>{panel.label ? `${panel.label} (${panel.id})` : panel.id}</strong> —{' '}
                    {warning.summary}. {warning.remedy}
                  </li>
                ))}
              </ul>
              {auth && <p>Review page permissions in Security → External widgets.</p>}
            </section>
          )}
          {layout.issues.length > 0 && (
            <section>
              <strong>Layout</strong>
              <p>
                {layout.issues.length} layout issue{layout.issues.length === 1 ? '' : 's'} detected
                against the intended 12×12 space. The live board is unchanged: explicit overlaps
                remain overlapped and overflow continues in implicit rows.
              </p>
              <ul>
                {layout.issues.map((issue) => (
                  <li key={`${issue.panelId}-${issue.kind}`}>
                    <strong>{issue.panelId}</strong>: {issue.kind} at ({issue.position.x},{' '}
                    {issue.position.y}), {issue.position.w}×{issue.position.h}
                    {issue.conflictsWith.length
                      ? `; overlaps ${issue.conflictsWith.join(', ')}`
                      : ''}
                  </li>
                ))}
              </ul>
              <div className={styles.layoutWarningDownloads}>
                <button type="button" onClick={() => void requestDownload('rendered')}>
                  Download legal rendered layout
                </button>
                <button type="button" onClick={() => void requestDownload('authored')}>
                  Download authored layout
                </button>
              </div>
              {downloadError && <p role="alert">Could not download the layout. Try again.</p>}
              <p className={styles.layoutWarningNote}>
                The legal rendered layout normalizes the currently visible explicit area into 12×12
                and makes the smallest deterministic adjustments needed to avoid collisions. The
                authored layout preserves the original coordinates exactly.
              </p>
            </section>
          )}
        </aside>
      )}
    </div>
  )
}

async function downloadLayout(env: ClientEnv, path: string, auth?: DashboardAuth) {
  const response = await dashboardFetch(env, path, undefined, globalThis.fetch, auth)
  if (!response.ok) throw new Error(`Layout download returned ${response.status}`)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(await response.blob())
  link.download =
    response.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'layout.yaml'
  link.click()
  URL.revokeObjectURL(link.href)
}
