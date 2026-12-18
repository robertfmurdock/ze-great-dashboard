import { createHash } from 'node:crypto'
import {
  type BoardConfig,
  type Panel,
  type PullRequestHealthPanel,
  pullRequestHealthPanelSchema,
  readWidgetManifest,
  requestWidgetSchema,
  type Source,
} from '@ze-great-dashboard/shared'
import { ZodError, z } from 'zod'
import {
  ConfigurationError,
  configurationLocation,
  schemaDiagnostics,
} from './configuration-error.ts'
import type { CredentialResolver } from './credentials.ts'
import { readPanelAdapter } from './panel-adapters.ts'

/**
 * Security boundary: only server-approved bindings select destinations. Keep changes here small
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
  | { kind: 'client-only' | 'widget-request' }
  | { kind: 'unsupported' }

/**
 * Admits each panel as a built-in operation, a local display or a separately granted widget.
 * Only built-in adapters can receive ordinary panel operations.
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
  if (panel.type === 'widget-request' && panel.request_widget) {
    if (manifestPin(panel.request_widget.manifest) !== panel.request_widget.integrity)
      throw new Error('Widget manifest integrity mismatch')
    return { kind: 'widget-request' }
  }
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

export type WidgetSettings = { grants?: string; bearers?: string }
const bindingSchema = requestWidgetSchema.omit({ manifest: true })
const grantSchema = bindingSchema.extend({
  board: z.string().min(1),
  panel: z.string().min(1),
  operation: z.string().min(1),
  credential: z.string().min(1),
})
const callSchema = bindingSchema.extend({
  name: z.string(),
  inputs: z.unknown(),
})

// A dedicated credential map stays inaccessible to every source adapter, even after revocation.
export function sourceCredentials(credentials: CredentialResolver): CredentialResolver {
  return {
    get: (name) =>
      name.includes('\0') || /^WIDGET_(BEARERS|GRANTS)$/i.test(name)
        ? undefined
        : credentials.get(name),
  }
}

function widgetBearers(value: string | undefined) {
  try {
    return z.record(z.string(), z.string().min(1)).parse(JSON.parse(value ?? '{}'))
  } catch {
    throw new Error('WIDGET_BEARERS must be a JSON map of nonempty strings')
  }
}

export type AuthorizedWidgetCall = { url: string; token: string; body: string }

function matchesBinding(a: z.infer<typeof bindingSchema>, b: z.infer<typeof bindingSchema>) {
  return a.integrity === b.integrity && a.endpoint === b.endpoint && a.resource === b.resource
}

export function widgetAuthorizer(config: BoardConfig | undefined, settings: WidgetSettings = {}) {
  const grants = z.array(grantSchema).parse(JSON.parse(settings.grants ?? '[]'))
  const bearers = widgetBearers(settings.bearers)
  const permissions = Object.entries(config?.boards ?? {}).flatMap(([board, definition]) =>
    definition.panels.flatMap((panel) => {
      const binding = panel.request_widget
      if (
        panel.type !== 'widget-request' ||
        !binding ||
        manifestPin(binding.manifest) !== binding.integrity
      )
        return []
      const manifest = readWidgetManifest(binding.manifest)
      if (!manifest) return []
      const approved = grants.filter(
        (grant) =>
          grant.board === board && grant.panel === panel.id && matchesBinding(grant, binding),
      )
      return manifest.operations.flatMap((operation) => {
        const matches = approved.filter((grant) => grant.operation === operation.name)
        const grant = matches[0]
        if (!grant || matches.length !== 1 || !Object.hasOwn(bearers, grant.credential)) return []
        return [{ grant, operation }]
      })
    }),
  )
  function disclose(board: string) {
    return permissions
      .filter(({ grant }) => grant.board === board)
      .map(({ grant: { panel, operation, resource, endpoint, integrity } }) => ({
        panel,
        operation,
        resource,
        endpoint,
        integrity,
      }))
  }
  function authorize(
    board: string,
    panel: string,
    body: unknown,
  ): AuthorizedWidgetCall | undefined {
    const call = callSchema.safeParse(body).data
    if (!call) return
    const match = permissions.find(
      ({ grant }) =>
        grant.board === board &&
        grant.panel === panel &&
        grant.operation === call.name &&
        matchesBinding(grant, call),
    )
    if (!match) return
    const { operation, grant } = match
    const token = bearers[grant.credential]
    if (!token) return
    // Count raw keys before parsing. Record parsing can silently discard __proto__.
    const inputs = call.inputs
    if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs)) return
    const entries = Object.entries(inputs)
    if (
      entries.length !== Object.keys(operation.inputs).length ||
      entries.some(
        ([key, value]) =>
          !Object.hasOwn(operation.inputs, key) ||
          typeof value !== 'string' ||
          !operation.inputs[key]?.includes(value),
      )
    )
      return
    return {
      url: grant.endpoint,
      token,
      body: JSON.stringify({
        ...operation.body,
        [operation.parameters]: { [operation.resource]: grant.resource, ...inputs },
      }),
    }
  }
  return { disclose, authorize }
}

function manifestPin(text: string) {
  return `sha256-${createHash('sha256').update(text).digest('base64')}`
}
