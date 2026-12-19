import {
  analyzeBoardLayout,
  type ClientEnv,
  isZeroPosition,
} from '@ze-great-dashboard/shared/browser'
import { useEffect, useMemo, useRef, useState } from 'react'
import styles from './App.module.css'
import { projectAttention } from './attention.ts'
import { Diagnostics } from './Diagnostics.tsx'
import type { DashboardAuth } from './dashboard-fetch.ts'
import { BrowserDiagnosticStore } from './diagnostics.ts'
import { LayoutWarning } from './LayoutWarning.tsx'
import { MotionPaused } from './motion-preference.ts'
import { OidcGate } from './OidcGate.tsx'
import { PanelPlaceholder } from './PanelPlaceholder.tsx'
import { PanelRenderer } from './panel-registry.tsx'
import { SecurityDetails } from './SecurityDetails.tsx'
import { SecurityNotice } from './SecurityNotice.tsx'
import { UpdateActivity } from './UpdateActivity.tsx'
import { projectUpdateActivity } from './update-activity.ts'
import { useBoardConfig } from './useBoardConfig.ts'
import { useClientUpdate } from './useClientUpdate.ts'
import { usePanelSignals } from './usePanelSignals.ts'
import { useWidgetEvidence } from './useWidgetEvidence.ts'

/**
 * The board shell.
 *
 * Stage 1 has no data: there is no proxy endpoint to poll yet. What this proves is the plumbing —
 * that the client was handed its configuration by the server and knows which version of itself it
 * is. The version readout is what makes two published versions visibly different, which is the
 * whole point of the Stage 1 exit criterion.
 */
export function App({ env }: { env: ClientEnv }) {
  if (env.security === 'blocked') return <SecurityNotice mode="blocked" />
  return env.auth ? (
    <OidcGate env={env} auth={env.auth}>
      {(accessToken, denied, currentEnv, diagnostics) => (
        <Dashboard
          env={currentEnv}
          accessToken={accessToken}
          onDenied={denied}
          diagnosticLog={diagnostics}
        />
      )}
    </OidcGate>
  ) : (
    <Dashboard env={env} />
  )
}

function Dashboard({
  env,
  accessToken,
  onDenied,
  diagnosticLog,
}: {
  env: ClientEnv
  accessToken?: string
  onDenied?: () => void
  diagnosticLog?: BrowserDiagnosticStore
}) {
  const { evidence, reportEvidence } = useWidgetEvidence()
  const [motionPaused, setMotionPaused] = useState(false)
  const diagnosticsRef = useRef<BrowserDiagnosticStore | null>(null)
  if (!diagnosticsRef.current)
    diagnosticsRef.current = diagnosticLog ?? new BrowserDiagnosticStore(env)
  const diagnostics = diagnosticLog ?? diagnosticsRef.current
  const auth = useMemo<DashboardAuth | undefined>(
    () =>
      accessToken
        ? { accessToken, onAuthenticationFailure: (status) => status === 403 && onDenied?.() }
        : undefined,
    [accessToken, onDenied],
  )
  const requestContext = useMemo(() => ({ env, auth }), [env, auth])
  useClientUpdate({ env, diagnostics, auth })
  const { board, loadedBoardName } = useBoardConfig({ env, diagnostics, auth })
  const currentBoard = loadedBoardName === env.board ? board : undefined
  const {
    readingAllowed,
    signals,
    updateHealth,
    factSignals,
    schedules,
    rejectedPipelines,
    testDirections,
  } = usePanelSignals({
    board: currentBoard,
    env,
    diagnostics,
    auth,
  })
  const layout = useMemo(() => (board ? analyzeBoardLayout(board.panels) : undefined), [board])
  const attentionDrivers = useMemo(
    () => projectAttention({ board, signals, updateHealth, factSignals }),
    [board, factSignals, signals, updateHealth],
  )
  const attentionTreatment = attentionDrivers.length ? board?.attention?.treatment : undefined
  const activeAttentionPanels = new Set(attentionDrivers.map((driver) => driver.panelId))

  useEffect(() => {
    if (!layout || layout.issues.length === 0) return
    diagnostics.record({
      kind: 'layout-analyzed',
      issueCount: layout.issues.length,
      affectedPanelIds: layout.issues.map((issue) => issue.panelId),
    })
  }, [diagnostics, layout])

  return (
    <div
      className={`${styles.board} ${attentionTreatment ? styles[`attention-${attentionTreatment}`] : ''}`}
      data-motion-paused={motionPaused || undefined}
      data-attention-treatment={attentionTreatment}
      data-attention-active={attentionDrivers.length || undefined}
    >
      <header className={styles.header}>
        <h1 className={styles.title}>{env.board}</h1>
        {env.security === 'warning' && <SecurityNotice mode="warning" />}
        {attentionDrivers.length > 0 && (
          <aside
            className={styles.attentionRail}
            role="alert"
            aria-label="Important panel attention"
          >
            <span className={styles.attentionGlyph} aria-hidden="true">
              ⚠
            </span>
            <ul>
              {attentionDrivers.map((driver) => (
                <li key={`${driver.panelId}-${driver.factId ?? 'panel'}-${driver.reason}`}>
                  <a href={`#panel-${driver.panelId}`}>
                    <strong>{driver.label}</strong>: {driver.reason}
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </header>
      <main className={styles.grid}>
        {!board && <PanelPlaceholder label="board" hint="Loading configuration…" wide />}
        <MotionPaused.Provider value={motionPaused}>
          {board?.panels
            .filter((panel) => !isZeroPosition(panel.position))
            .map((panel) => (
              <PanelRenderer
                readingAllowed={readingAllowed(panel)}
                requestContext={requestContext}
                prerelease={env.prerelease}
                reportWidgetEvidence={reportEvidence}
                key={panel.id}
                diagnostics={diagnostics}
                panel={panel}
                envelope={signals[panel.id]}
                attentionActive={activeAttentionPanels.has(panel.id)}
                updateHealth={updateHealth[panel.id]}
                rejectedPipeline={rejectedPipelines[panel.id]}
                facts={factSignals[panel.id]}
                testDirection={testDirections[panel.id]}
              />
            ))}
        </MotionPaused.Provider>
      </main>

      <footer className={styles.footer} data-board-footer>
        <span>Signals are read live from their configured authorities.</span>
        <div className={styles.footerTools}>
          {auth && (
            <SecurityDetails
              readingAllowed={readingAllowed}
              env={env}
              auth={auth}
              board={currentBoard}
              widgetEvidence={evidence}
            />
          )}
          {layout && layout.issues.length > 0 && (
            <LayoutWarning board={env.board} layout={layout} env={env} auth={auth} />
          )}
          <Diagnostics
            log={diagnostics}
            updateActivity={() => {
              const evidence = diagnostics.retainedEvidence()
              const projected = projectUpdateActivity({
                schedules,
                ...evidence,
              })
              return {
                capturedAt: projected.capturedAt,
                window: projected.window,
                schedules: projected.schedules,
              }
            }}
          />
          <button
            className={styles.motionToggle}
            type="button"
            aria-pressed={motionPaused}
            onClick={() => setMotionPaused((paused) => !paused)}
          >
            Pause motion
          </button>
          <UpdateActivity board={board} schedules={schedules} log={diagnostics} />
        </div>
      </footer>
    </div>
  )
}
