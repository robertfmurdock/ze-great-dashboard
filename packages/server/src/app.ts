import {
  authorizationForAuth,
  type BoardConfig,
  boardContractFor,
  boardSchemaModeline,
  type ClientEnv,
  type ClientIdentityResponse,
  hasReadingWidget,
  normalizeBoardLayout,
  requestDetail,
  securityDetailsResponseSchema,
  testHistoryHeader,
} from '@ze-great-dashboard/shared'
import type { Context } from 'hono'
import { Hono } from 'hono'
import { stringify as stringifyYaml } from 'yaml'
import {
  fetchGithubActionsPullRequestBuild,
  fetchGithubActionsPullRequestCandidates,
  fetchGithubActionsUpdateWorkflow,
  pullRequestHealthCapabilities,
} from './adapters/github-actions.ts'
import { fetchHttpValueFact, httpValueFact } from './adapters/http-value.ts'
import {
  deriveAllowlist,
  externalFrameRequest,
  obsoleteReadingClient,
  type PanelOperation,
  permitsPanelOperation,
  permitsPullRequestBuildBranch,
  sourceCredentials,
  type WidgetSettings,
  widgetAuthorizer,
} from './allowlist.ts'
import { assetPathId, type ServerConfig } from './config.ts'
import { type CredentialResolver, environmentCredentials } from './credentials.ts'
import { createGithubClient } from './github-auth.ts'
import {
  clientDiagnosticClaims,
  consoleLogger,
  destinationOrigin,
  requestId,
  type ServerLogger,
  serverDiagnosticContext,
} from './logger.ts'
import { type AccessTokenVerifier, accessDenied } from './oidc-auth.ts'
import { readPanelAdapter } from './panel-adapters.ts'
import { renderIndexHtml } from './render.ts'
import type { DeploymentSecurityState } from './security-posture.ts'
import { type Fetcher, TemplateCache } from './template.ts'
import { type AdapterResult, adapterRouteResponse } from './upstream.ts'
import { boundedJson, widgetExchange } from './widget-exchange.ts'
import { createWidgetFrame } from './widget-frame.ts'

export type AppDependencies = {
  widgetSettings?: WidgetSettings
  config: ServerConfig
  /**
   * Injected rather than imported, which is what makes the template behavior testable without a
   * network. The same reasoning applies to adapters in Stage 2.
   */
  fetcher?: Fetcher
  boardConfig?: BoardConfig
  /** Derived atomically with board admission at production startup. */
  allowlist?: Map<string, Set<PanelOperation>>
  /** Resolved at boot, never serialized into HTML or API payloads. */
  credentials?: CredentialResolver
  logger?: ServerLogger
  /** Present only when the board explicitly enables direct OIDC authentication. */
  accessTokenVerifier?: AccessTokenVerifier
  /** Public notice state resolved at startup. Blocked requests use createBlockedApp instead. */
  securityState?: DeploymentSecurityState
}

export type AppEnvironment = { Variables: { dashboardRequestId: string } }
type ObservationContext = {
  boardId: string
  panelId: string
  operation: string
  sourceName?: string
  sourceType?: string
  destination?: string
}

export function createApp(deps: AppDependencies): Hono<AppEnvironment> {
  const { config } = deps
  const contract = boardContractFor(config.prerelease)
  const app = new Hono<AppEnvironment>()

  const templates = new TemplateCache(deps.fetcher ?? globalThis.fetch)
  const selectedBoard =
    config.board ?? Object.keys(deps.boardConfig?.boards ?? {})[0] ?? 'ze-great-team'
  const allowlist =
    deps.allowlist ?? (deps.boardConfig ? deriveAllowlist(deps.boardConfig) : new Map())
  const credentials = sourceCredentials(deps.credentials ?? environmentCredentials())
  const githubClient = createGithubClient(credentials)
  const logger = deps.logger ?? consoleLogger
  const diagnosticContext = serverDiagnosticContext(
    config.serverRelease,
    assetPathId(config.assetPath),
  )

  app.use('/api/*', async (c, next) => {
    const id = requestId()
    c.set('dashboardRequestId', id)
    const started = performance.now()
    try {
      await next()
    } finally {
      c.header('x-dashboard-request-id', id)
      logger.log({
        event: 'api.request_completed',
        serverVersion: diagnosticContext.serverVersion,
        requestId: id,
        method: c.req.method,
        route: apiRouteTemplate(c.req.path),
        status: c.res.status,
        elapsedMs: Math.round(performance.now() - started),
      })
    }
  })
  app.use('/api/*', async (c, next) => {
    // Sandboxed frames have opaque origins. Reject before any provider work.
    if (
      (config.prerelease || c.req.path.startsWith('/api/panel/')) &&
      externalFrameRequest(c.req.raw.headers)
    )
      return c.json({ error: 'External request denied' }, 403)
    if (!deps.boardConfig?.auth) return next()
    // Direct construction is used in route tests, but must never accidentally turn an auth
    // configured production board into an open proxy.
    if (!deps.accessTokenVerifier)
      return c.json({ error: 'Authentication verification is unavailable.' }, 503)
    const authorization = c.req.header('authorization')
    if (!authorization?.startsWith('Bearer '))
      return c.json({ error: 'Authentication required.' }, 401)
    try {
      await deps.accessTokenVerifier(authorization.slice('Bearer '.length))
    } catch (error) {
      return c.json(
        { error: accessDenied(error) ? 'Access denied.' : 'Invalid access token.' },
        accessDenied(error) ? 403 : 401,
      )
    }
    return next()
  })
  app.onError((_error, c) => {
    const id = c.get('dashboardRequestId')
    logger.log({
      event: 'server.unhandled_exception',
      serverVersion: diagnosticContext.serverVersion,
      ...(id ? { requestId: id } : {}),
      operation: 'route-handler',
      ...clientDiagnosticClaims(c.req.raw.headers, diagnosticContext),
    })
    return c.json(
      { error: 'The dashboard could not complete this request.' },
      500,
      id ? { 'x-dashboard-request-id': id } : undefined,
    )
  })

  app.get('/health', (c) => c.json({ status: 'ok' }))

  // AUTHORIZATION_BOUNDARY: the public initial deployment is intentionally authless. Keep this
  // middleware immediately before dashboard/API routes so an Auth0 or gateway check can be added
  // without changing packaging, route handlers, or the client contract.
  app.get(`${config.proxyPath}/client`, (c) => {
    const identity: ClientIdentityResponse = {
      assetPath: config.assetPath,
      assetPathId: diagnosticContext.configuredAssetPathId,
      serverVersion: diagnosticContext.serverVersion,
    }
    return c.json(identity, 200, { 'cache-control': 'no-store' })
  })

  app.get('/', (c) => renderEntrypoint(c.req.raw, selectedBoard))
  const requests =
    contract.mode.widgets === 'enabled'
      ? widgetAuthorizer(deps.boardConfig, deps.widgetSettings)
      : undefined
  if (requests) {
    app.get('/widget/v2', createWidgetFrame(requests.frameImages))
    const exchange = widgetExchange(deps.fetcher ?? globalThis.fetch)
    app.post('/api/widget/:board/:panel', async (c) => {
      c.header('cache-control', 'no-store')
      if (c.req.header('content-type') !== 'application/json')
        return c.json({ state: 'error' }, 415)
      const input = await boundedJson(c.req.raw.body, 8192).catch(() => undefined)
      const call = requests.authorize(c.req.param('board'), c.req.param('panel'), input)
      if (!call) return c.json({ state: 'error' }, 403)
      return c.json({ ...(await exchange(call)), watch: call.watch })
    })
  }
  app.get('/boards/:board', (c) => renderEntrypoint(c.req.raw, c.req.param('board')))
  app.get('/api/boards/:board', (c) => {
    const board = deps.boardConfig?.boards[c.req.param('board')]
    if (!board) return c.notFound()
    if (requests) c.header('cache-control', 'no-store')
    const details = requests && c.req.header('x-dashboard-details') === '2'
    if (details) c.header('x-dashboard-details', '2')
    const requestDetails = requests && c.req.header('x-dashboard-request-details') === '2'
    if (requestDetails) c.header('x-dashboard-request-details', '2')
    const transfers = requestDetails && c.req.header('x-dashboard-transfer') === '1'
    if (transfers) c.header('x-dashboard-transfer', '1')
    const watch = requests && c.req.header('x-dashboard-watch') === '1'
    if (watch) c.header('x-dashboard-watch', '1')
    // The branch is public source metadata, not a credential. Returning it with the board lets
    // the browser keep histories separate when one panel's source branch changes.
    return c.json({
      ...board,
      watchGroups: watch ? requests.watchGroups(c.req.param('board')) : undefined,
      panels: board.panels.map((panel) => {
        if (panel.page)
          return {
            ...panel,
            page: { url: panel.page.url, approval: requests?.displayApproval(panel) },
          }
        if (panel.request_widget && requests?.pageApproved(c.req.param('board'), panel.id))
          return { ...panel, request_widget: { ...panel.request_widget, pageApproved: true } }
        const source = panel.source ? deps.boardConfig?.sources[panel.source] : undefined
        const branch = typeof source?.branch === 'string' ? source.branch : panel.branch
        const request = requestDetail(panel)
        if (request)
          return {
            ...panel,
            branch,
            detail_widget:
              requestDetails && (!request.transfer || transfers)
                ? {
                    ...panel.detail_widget,
                    approved: requests.requestApproval(c.req.param('board'), panel.id),
                  }
                : undefined,
            readingBinding: undefined,
          }
        if (hasReadingWidget(panel)) {
          if (
            c.req.header('x-dashboard-readings') !== '1' ||
            ((panel.detail_widget || panel.contributors_widget) && !details)
          )
            return {
              ...panel,
              branch,
              widget: undefined,
              contributors_widget: undefined,
              detail_widget: undefined,
              readingBinding: undefined,
            }
          return {
            ...panel,
            branch,
            readingBinding: requests?.reading(c.req.param('board'), panel) ?? null,
          }
        }
        return source && 'branch' in source && typeof source.branch === 'string'
          ? { ...panel, branch: source.branch }
          : panel
      }),
    })
  })
  app.get('/api/boards/:board/security', (c) => {
    const board = deps.boardConfig?.boards[c.req.param('board')]
    if (!board || !deps.boardConfig?.auth) return c.notFound()
    const policy = authorizationForAuth(deps.boardConfig.auth)
    return c.json(
      securityDetailsResponseSchema.parse({
        oidc: true,
        widgetRequests: board.panels.some((panel) => panel.request_widget || requestDetail(panel))
          ? requests?.disclose(c.req.param('board'), c.req.header('x-dashboard-transfer') === '1')
          : undefined,
        policy:
          policy.mode === 'claim'
            ? { mode: policy.mode, claim: policy.claim, match: policy.match }
            : { mode: policy.mode },
      }),
    )
  })
  const layoutDownload = (
    c: Context<AppEnvironment, '/api/boards/:board/rendered'>,
    mode: 'rendered' | 'authored',
  ) => {
    const boardName = c.req.param('board')
    const board = deps.boardConfig?.boards[boardName]
    if (!board || !deps.boardConfig) return c.notFound()

    const sourceNames = new Set(
      board.panels.flatMap((panel) => (panel.source ? [panel.source] : [])),
    )
    const sources = Object.fromEntries(
      [...sourceNames].flatMap((sourceName) => {
        const source = deps.boardConfig?.sources[sourceName]
        return source ? [[sourceName, source]] : []
      }),
    )
    const outputBoard = {
      ...board,
      panels: mode === 'authored' ? board.panels : normalizeBoardLayout(board.panels),
    }
    const outputConfig = {
      sources,
      boards: { [boardName]: outputBoard },
      ...(deps.boardConfig.security ? { security: deps.boardConfig.security } : {}),
    }

    const filenameBoard = safeDownloadFilename(boardName)
    return new Response(
      `${boardSchemaModeline(contract.schemaUrl(config.assetPath))}\n${stringifyYaml(outputConfig, { sortMapEntries: true })}`,
      {
        headers: {
          'content-type': 'text/yaml; charset=utf-8',
          'content-disposition': `attachment; filename="${filenameBoard}-layout-${mode}.yaml"`,
        },
      },
    )
  }
  app.get('/api/boards/:board/rendered', (c) => layoutDownload(c, 'rendered'))
  app.get('/api/boards/:board/authored', (c) => layoutDownload(c, 'authored'))
  app.get('/api/panel/:board/:panelId/facts/:factId', async (c) => {
    const boardName = c.req.param('board')
    const panelId = c.req.param('panelId')
    const factId = c.req.param('factId')
    const panel = deps.boardConfig?.boards[boardName]?.panels.find(
      (candidate) => candidate.id === panelId,
    )
    const fact =
      panel?.type === 'http-value' && panel.facts ? httpValueFact(panel, factId) : undefined
    if (!panel || !fact || !permitsPanelOperation(allowlist, boardName, panelId, 'read'))
      return rejected(c, { boardId: boardName, panelId, operation: 'read' })

    return observation(
      c,
      fetchHttpValueFact({
        panel,
        factId,
        requestHeaders: c.req.raw.headers,
        fetcher: deps.fetcher ?? globalThis.fetch,
      }),
      { boardId: boardName, panelId, operation: 'read', destination: fact.url },
    )
  })
  app.get('/api/panel/:board/:panelId/test-history', async (c) => {
    const boardName = c.req.param('board')
    const panelId = c.req.param('panelId')
    const panel = deps.boardConfig?.boards[boardName]?.panels.find(
      (candidate) => candidate.id === panelId,
    )
    const source = panel?.source ? deps.boardConfig?.sources[panel.source] : undefined
    if (!panel || !source || !permitsPanelOperation(allowlist, boardName, panelId, 'test-history'))
      return rejected(c, { boardId: boardName, panelId, operation: 'test-history' })
    const adapter = readPanelAdapter(panel, source)
    if (!adapter?.testHistory)
      return rejected(c, { boardId: boardName, panelId, operation: 'test-history' })
    return adapter.testHistory({
      panel,
      source,
      signal: c.req.raw.signal,
      requestHeaders: new Headers(),
      fetcher: deps.fetcher ?? globalThis.fetch,
      credentials,
      githubClient,
    })
  })

  app.get('/api/panel/:board/:panelId', async (c) => {
    const boardName = c.req.param('board')
    const panelId = c.req.param('panelId')
    const board = deps.boardConfig?.boards[boardName]
    const panel = board?.panels.find((candidate) => candidate.id === panelId)
    const source = panel?.source ? deps.boardConfig?.sources[panel.source] : undefined
    if (
      !panel ||
      (panel.type !== 'http-value' && !source) ||
      !permitsPanelOperation(allowlist, boardName, panelId, 'read')
    )
      return rejected(c, { boardId: boardName, panelId, operation: 'read' })

    if (panel.type === 'pull-request-health')
      return rejected(c, { boardId: boardName, panelId, operation: 'read' })
    if (panel.type === 'http-value' && panel.facts)
      return rejected(c, { boardId: boardName, panelId, operation: 'read' })
    const adapter = readPanelAdapter(panel, source)
    if (adapter?.fetch) {
      // A running pre-grant client could still forward the built-in response.
      if (obsoleteReadingClient(source, c.req.raw.headers))
        return c.json({ error: 'Reload with a current dashboard client' }, 409)
      // Older clients persist full responses in diagnostics. Only send names to clients requesting them.
      const result = adapter.fetch({
        panel:
          panel.contributors && c.req.query('contributors') !== 'names'
            ? { ...panel, contributors: false }
            : panel,
        source,
        requestHeaders: c.req.raw.headers,
        fetcher: deps.fetcher ?? globalThis.fetch,
        credentials,
        githubClient,
        allowGithubChecks: permitsPanelOperation(allowlist, boardName, panelId, 'check-runs'),
      })
      const response = await observation(c, result, {
        boardId: boardName,
        panelId,
        operation: 'read',
        ...(panel.source ? { sourceName: panel.source } : {}),
        ...(source ? { sourceType: source.type } : {}),
        destination: adapter.destination(panel, source),
      })
      if (hasReadingWidget(panel)) {
        response.headers.set('cache-control', 'no-store')
        const binding = requests?.reading(boardName, panel)
        if (binding) response.headers.set('x-dashboard-reading', binding)
      }
      if (requestDetail(panel)?.transfer) {
        response.headers.set('cache-control', 'no-store')
        const transfer = requests?.requestApproval(boardName, panel.id)
        if (transfer && c.req.header('x-dashboard-transfer') === '1')
          response.headers.set('x-dashboard-transfer', transfer)
      }
      if (adapter.testHistory) response.headers.set(testHistoryHeader, 'supported')
      return response
    }
    return c.notFound()
  })

  app.get('/api/panel/:board/:panelId/pull-requests', async (c) => {
    const resolved = pullRequestPanel(c.req.param('board'), c.req.param('panelId'), 'pull-requests')
    if (!resolved)
      return rejected(c, {
        boardId: c.req.param('board'),
        panelId: c.req.param('panelId'),
        operation: 'pull-requests',
      })
    return observation(
      c,
      fetchGithubActionsPullRequestCandidates({
        ...resolved,
        isCandidateBranch: (branch) =>
          permitsPullRequestBuildBranch(resolved.capabilities.panel, branch),
        requestHeaders: c.req.raw.headers,
        fetcher: deps.fetcher ?? globalThis.fetch,
        githubClient,
      }),
      {
        boardId: c.req.param('board'),
        panelId: c.req.param('panelId'),
        operation: 'pull-requests',
        sourceName: resolved.panel.source,
        sourceType: resolved.source.type,
        destination: 'https://api.github.com',
      },
    )
  })
  app.get('/api/panel/:board/:panelId/update-workflow/:workflow', async (c) => {
    const resolved = pullRequestPanel(
      c.req.param('board'),
      c.req.param('panelId'),
      'update-workflow',
    )
    const workflow = c.req.param('workflow')
    if (!resolved?.capabilities.configuredUpdateWorkflow(workflow))
      return rejected(c, {
        boardId: c.req.param('board'),
        panelId: c.req.param('panelId'),
        operation: 'update-workflow',
      })
    return observation(
      c,
      fetchGithubActionsUpdateWorkflow({
        ...resolved,
        workflow,
        requestHeaders: c.req.raw.headers,
        fetcher: deps.fetcher ?? globalThis.fetch,
        githubClient,
      }),
      {
        boardId: c.req.param('board'),
        panelId: c.req.param('panelId'),
        operation: 'update-workflow',
        sourceName: resolved.panel.source,
        sourceType: resolved.source.type,
        destination: 'https://api.github.com',
      },
    )
  })
  app.get('/api/panel/:board/:panelId/pull-request-build', async (c) => {
    const resolved = pullRequestPanel(
      c.req.param('board'),
      c.req.param('panelId'),
      'pull-request-build',
    )
    const branch = c.req.query('branch')
    if (!resolved || !branch || !permitsPullRequestBuildBranch(resolved.capabilities.panel, branch))
      return rejected(c, {
        boardId: c.req.param('board'),
        panelId: c.req.param('panelId'),
        operation: 'pull-request-build',
      })
    return observation(
      c,
      fetchGithubActionsPullRequestBuild({
        ...resolved,
        branch,
        requestHeaders: c.req.raw.headers,
        fetcher: deps.fetcher ?? globalThis.fetch,
        githubClient,
      }),
      {
        boardId: c.req.param('board'),
        panelId: c.req.param('panelId'),
        operation: 'pull-request-build',
        sourceName: resolved.panel.source,
        sourceType: resolved.source.type,
        destination: 'https://api.github.com',
      },
    )
  })

  function pullRequestPanel(boardName: string, panelId: string, operation: PanelOperation) {
    const panel = deps.boardConfig?.boards[boardName]?.panels.find(
      (candidate) => candidate.id === panelId,
    )
    const source = panel?.source ? deps.boardConfig?.sources[panel.source] : undefined
    const capabilities =
      panel?.type === 'pull-request-health' ? pullRequestHealthCapabilities(panel) : undefined
    if (!capabilities) return undefined
    return panel?.type === 'pull-request-health' &&
      source?.type === 'github-actions' &&
      permitsPanelOperation(allowlist, boardName, panelId, operation)
      ? { panel, source, capabilities }
      : undefined
  }

  function rejected(c: Context<AppEnvironment>, context: ObservationContext) {
    logger.log({
      event: 'api.operation_rejected',
      serverVersion: diagnosticContext.serverVersion,
      requestId: c.get('dashboardRequestId'),
      boardId: context.boardId,
      panelId: context.panelId,
      operation: context.operation,
      ...clientDiagnosticClaims(c.req.raw.headers, diagnosticContext),
    })
    return c.notFound()
  }

  async function observation(
    c: Context<AppEnvironment>,
    result: Promise<AdapterResult> | AdapterResult,
    context: ObservationContext,
  ) {
    const started = performance.now()
    const resolved = await result
    const adapted = await adapterRouteResponse(resolved)
    if (adapted.envelope?.state === 'error') {
      logger.log({
        event: 'panel.observation_failed',
        serverVersion: diagnosticContext.serverVersion,
        requestId: c.get('dashboardRequestId'),
        boardId: context.boardId,
        panelId: context.panelId,
        operation: context.operation,
        ...clientDiagnosticClaims(c.req.raw.headers, diagnosticContext),
        errorKind: adapted.envelope.error.kind,
        elapsedMs: Math.round(performance.now() - started),
        ...(context.sourceName ? { sourceName: context.sourceName } : {}),
        ...(context.sourceType ? { sourceType: context.sourceType } : {}),
        ...(destinationOrigin(context.destination)
          ? { destinationOrigin: destinationOrigin(context.destination) }
          : {}),
        ...(resolved.failure?.upstreamStatus
          ? { upstreamStatus: resolved.failure.upstreamStatus }
          : {}),
        ...(resolved.failure?.networkCode ? { networkCode: resolved.failure.networkCode } : {}),
      })
    }
    return adapted.response
  }

  async function renderEntrypoint(_request: Request, board: string): Promise<Response> {
    const template = await templates.get(config.assetPath)
    const env: ClientEnv = {
      assetPath: config.assetPath,
      assetPathId: diagnosticContext.configuredAssetPathId,
      proxyPath: config.proxyPath,
      ...contract.mode.clientEnv,
      board,
      ...(deps.boardConfig?.auth
        ? {
            auth: {
              issuer: deps.boardConfig.auth.issuer,
              clientId: deps.boardConfig.auth.client_id,
              audience: deps.boardConfig.auth.audience,
            },
          }
        : {}),
      ...(deps.securityState === 'warning' ? { security: 'warning' as const } : {}),
    }

    return new Response(renderIndexHtml(template, env), {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        // A publisher can redirect its same-origin-capable frame to any board.
        ...(requests && { 'content-security-policy': "frame-ancestors 'none'" }),
        // Configuration must be able to change on a dime, so the entrypoint is never cached.
        // The assets it references are immutable and cached hard; this document is not.
        'cache-control': 'no-store',
      },
    })
  }

  return app
}

/** Reduce an incoming API path to a bounded route label; dynamic segments and query values never enter logs. */
function apiRouteTemplate(path: string): string {
  if (/^\/api\/widget\/[^/]+\/[^/]+$/.test(path)) return '/api/widget/:board/:panel'
  if (path === '/api/boards' || /^\/api\/boards\/[^/]+$/.test(path)) return '/api/boards/:board'
  if (/^\/api\/boards\/[^/]+\/security$/.test(path)) return '/api/boards/:board/security'
  if (/^\/api\/boards\/[^/]+\/(rendered|authored)$/.test(path)) return '/api/boards/:board/:layout'
  if (/^\/api\/panel\/[^/]+\/[^/]+\/facts\/[^/]+$/.test(path))
    return '/api/panel/:board/:panelId/facts/:factId'
  if (/^\/api\/panel\/[^/]+\/[^/]+\/test-history$/.test(path))
    return '/api/panel/:board/:panelId/test-history'
  if (/^\/api\/panel\/[^/]+\/[^/]+\/pull-requests$/.test(path))
    return '/api/panel/:board/:panelId/pull-requests'
  if (/^\/api\/panel\/[^/]+\/[^/]+\/update-workflow\/[^/]+$/.test(path))
    return '/api/panel/:board/:panelId/update-workflow/:workflow'
  if (/^\/api\/panel\/[^/]+\/[^/]+\/pull-request-build$/.test(path))
    return '/api/panel/:board/:panelId/pull-request-build'
  if (/^\/api\/panel\/[^/]+\/[^/]+$/.test(path)) return '/api/panel/:board/:panelId'
  return '/api/:unmatched'
}

function safeDownloadFilename(value: string): string {
  const sanitized = value.replace(/[\\/\r\n"%*:|<>?]/g, '_').trim()
  return sanitized || 'board'
}
