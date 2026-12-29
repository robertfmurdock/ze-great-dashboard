import {
  analyzeBoardLayout,
  type ClientEnv,
  isZeroPosition,
} from '@ze-great-dashboard/shared/browser'
import { useEffect, useMemo, useRef, useState } from 'react'
import styles from './App.module.css'
import { projectAttention } from './attention.ts'
import { BoardWarnings } from './BoardWarnings.tsx'
import { Diagnostics } from './Diagnostics.tsx'
import type { DashboardAuth } from './dashboard-fetch.ts'
import { BrowserDiagnosticStore } from './diagnostics.ts'
import { MotionPaused } from './motion-preference.ts'
import { OidcGate } from './OidcGate.tsx'
import { PanelFrame } from './PanelFrame.tsx'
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
import { ViewBoundary } from './ViewBoundary.tsx'
import { widgetReads } from './widget-reads.ts'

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

function Dashboard(props: DashboardProps) {
  const { env } = props
  const [motionPaused, setMotionPaused] = useState(false)
  return (
    <ViewBoundary
      key={env.board}
      fallback={(retry) => (
        <main className={styles.board}>
          {env.security === 'warning' && <SecurityNotice mode="warning" />}
          <div role="alert">
            <h1>⚠ Board view unavailable</h1>
          </div>
          <button type="button" className={styles.motionToggle} onClick={retry}>
            Retry board
          </button>
        </main>
      )}
    >
      <BoardView
        {...props}
        motionPaused={motionPaused}
        toggleMotion={() => setMotionPaused((paused) => !paused)}
      />
    </ViewBoundary>
  )
}

type DashboardProps = {
  env: ClientEnv
  accessToken?: string
  onDenied?: () => void
  diagnosticLog?: BrowserDiagnosticStore
}

function BoardView({
  env,
  accessToken,
  onDenied,
  diagnosticLog,
  motionPaused,
  toggleMotion,
}: DashboardProps & { motionPaused: boolean; toggleMotion: () => void }) {
  const { evidence, reportEvidence } = useWidgetEvidence()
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
  useClientUpdate({ env, diagnostics, auth })
  const { board, loadedBoardName } = useBoardConfig({ env, diagnostics, auth })
  const currentBoard = loadedBoardName === env.board ? board : undefined
  const requestContext = useMemo(
    () => ({ env, auth, reads: currentBoard && widgetReads(currentBoard, env, auth) }),
    [env, auth, currentBoard],
  )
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
              <ViewBoundary
                key={panel.id}
                fallback={(retry) => (
                  <PanelFrame panel={panel} busy={false} error>
                    <div role="alert">⚠ Panel view unavailable</div>
                    <button
                      type="button"
                      className={styles.motionToggle}
                      onClick={retry}
                      aria-label={`Retry ${panel.label ?? panel.id}`}
                    >
                      Retry
                    </button>
                  </PanelFrame>
                )}
              >
                <PanelRenderer
                  readingAllowed={readingAllowed(panel)}
                  requestContext={requestContext}
                  prerelease={env.prerelease}
                  reportWidgetEvidence={reportEvidence}
                  diagnostics={diagnostics}
                  panel={panel}
                  envelope={signals[panel.id]}
                  attentionActive={activeAttentionPanels.has(panel.id)}
                  updateHealth={updateHealth[panel.id]}
                  rejectedPipeline={rejectedPipelines[panel.id]}
                  facts={factSignals[panel.id]}
                  testDirection={testDirections[panel.id]}
                />
              </ViewBoundary>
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
          {layout && board && (
            <BoardWarnings
              evidence={evidence}
              panels={board.panels}
              layout={layout}
              env={env}
              auth={auth}
            />
          )}
          <ViewBoundary
            fallback={(retry) => (
              <div role="alert">
                ⚠ Diagnostics unavailable{' '}
                <button type="button" className={styles.motionToggle} onClick={retry}>
                  Retry Diagnostics
                </button>
              </div>
            )}
          >
            <Diagnostics
              log={diagnostics}
              updateActivity={() => {
                const evidence = diagnostics.snapshot()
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
          </ViewBoundary>
          <button
            className={styles.motionToggle}
            type="button"
            aria-pressed={motionPaused}
            onClick={toggleMotion}
          >
            Pause motion
          </button>
          <UpdateActivity board={board} schedules={schedules} log={diagnostics} />
        </div>
      </footer>
    </div>
  )
}
