import { mint } from '@continuous-excellence/testmints-js/vitest'
import { envelopeSchema, pipelineStatusSchema } from '@ze-great-dashboard/shared'
import { describe, expect, test, vi } from 'vitest'
import {
  type PipelineAdapterContract,
  pipelineAdapterApp,
} from './pipeline-adapter-contract-helper.ts'

const credentials = (name: string): PipelineAdapterContract['credentials'] => ({
  get: (candidate) => (candidate === name ? 'controlled-server-only-secret' : undefined),
})

const githubLifecycles = {
  queued: { status: 'pending', conclusion: null },
  running: { status: 'in_progress', conclusion: null },
  failed: { status: 'completed', conclusion: 'failure' },
} as const

const gitlabLifecycles = { queued: 'pending', running: 'running', failed: 'failed' } as const

const adoLifecycles = {
  queued: { status: 'notStarted', result: null },
  running: { status: 'inProgress', result: null },
  failed: { status: 'completed', result: 'failed' },
} as const

const adapters: PipelineAdapterContract[] = [
  {
    name: 'GitHub Actions',
    boardConfig: {
      sources: {
        github: {
          type: 'github-actions',
          repo: 'example-org/example-repo',
          token_env: 'GITHUB_TOKEN',
        },
      },
      boards: {
        controlled: {
          panels: [
            { id: 'pipeline', type: 'pipeline-status', source: 'github', pipeline: 'build.yml' },
          ],
        },
      },
    },
    credentials: credentials('GITHUB_TOKEN'),
    successfulUpstream: {
      workflow_runs: [
        {
          id: 101,
          status: 'completed',
          conclusion: 'success',
          name: 'Build',
          html_url: 'https://github.com/example-org/example-repo/actions/runs/101?attempt=2#detail',
          updated_at: '2026-10-05T12:02:00Z',
        },
      ],
    },
    expected: {
      panelId: 'pipeline',
      status: 'passed',
      sourceRunId: '101',
      link: 'https://github.com/example-org/example-repo/actions/runs/101?attempt=2#detail',
    },
    runListing: (runs) => ({
      workflow_runs: runs.map((run) => ({
        id: run.id,
        ...githubLifecycles[run.lifecycle],
        name: 'Build',
        html_url: `https://github.com/example-org/example-repo/actions/runs/${run.id}`,
        created_at: run.startedAt,
        run_started_at: run.startedAt,
        updated_at: run.startedAt,
      })),
    }),
  },
  {
    name: 'GitLab CI',
    boardConfig: {
      sources: {
        gitlab: {
          type: 'gitlab-ci',
          project: 'group/platform/service',
          token_env: 'GITLAB_TOKEN',
          url: 'https://gitlab.example.test/gitlab',
        },
      },
      boards: {
        controlled: {
          panels: [{ id: 'pipeline', type: 'pipeline-status', source: 'gitlab' }],
        },
      },
    },
    credentials: credentials('GITLAB_TOKEN'),
    successfulUpstream: [
      {
        id: 202,
        name: 'Build',
        status: 'success',
        ref: 'main',
        created_at: '2026-10-05T12:00:00Z',
        updated_at: '2026-10-05T12:02:00Z',
        web_url: 'https://gitlab.example.test/gitlab/group/platform/service/-/pipelines/202',
      },
    ],
    expected: {
      panelId: 'pipeline',
      status: 'passed',
      sourceRunId: '202',
      link: 'https://gitlab.example.test/gitlab/group/platform/service/-/pipelines/202',
    },
    runListing: (runs) =>
      runs.map((run) => ({
        id: run.id,
        name: 'Build',
        status: gitlabLifecycles[run.lifecycle],
        ref: 'main',
        created_at: run.startedAt,
        updated_at: run.startedAt,
        web_url: `https://gitlab.example.test/gitlab/group/platform/service/-/pipelines/${run.id}`,
      })),
  },
  {
    name: 'Azure DevOps',
    boardConfig: {
      sources: {
        ado: {
          type: 'azure-devops',
          organization: 'example-org',
          project: 'Example Project',
          token_env: 'ADO_PAT',
        },
      },
      boards: {
        controlled: {
          panels: [{ id: 'pipeline', type: 'pipeline-status', source: 'ado', pipeline: 42 }],
        },
      },
    },
    credentials: credentials('ADO_PAT'),
    successfulUpstream: {
      value: [
        {
          id: 303,
          buildNumber: '20261005.1',
          status: 'completed',
          result: 'succeeded',
          sourceBranch: 'refs/heads/main',
          startTime: '2026-10-05T12:00:00Z',
          finishTime: '2026-10-05T12:02:00Z',
          lastChangedDate: '2026-10-05T12:02:00Z',
        },
      ],
    },
    expected: {
      panelId: 'pipeline',
      status: 'passed',
      sourceRunId: '303',
      link: 'https://dev.azure.com/example-org/Example%20Project/_build/results?buildId=303',
    },
    runListing: (runs) => ({
      value: runs.map((run) => ({
        id: run.id,
        buildNumber: `20261005.${run.id}`,
        ...adoLifecycles[run.lifecycle],
        sourceBranch: 'refs/heads/main',
        startTime: run.startedAt,
        lastChangedDate: run.startedAt,
      })),
    }),
  },
]

const responseHeaders = {
  date: 'Mon, 05 Oct 2026 12:03:00 GMT',
  etag: 'W/"controlled"',
  'last-modified': 'Mon, 05 Oct 2026 12:02:00 GMT',
  'cache-control': 'max-age=60',
}

function upstream(body: unknown, status = 200, headers = responseHeaders): typeof fetch {
  return vi.fn(
    async () =>
      new Response(status === 304 ? null : JSON.stringify(body), {
        status,
        headers,
      }),
  ) as unknown as typeof fetch
}

describe('the pipeline-status route contract', () => {
  for (const adapter of adapters) {
    describe(adapter.name, () => {
      test(
        'returns schema-valid public pipeline evidence with its canonical source run link',
        mint({
          setup: () => ({
            adapter,
            app: pipelineAdapterApp(adapter, upstream(adapter.successfulUpstream)),
          }),
          exercise: ({ app }) => app.request('/api/panel/controlled/pipeline'),
          verify: async (response, { adapter }) => {
            const envelope = envelopeSchema.parse(await response.json())

            expect(response.status).toBe(200)
            expect(envelope).toMatchObject({
              panelId: adapter.expected.panelId,
              state: 'ok',
              link: adapter.expected.link,
            })
            if (envelope.state !== 'ok')
              throw new Error('expected a successful controlled observation')
            expect(pipelineStatusSchema.parse(envelope.signal)).toMatchObject({
              type: 'pipeline-status',
              status: adapter.expected.status,
              sourceRunId: adapter.expected.sourceRunId,
            })
          },
        }),
      )

      test(
        'keeps the newest started run on the panel while it runs, ahead of a newer queued run',
        mint({
          setup: () => {
            const running = {
              id: 2,
              lifecycle: 'running',
              startedAt: '2026-10-05T12:00:00Z',
            } as const
            const queued = {
              id: 3,
              lifecycle: 'queued',
              startedAt: '2026-10-05T12:05:00Z',
            } as const
            const fetcher = upstream(adapter.runListing([queued, running]))
            return { running, app: pipelineAdapterApp(adapter, fetcher) }
          },
          exercise: ({ app }) => app.request('/api/panel/controlled/pipeline'),
          verify: async (response, { running }) => {
            const envelope = envelopeSchema.parse(await response.json())
            if (envelope.state !== 'ok') throw new Error('expected a successful observation')
            expect(pipelineStatusSchema.parse(envelope.signal)).toMatchObject({
              status: 'running',
              sourceRunId: String(running.id),
              runStartedAt: running.startedAt,
            })
          },
        }),
      )

      test(
        'keeps the newest finished result on the panel while a newer run waits to start',
        mint({
          setup: () => {
            // The stuck run is older than the finished one, so it must not regain the panel.
            const stuck = {
              id: 1,
              lifecycle: 'running',
              startedAt: '2026-10-05T11:00:00Z',
            } as const
            const failed = {
              id: 2,
              lifecycle: 'failed',
              startedAt: '2026-10-05T12:00:00Z',
            } as const
            const queued = {
              id: 3,
              lifecycle: 'queued',
              startedAt: '2026-10-05T12:05:00Z',
            } as const
            const fetcher = upstream(adapter.runListing([queued, failed, stuck]))
            return { failed, app: pipelineAdapterApp(adapter, fetcher) }
          },
          exercise: ({ app }) => app.request('/api/panel/controlled/pipeline'),
          verify: async (response, { failed }) => {
            const envelope = envelopeSchema.parse(await response.json())
            if (envelope.state !== 'ok') throw new Error('expected a successful observation')
            expect(pipelineStatusSchema.parse(envelope.signal)).toMatchObject({
              status: 'failed',
              sourceRunId: String(failed.id),
            })
          },
        }),
      )

      test(
        'reports a run as queued, without a start, when no run has started',
        mint({
          setup: () => {
            const queued = {
              id: 3,
              lifecycle: 'queued',
              startedAt: '2026-10-05T12:05:00Z',
            } as const
            const fetcher = upstream(adapter.runListing([queued]))
            return { queued, app: pipelineAdapterApp(adapter, fetcher) }
          },
          exercise: ({ app }) => app.request('/api/panel/controlled/pipeline'),
          verify: async (response, { queued }) => {
            const envelope = envelopeSchema.parse(await response.json())
            if (envelope.state !== 'ok') throw new Error('expected a successful observation')
            const signal = pipelineStatusSchema.parse(envelope.signal)
            expect(signal).toMatchObject({ status: 'queued', sourceRunId: String(queued.id) })
            expect(signal).not.toHaveProperty('runStartedAt')
          },
        }),
      )

      test(
        'relays upstream cache metadata and browser validators',
        mint({
          setup: () => {
            const fetcher = upstream(adapter.successfulUpstream)
            return { app: pipelineAdapterApp(adapter, fetcher), fetcher }
          },
          exercise: ({ app }) =>
            app.request('/api/panel/controlled/pipeline', {
              headers: {
                'if-none-match': 'W/"browser"',
                'if-modified-since': 'Sun, 04 Oct 2026 12:00:00 GMT',
              },
            }),
          verify: (response, { fetcher }) => {
            const requestHeaders = vi.mocked(fetcher).mock.calls[0]?.[1]?.headers

            expect(response.status).toBe(200)
            for (const [name, value] of Object.entries(responseHeaders))
              expect(response.headers.get(name)).toBe(value)
            expect(requestHeaders).toBeInstanceOf(Headers)
            expect((requestHeaders as Headers).get('if-none-match')).toBe('W/"browser"')
            expect((requestHeaders as Headers).get('if-modified-since')).toBe(
              'Sun, 04 Oct 2026 12:00:00 GMT',
            )
          },
        }),
      )

      test(
        'preserves an upstream 304',
        mint({
          setup: () => ({ app: pipelineAdapterApp(adapter, upstream(null, 304)) }),
          exercise: ({ app }) => app.request('/api/panel/controlled/pipeline'),
          verify: async (response) => {
            expect(response.status).toBe(304)
            expect(response.headers.get('etag')).toBe('W/"controlled"')
            expect(await response.text()).toBe('')
          },
        }),
      )

      test(
        'renders upstream unauthorized access as a non-disclosing public envelope',
        mint({
          setup: () => ({
            app: pipelineAdapterApp(
              adapter,
              upstream('raw upstream detail: controlled-server-only-secret', 401),
            ),
            adapter,
          }),
          exercise: ({ app }) => app.request('/api/panel/controlled/pipeline'),
          verify: async (response, { adapter }) => {
            const text = await response.text()
            const envelope = envelopeSchema.parse(JSON.parse(text))

            expect(response.status).toBe(200)
            expect(envelope).toMatchObject({
              panelId: adapter.expected.panelId,
              state: 'error',
              error: { kind: 'unauthorized' },
            })
            expect(text).not.toContain('controlled-server-only-secret')
            expect(text).not.toContain('raw upstream detail')
          },
        }),
      )

      test(
        'rejects undeclared panels before making an upstream request',
        mint({
          setup: () => {
            const fetcher = vi.fn() as unknown as typeof fetch
            return { app: pipelineAdapterApp(adapter, fetcher), fetcher }
          },
          exercise: ({ app }) => app.request('/api/panel/controlled/not-declared'),
          verify: (response, { fetcher }) => {
            expect(response.status).toBe(404)
            expect(fetcher).not.toHaveBeenCalled()
          },
        }),
      )
    })
  }
})
