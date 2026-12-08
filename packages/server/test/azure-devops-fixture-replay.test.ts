import { mint } from '@continuous-excellence/testmints-js/vitest'
import { envelopeSchema, pipelineStatusSchema } from '@ze-great-dashboard/shared'
import { describe, expect, test, vi } from 'vitest'
import cancelled from '../../../fixtures/azure-devops/cancelled.json'
import failed from '../../../fixtures/azure-devops/failed.json'
import noRuns from '../../../fixtures/azure-devops/no-runs.json'
import passed from '../../../fixtures/azure-devops/passed.json'
import queued from '../../../fixtures/azure-devops/queued.json'
import running from '../../../fixtures/azure-devops/running.json'
import unauthorized from '../../../fixtures/azure-devops/unauthorized.json'
import warning from '../../../fixtures/azure-devops/warning.json'
import { RECENT_RUN_WINDOW } from '../src/adapters/run-precedence.ts'
import { createApp } from '../src/app.ts'
import { loadConfig } from '../src/config.ts'

type CapturedResponse = {
  url: string
  status: number
  date: string
  body: unknown
}

function replayCapture(builds: CapturedResponse, definition: number, timeline?: CapturedResponse) {
  const capturedBuildUrl = new URL(builds.url)
  const [, organization, project] = capturedBuildUrl.pathname.split('/')
  const branch = capturedBuildUrl.searchParams.get('branchName') ?? undefined
  // Capture filters select historical cases. The dashboard always asks for the latest build.
  capturedBuildUrl.searchParams.delete('resultFilter')
  capturedBuildUrl.searchParams.delete('statusFilter')
  capturedBuildUrl.searchParams.set('definitions', String(definition))
  // Captures asked for one build. A one-build list is an equally valid page for the dashboard's
  // bounded recent-run window, so the replay answers the dashboard's real request with it.
  capturedBuildUrl.searchParams.set('$top', String(RECENT_RUN_WINDOW))
  capturedBuildUrl.searchParams.sort()

  const responses = new Map([[capturedBuildUrl.href, builds]])
  if (timeline) responses.set(timeline.url, timeline)
  const fetcher = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input))
    url.searchParams.sort()
    const capture = responses.get(url.href)
    if (!capture) throw new Error(`Unexpected fixture request: ${url}`)
    return Response.json(capture.body, {
      status: capture.status,
      headers: { date: capture.date },
    })
  })

  const app = createApp({
    config: loadConfig({ ASSET_PATH: 'https://assets.example.test/dashboard/replay' }),
    credentials: { get: (name) => (name === 'ADO_PAT' ? 'offline-fixture-only' : undefined) },
    boardConfig: {
      sources: {
        ado: { type: 'azure-devops', organization, project, branch, token_env: 'ADO_PAT' },
      },
      boards: {
        replay: {
          panels: [
            { id: 'pipeline', type: 'pipeline-status', source: 'ado', pipeline: definition },
          ],
        },
      },
    },
    fetcher,
  })
  return {
    app,
    fetcher,
    expectedUrls: [...responses.keys()],
    projectUrl: `${capturedBuildUrl.origin}/${organization}/${project}`,
  }
}

type Build = {
  id: number
  buildNumber: string
  status: string
  result?: string
  startTime?: string
  lastChangedDate: string
  sourceBranch: string
  definition: { id: number }
}

function setupBuild(capture: {
  builds: CapturedResponse & { body: { value: Build[] } }
  timeline?: CapturedResponse
}) {
  const build = capture.builds.body.value[0]
  if (!build) throw new Error('Expected a build in the captured response')
  return {
    ...replayCapture(capture.builds, build.definition.id, capture.timeline),
    build,
    observedAt: new Date(capture.builds.date).toISOString(),
  }
}

async function verifyBuild(
  response: Response,
  { build, observedAt, projectUrl, fetcher, expectedUrls }: ReturnType<typeof setupBuild>,
  status: string,
) {
  expect(response.status).toBe(200)
  const envelope = envelopeSchema.parse(await response.json())
  expect(envelope).toMatchObject({
    state: 'ok',
    observedAt,
    link: `${projectUrl}/_build/results?buildId=${build.id}`,
  })
  if (envelope.state !== 'ok') throw new Error('Expected pipeline evidence')
  const signal = pipelineStatusSchema.parse(envelope.signal)
  expect(signal).toMatchObject({
    type: 'pipeline-status',
    status,
    rawStatus: build.result ?? build.status,
    sourceRunId: String(build.id),
    name: build.buildNumber,
    branch: build.sourceBranch,
    sourceUpdatedAt: build.lastChangedDate,
  })
  expect(signal.runStartedAt).toBe(build.startTime)
  expect(
    fetcher.mock.calls.map(([input]) => {
      const url = new URL(String(input))
      url.searchParams.sort()
      return url.href
    }),
  ).toEqual(expectedUrls)
  return signal
}

describe('Azure DevOps Build API captures through the panel route', () => {
  for (const { label, capture, status } of [
    { label: 'successful', capture: passed, status: 'passed' },
    { label: 'failed', capture: failed, status: 'failed' },
    { label: 'partially successful', capture: warning, status: 'warning' },
    { label: 'canceled', capture: cancelled, status: 'cancelled' },
  ] as const) {
    test(
      `reports the ${label} build with its source evidence`,
      mint({
        setup: () => setupBuild(capture),
        exercise: ({ app }) => app.request('/api/panel/replay/pipeline'),
        verify: async (response, input) => {
          const signal = await verifyBuild(response, input, status)
          expect(signal.activity).toBeUndefined()
        },
      }),
    )
  }

  test(
    'reports a not-started build as queued without reading its Timeline',
    mint({
      // The capture retains the queued build's Timeline; a queued build no longer requests it.
      setup: () => setupBuild({ builds: queued.builds }),
      exercise: ({ app }) => app.request('/api/panel/replay/pipeline'),
      verify: async (response, input) => {
        const signal = await verifyBuild(response, input, 'queued')
        expect(signal.activity).toBeUndefined()
      },
    }),
  )

  test(
    'reports the active Timeline step with its parent while a build is running',
    mint({
      setup: () => {
        // The retained Timeline lists a pending record, the active phase, and its parent.
        const [, activePhase, parentStage] = running.timeline.body.records
        if (!activePhase || !parentStage) throw new Error('Expected the captured phase and stage')
        return { ...setupBuild(running), activePhase, parentStage }
      },
      exercise: ({ app }) => app.request('/api/panel/replay/pipeline'),
      verify: async (response, input) => {
        const signal = await verifyBuild(response, input, 'running')
        expect(signal.activity).toEqual({
          kind: 'step',
          name: input.activePhase.name,
          parent: input.parentStage.name,
        })
      },
    }),
  )

  for (const { capture, kind } of [
    { capture: noRuns, kind: 'no-runs' },
    { capture: unauthorized, kind: 'unauthorized' },
  ] as const) {
    test(
      `reports ${kind} with a link to the project build page`,
      mint({
        setup: () => {
          const { builds } = capture
          const definition = Number(new URL(builds.url).searchParams.get('definitions'))
          return {
            ...replayCapture(builds, definition),
            observedAt: new Date(builds.date).toISOString(),
          }
        },
        exercise: ({ app }) => app.request('/api/panel/replay/pipeline'),
        verify: async (response, { observedAt, projectUrl }) => {
          expect(response.status).toBe(200)
          expect(envelopeSchema.parse(await response.json())).toMatchObject({
            state: 'error',
            observedAt,
            link: `${projectUrl}/_build`,
            error: { kind },
          })
        },
      }),
    )
  }
})
