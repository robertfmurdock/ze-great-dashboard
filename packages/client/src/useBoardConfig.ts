import {
  type Board,
  buildReadingSchema,
  buildTransferSchema,
  type ClientEnv,
} from '@ze-great-dashboard/shared/browser'
import { useEffect, useState } from 'react'
import type { DashboardAuth } from './dashboard-fetch.ts'
import { dashboardFetch } from './dashboard-fetch.ts'
import { cacheMetadata, type DiagnosticSink } from './diagnostics.ts'

export type ClientBoard = Board & { watchGroups?: Record<string, string> }

/** Fetches the board configuration and records the evidence that led to its rendered shape. */
export function useBoardConfig({
  env,
  diagnostics,
  auth,
}: {
  env: ClientEnv
  diagnostics: DiagnosticSink
  auth?: DashboardAuth
}) {
  const [board, setBoard] = useState<ClientBoard>()
  const [loadedBoardName, setLoadedBoardName] = useState<string>()

  useEffect(() => {
    let cancelled = false
    setBoard(undefined)
    setLoadedBoardName(undefined)
    const path = `${env.proxyPath}/boards/${encodeURIComponent(env.board)}`
    diagnostics.record({ kind: 'board-fetch-start', path })
    dashboardFetch(
      env,
      path,
      {
        headers: {
          'X-Dashboard-Details': '2',
          'X-Dashboard-Request-Details': '2',
          'X-Dashboard-Watch': '1',
          'X-Dashboard-Transfer': '1',
        },
      },
      globalThis.fetch,
      auth,
    )
      .then(async (response) => {
        diagnostics.record({
          kind: 'board-fetch-response',
          path,
          status: response.status,
          cache: cacheMetadata(response.headers),
        })
        if (!response.ok) throw new Error(`Board configuration returned ${response.status}`)
        try {
          const board: ClientBoard = await response.json()
          // Old servers can echo unknown board fields, including authored grant metadata.
          if (board && response.headers.get('x-dashboard-watch') !== '1') delete board.watchGroups
          const details = response.headers.get('x-dashboard-details') === '2'
          if (Array.isArray(board?.panels)) {
            for (const panel of board.panels) {
              if (!details && panel?.contributors_widget) delete panel.contributors_widget
              const detail = panel?.detail_widget
              if (detail === undefined) continue
              const supported =
                detail &&
                typeof detail === 'object' &&
                ('request' in detail
                  ? response.headers.get('x-dashboard-request-details') === '2' &&
                    !('reading' in detail) &&
                    (!('transfer' in detail) ||
                      (buildTransferSchema.safeParse(detail.transfer).success &&
                        response.headers.get('x-dashboard-transfer') === '1'))
                  : details && buildReadingSchema.safeParse(detail.reading).success)
              if (!supported) delete panel.detail_widget
            }
          }
          return board
        } catch (error) {
          diagnostics.record({
            kind: 'board-fetch-parse-failure',
            path,
            message: errorMessage(error),
          })
          throw new DiagnosticParseFailure(error)
        }
      })
      .then((value: unknown) => {
        if (cancelled) return
        setBoard(value as ClientBoard)
        setLoadedBoardName(env.board)
        const panels = Array.isArray((value as { panels?: unknown }).panels)
          ? (value as { panels: Array<{ id?: unknown }> }).panels
          : []
        diagnostics.record({
          kind: 'board-fetch-response',
          path,
          boardSummary: {
            panelCount: panels.length,
            panelIds: panels.flatMap((panel) => (typeof panel.id === 'string' ? [panel.id] : [])),
          },
        })
      })
      .catch((error) => {
        if (!(error instanceof DiagnosticParseFailure))
          diagnostics.record({ kind: 'board-fetch-failure', path, message: errorMessage(error) })
        if (!cancelled) {
          setBoard({ panels: [] })
          setLoadedBoardName(env.board)
        }
      })
    return () => {
      cancelled = true
    }
  }, [auth, diagnostics, env])

  return { board, loadedBoardName }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

class DiagnosticParseFailure extends Error {
  constructor(error: unknown) {
    super(errorMessage(error))
  }
}
