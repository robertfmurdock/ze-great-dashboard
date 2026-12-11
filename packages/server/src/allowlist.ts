import {
  type BoardConfig,
  type Panel,
  type PullRequestHealthPanel,
  pullRequestHealthPanelSchema,
  type Source,
} from '@ze-great-dashboard/shared'
import { ZodError } from 'zod'
import {
  ConfigurationError,
  configurationLocation,
  schemaDiagnostics,
} from './configuration-error.ts'
import { readPanelAdapter } from './panel-adapters.ts'

/**
 * Security boundary: the browser names a configured panel, never a URL. Keep changes here small
 * and reviewed—the permitted upstream calls are the proxy's credential boundary.
 */
export const panelOperations = [
  'read',
  'test-history',
  'pull-requests',
  'update-workflow',
  'pull-request-build',
  'check-runs',
] as const
export type PanelOperation = (typeof panelOperations)[number]
type PanelCapability =
  | { kind: 'server'; operations: readonly PanelOperation[] }
  | { kind: 'client-only' }
  | { kind: 'unsupported' }

/**
 * Builds the production allowlist while proving every panel is either explicitly client-only or
 * maps to bounded server operations. This stays beside the allowlist because an adapter that
 * cannot declare a bounded call must not become a browser-addressable panel.
 */
export function deriveValidatedAllowlist(config: BoardConfig): Map<string, Set<PanelOperation>> {
  return derive(config, true)
}

/**
 * Lightweight construction for isolated app tests. Production uses `deriveValidatedAllowlist` at
 * startup; this fallback preserves tests that intentionally render presentation-only panel types.
 */
export function deriveAllowlist(config: BoardConfig): Map<string, Set<PanelOperation>> {
  return derive(config, false)
}

function derive(config: BoardConfig, rejectUnsupported: boolean): Map<string, Set<PanelOperation>> {
  const allowed = new Map<string, Set<PanelOperation>>()
  for (const [boardName, board] of Object.entries(config.boards)) {
    for (const panel of board.panels) {
      const source = panel.source ? config.sources[panel.source] : undefined
      try {
        const capability = panelCapability(panel, source)
        if (capability.kind === 'unsupported') {
          if (rejectUnsupported) throw new Error('no bounded operations')
          continue
        }
        if (capability.kind === 'server')
          allowed.set(`${boardName}/${panel.id}`, new Set(capability.operations))
      } catch (error) {
        if (rejectUnsupported) {
          const location = `boards[${Object.keys(config.boards).indexOf(boardName)}].panels[${board.panels.indexOf(panel)}]`
          throw new ConfigurationError(
            unsupportedPanelOperation(boardName, panel, source, error).message,
            error instanceof ZodError
              ? schemaDiagnostics(
                  error,
                  ([subject, ...path]) => {
                    const root =
                      subject === 'source'
                        ? ['sources', Object.keys(config.sources).indexOf(panel.source ?? '')]
                        : [
                            'boards',
                            Object.keys(config.boards).indexOf(boardName),
                            'panels',
                            board.panels.indexOf(panel),
                          ]
                    return configurationLocation([...root, ...path])
                  },
                  'panel-admission',
                )
              : [
                  {
                    kind: 'panel-admission',
                    location,
                    constraint:
                      'Use a supported panel/source combination with bounded HTTP(S) operations.',
                  },
                ],
          )
        }
        throw error
      }
    }
  }
  return allowed
}

/**
 * The browser supplies the branch on `pull-request-build`, so this decides which branches the
 * proxy will read builds for under its credential. Only configured pull-request head branches
 * qualify; update-workflow prefixes select update-job runs and never grant a build read. Candidate
 * discovery uses this same rule, so a listed pull request is always one whose build may be read.
 */
export function permitsPullRequestBuildBranch(panel: PullRequestHealthPanel, branch: string) {
  return panel.pull_requests.branch_prefixes.some((prefix) => branch.startsWith(prefix))
}

export function permitsPanelOperation(
  allowlist: Map<string, Set<PanelOperation>>,
  board: string,
  panel: string,
  operation: PanelOperation,
) {
  return allowlist.get(`${board}/${panel}`)?.has(operation) ?? false
}

function panelCapability(panel: Panel, source: Source | undefined): PanelCapability {
  const adapter = readPanelAdapter(panel, source)
  if (adapter) {
    const operations: PanelOperation[] = adapter.testHistory ? ['read', 'test-history'] : ['read']
    // Checks may only follow the workflow commit for an explicitly configured GitHub panel.
    if (
      panel.type === 'pipeline-status' &&
      source?.type === 'github-actions' &&
      panel.github_checks
    )
      operations.push('check-runs')
    return { kind: 'server', operations }
  }
  if (panel.type === 'pull-request-health' && source?.type === 'github-actions') {
    // Parsing here proves this panel's dynamic request capabilities are bounded before startup.
    pullRequestHealthPanelSchema.parse(panel)
    return {
      kind: 'server',
      operations: ['pull-requests', 'update-workflow', 'pull-request-build'],
    }
  }
  // This visualization aid makes no proxy request; keeping it explicit prevents it becoming an
  // accidental exemption for future unknown panels.
  if (panel.type === 'pipeline-animation-demo') return { kind: 'client-only' }
  return { kind: 'unsupported' }
}

function unsupportedPanelOperation(
  boardName: string,
  panel: Panel,
  source: Source | undefined,
  error: unknown,
): Error {
  const sourceName = panel.source ?? '(none)'
  const sourceType = source?.type ?? '(none)'
  const detail =
    error instanceof Error && error.message !== 'no bounded operations' ? ` ${error.message}` : ''
  return new Error(
    `Unsupported configured panel operation: board "${boardName}", panel "${panel.id}", source "${sourceName}" (${sourceType}), signal "${panel.type}".${detail} Configure a supported panel/source combination and all adapter-required fields.`,
  )
}
