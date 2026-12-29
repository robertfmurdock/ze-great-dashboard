import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import {
  type BoardConfig,
  buildFieldsSchema,
  buildTransferSchema,
  displayGrantSchema,
  hasReadingWidget,
  includesContributorNames,
  type Panel,
  type PullRequestHealthPanel,
  publicWidgetBinding,
  pullRequestHealthPanelSchema,
  readingDetail,
  readWidgetManifest,
  requestDetail,
  requestPublishers,
  type Source,
  sameWidgetBinding,
  sourceCredentialNameSchema,
  widgetBindingSchema,
  widgetIntegritySchema,
  widgetOriginSchema,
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

function configuredRequest(panel: Panel) {
  if (panel.type === 'widget-request') return panel.request_widget
  if (panel.type === 'pipeline-status') return requestDetail(panel)?.request
}

function panelCapability(panel: Panel, source: Source | undefined): PanelCapability {
  if (panel.type === 'publisher-page' && panel.page) return { kind: 'client-only' }
  const request = configuredRequest(panel)
  if (request && contentPin(request.manifest) !== request.integrity)
    throw new Error('Widget manifest integrity mismatch')
  if (panel.type === 'widget-request' && request) return { kind: 'widget-request' }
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

export type WidgetSettings = { grants?: string; bearers?: string; readings?: string }
const requestGrant = widgetBindingSchema.extend({
  transfer: z
    .strictObject({
      projection: buildTransferSchema,
      source: z.record(z.string(), z.unknown()),
      pipeline: z.string().min(1),
    })
    .optional(),
  share_reads: z.literal(true).optional(),
  board: z.string().min(1).optional(),
  panel: z.string().min(1).optional(),
  page_origin: widgetOriginSchema.optional(),
  images_integrity: widgetIntegritySchema.optional(),
})
const grantSchema = z
  .union([
    requestGrant.extend({ credential: z.string().min(1) }),
    requestGrant.extend({ anonymous: z.literal(true) }),
  ])
  .refine(
    (grant) => (grant.board === undefined) === (grant.panel === undefined),
    'Specify both board and panel for an embedded widget',
  )
  .refine(
    (grant) => !grant.share_reads || !grant.page_origin,
    'Only request modules can share reads',
  )
  .refine(
    (grant) =>
      !grant.transfer ||
      (grant.board !== undefined && !grant.page_origin && !grant.images_integrity),
    'Approve a build transfer for a specific board and panel without pages or images',
  )
const callSchema = widgetBindingSchema.extend({
  transfer: widgetIntegritySchema.optional(),
  watch: widgetIntegritySchema.optional(),
  embedded: z.literal(true).optional(),
  body: z.string(),
})

// A dedicated credential map stays inaccessible to every source adapter, even after revocation.
export function sourceCredentials(credentials: CredentialResolver): CredentialResolver {
  return {
    get: (name) =>
      name.includes('\0') || !sourceCredentialNameSchema.safeParse(name).success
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

export type AuthorizedWidgetCall = {
  url: string
  token: string | null
  body: string
  watch?: string
}

export function externalFrameRequest(headers: Headers) {
  return headers.get('origin') === 'null' || headers.get('sec-fetch-site') === 'cross-site'
}

// Version claims only identify obsolete clients for refusal. They never grant data access.
export function obsoleteReadingClient(source: Source | undefined, headers: Headers) {
  return (
    credentialed(source) &&
    headers.has('x-dashboard-client-version') &&
    headers.get('x-dashboard-readings') !== '1'
  )
}

function credentialed(source: Source | undefined) {
  return Boolean(source?.token_env || source?.github_app || source?.entra_token_file_env)
}

// Keep the poll binding stable under the same object-key reordering that grant matching accepts.
function readingScopeJson(scope: object) {
  return JSON.stringify(scope, (_key, value: unknown) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return value
    const fields = value as Record<string, unknown>
    return Object.fromEntries(
      Object.keys(fields)
        .sort()
        .map((key) => [key, fields[key]]),
    )
  })
}

function panelReadingScope(board: string, panel: Panel, source: Source | undefined) {
  return {
    ...(panel.detail_widget || panel.contributors_widget ? { board, panel: panel.id } : {}),
    type: panel.type,
    source,
    pipeline: panel.pipeline,
    build_events: panel.build_events,
    test_results: panel.test_results,
    github_checks: panel.github_checks,
    contributors: panel.contributors || undefined,
    widget: panel.widget,
    contributors_widget: panel.contributors_widget,
    detail_widget: panel.detail_widget,
    url: panel.url,
    json_path: panel.json_path,
    link: panel.link,
  }
}

function readingBindings(config: BoardConfig | undefined, settings: WidgetSettings) {
  const readingGrants = z
    .array(z.record(z.string(), z.unknown()))
    .parse(JSON.parse(settings.readings ?? '[]'))
    .map((grant) => {
      const detail = grant.detail_widget
      if (
        !detail ||
        typeof detail !== 'object' ||
        !('reading' in detail) ||
        !Array.isArray(detail.reading)
      )
        return grant
      return {
        ...grant,
        detail_widget: { ...detail, reading: buildFieldsSchema.parse(detail.reading) },
      }
    })
  const bindings = new Map<string, Map<Panel, string>>()
  for (const [name, board] of Object.entries(config?.boards ?? {})) {
    const approved = new Map<Panel, string>()
    bindings.set(name, approved)
    for (const panel of board.panels) {
      if (!hasReadingWidget(panel)) continue
      const source = panel.source ? config?.sources[panel.source] : undefined
      const fields = readingDetail(panel)?.reading
      if (
        Array.isArray(fields) &&
        (source?.type !== 'github-actions' ||
          typeof panel.pipeline !== 'string' ||
          !panel.pipeline ||
          (includesContributorNames(fields) && !panel.contributors))
      )
        continue
      const selection = panelReadingScope(name, panel, source)
      const scopeJson = readingScopeJson(selection)
      if (selection.board !== undefined || credentialed(source)) {
        // Compare the same fields we pin, omitting absent optional properties.
        const scope = JSON.parse(scopeJson)
        if (!readingGrants.some((grant) => isDeepStrictEqual(grant, scope))) continue
      }
      approved.set(panel, contentPin(scopeJson))
    }
  }
  return bindings
}

export function widgetAuthorizer(config: BoardConfig | undefined, settings: WidgetSettings = {}) {
  const bindings = readingBindings(config, settings)
  const approvals = z
    .array(z.union([grantSchema, displayGrantSchema]))
    .parse(JSON.parse(settings.grants ?? '[]'))
  const grants = approvals.filter((grant) => 'endpoint' in grant)
  const displays = approvals.filter((grant) => 'display_only' in grant)
  function displayApproval(panel: Panel) {
    if (panel.type !== 'publisher-page' || !panel.page) return
    const matches = displays.filter((grant) => grant.url === panel.page?.url)
    if (matches.length === 1) return matches[0]
  }
  const bearers = widgetBearers(settings.bearers)
  const approvedBindings = Object.entries(config?.boards ?? {}).flatMap(([board, definition]) =>
    definition.panels.flatMap((panel) => {
      const binding = configuredRequest(panel)
      if (!binding || contentPin(binding.manifest) !== binding.integrity) return []
      const manifest = readWidgetManifest(binding.manifest)
      if (!manifest || (panel.type === 'pipeline-status' && manifest.widget.mode === 'page'))
        return []
      const embedded = panel.type === 'pipeline-status'
      const matches = grants.filter(
        (grant) =>
          sameWidgetBinding(grant, binding) &&
          (embedded
            ? grant.board === board && grant.panel === panel.id
            : grant.board === undefined),
      )
      const grant = matches[0]
      if (!grant || matches.length !== 1) return []
      const projection = requestDetail(panel)?.transfer
      if (!isDeepStrictEqual(projection, grant.transfer?.projection)) return []
      if (grant.transfer) {
        const source = panel.source && config?.sources[panel.source]
        if (
          !embedded ||
          (includesContributorNames(grant.transfer.projection) && !panel.contributors) ||
          !source ||
          source.type !== 'github-actions' ||
          manifest.images ||
          panel.pipeline !== grant.transfer.pipeline ||
          !isDeepStrictEqual(source, grant.transfer.source)
        )
          return []
      }
      const pageOrigin =
        manifest.widget.mode === 'page' ? new URL(manifest.widget.url).origin : undefined
      if (grant.page_origin !== pageOrigin) return []
      const imageOrigins =
        manifest.images &&
        (grant.images_integrity === binding.integrity ? manifest.images.origins : [])
      // Keep board and panel identifiers out of the publisher's frame URL.
      const target = { board, panel: panel.id, ...publicWidgetBinding(binding) }
      const transfer =
        grant.transfer &&
        contentPin(
          readingScopeJson({
            ...target,
            transfer: grant.transfer,
            anonymous: 'anonymous' in grant,
          }),
        )
      const approved = transfer ?? (embedded ? contentPin(JSON.stringify(target)) : undefined)
      return [
        {
          board,
          panel: panel.id,
          grant,
          imageOrigins,
          widget: manifest.widget,
          approved,
          transfer,
        },
      ]
    }),
  )
  const permissions = approvedBindings.filter(
    ({ grant }) => 'anonymous' in grant || Object.hasOwn(bearers, grant.credential),
  )
  // Partition by credential name on the server. Only the public membership is pinned.
  const groups = new Map<string, typeof permissions>()
  for (const permission of permissions) {
    const { board, grant } = permission
    if (!grant.share_reads) continue
    const key = JSON.stringify([
      board,
      publicWidgetBinding(grant),
      'credential' in grant ? grant.credential : null,
    ])
    const members = groups.get(key) ?? []
    members.push(permission)
    groups.set(key, members)
  }
  const watchPins = new Map<(typeof permissions)[number], string>()
  for (const members of groups.values()) {
    const pin = contentPin(
      JSON.stringify(
        members
          // A sibling can keep its panel ID while changing the source or selected fields.
          .map(({ board, panel, approved, transfer, grant }) =>
            JSON.stringify([
              board,
              panel,
              transfer ?? Boolean(approved),
              publicWidgetBinding(grant),
            ]),
          )
          .sort(),
      ),
    )
    for (const member of members) watchPins.set(member, pin)
  }
  function watchGroups(board: string) {
    const entries = permissions.flatMap((permission) =>
      permission.board === board && watchPins.has(permission)
        ? [[permission.panel, watchPins.get(permission)]]
        : [],
    )
    return entries.length ? Object.fromEntries(entries) : undefined
  }
  function disclose(board: string, includeTransfers: boolean) {
    return permissions
      .filter(
        (permission) => permission.board === board && (!permission.transfer || includeTransfers),
      )
      .map(({ panel, grant, imageOrigins, transfer }) => ({
        panel,
        transfer,
        ...publicWidgetBinding(grant),
        anonymous: 'anonymous' in grant ? grant.anonymous : undefined,
        imageOrigins,
      }))
  }
  function frameImages(binding: string | undefined, pin: string, origins: string[]) {
    if (!binding) return []
    const permission = permissions.find(
      ({ grant, approved }) =>
        JSON.stringify({ ...publicWidgetBinding(grant), approved }) === binding,
    )
    if (!permission?.imageOrigins?.length) return []
    const { widget } = permission
    return widget.integrity === pin && isDeepStrictEqual(origins, requestPublishers(widget))
      ? permission.imageOrigins
      : []
  }
  function authorize(
    board: string,
    panel: string,
    body: unknown,
  ): AuthorizedWidgetCall | undefined {
    const call = callSchema.safeParse(body).data
    if (!call) return
    const match = permissions.find(
      (permission) =>
        permission.board === board &&
        permission.panel === panel &&
        Boolean(permission.approved) === Boolean(call.embedded) &&
        permission.transfer === call.transfer &&
        sameWidgetBinding(permission.grant, call),
    )
    if (!match || (call.watch && watchPins.get(match) !== call.watch)) return
    const { grant } = match
    const token = 'anonymous' in grant ? null : bearers[grant.credential]
    if (token === undefined) return
    return { url: grant.endpoint, token, body: call.body, watch: call.watch }
  }
  function pageApproved(board: string, panel: string) {
    return approvedBindings.some(
      (permission) =>
        permission.board === board &&
        permission.panel === panel &&
        permission.widget.mode === 'page',
    )
  }
  return {
    watchGroups,
    displayApproval,
    pageApproved,
    disclose,
    frameImages,
    authorize,
    requestApproval: (board: string, panel: string) =>
      permissions.find((permission) => permission.board === board && permission.panel === panel)
        ?.approved ?? false,
    reading: (board: string, panel: Panel) => bindings.get(board)?.get(panel),
  }
}

function contentPin(text: string) {
  return `sha256-${createHash('sha256').update(text).digest('base64')}`
}
