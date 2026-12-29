import { mint } from '@continuous-excellence/testmints-js/vitest'
import { render, screen } from '@testing-library/react'
import type { Envelope, Panel, PipelineStatus } from '@ze-great-dashboard/shared/browser'
import { act, Profiler } from 'react'
import { afterEach, describe, expect, it, test, vi } from 'vitest'
import * as reports from '../src/GithubChecks.tsx'
import { PipelinePanel } from '../src/PipelinePanel.tsx'
import type { PanelProps } from '../src/panel-props.ts'

const panel: Panel = { id: 'build', type: 'pipeline-status' }

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('PipelinePanel', () => {
  test(
    'discloses a GitHub-rejected older response as historical evidence, not loading or attention',
    mint({
      setup: () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-08-28T12:00:00.000Z'))
        return {
          rejectedPipeline: {
            status: 'failed' as const,
            sourceUpdatedAt: '2026-08-28T11:30:00.000Z',
            link: 'https://github.com/example/repo/actions/runs/2',
            github: true,
          },
        }
      },
      exercise: ({ rejectedPipeline }) =>
        render(
          <PipelinePanel panel={panel} envelope={undefined} rejectedPipeline={rejectedPipeline} />,
        ).container,
      verify: (rendered, { rejectedPipeline }) => {
        expect(screen.getByText('Failed')).toBeTruthy()
        expect(screen.getByText(/GitHub returned an older result; checking again/)).toBeTruthy()
        expect(screen.getByText(/Last confirmed 30m ago/)).toBeTruthy()
        const incident = screen.getByRole('link', { name: 'GitHub API report' })
        expect(incident.getAttribute('href')).toBe(
          'https://github.com/orgs/community/discussions/206725',
        )
        expect(incident.getAttribute('target')).toBe('_blank')
        expect(incident.getAttribute('rel')).toBe('noopener noreferrer')
        const source = rendered.querySelector('[data-panel-link]')
        expect(source?.getAttribute('href')).toBe(rejectedPipeline.link)
        expect(rendered.querySelector('[data-panel]')?.hasAttribute('aria-busy')).toBe(false)
        expect(
          rendered.querySelector('[data-panel]')?.getAttribute('data-attention-active'),
        ).toBeNull()
      },
    }),
  )
})

describe('run panel test evidence composition', () => {
  test(
    'a failed build discloses a possibly partial passing count',
    mint({
      setup: () => {
        const total = 579
        const observedAt = '2026-11-02T15:00:00.000Z'
        return {
          total,
          envelope: {
            panelId: panel.id,
            state: 'ok',
            observedAt,
            link: null,
            signal: {
              type: 'pipeline-status',
              status: 'failed',
              rawStatus: 'failure',
              name: 'Build',
              testResults: {
                state: 'ok',
                observedAt,
                signal: {
                  type: 'test-count',
                  status: 'reported',
                  total,
                  passed: total,
                  failed: 0,
                  successful: false,
                },
              },
            },
          } satisfies Envelope,
        }
      },
      exercise: ({ envelope }) => render(<PipelinePanel panel={panel} envelope={envelope} />),
      verify: ({ container }, { total }) => {
        expect(screen.getByText('Failed')).toBeTruthy()
        expect(container.textContent).toContain(`${total} tests · ⚠ May be partial`)
        expect(container.textContent).not.toContain(`✓ ${total}`)
      },
    }),
  )

  test(
    'keeps build status and its test evidence in the same panel',
    mint({
      setup: () => {
        const total = 37
        return {
          total,
          envelope: {
            panelId: panel.id,
            state: 'ok',
            observedAt: '2026-11-02T15:00:00.000Z',
            link: null,
            signal: {
              type: 'pipeline-status',
              status: 'passed',
              rawStatus: 'success',
              name: 'Build',
              testResults: {
                state: 'ok',
                observedAt: '2026-11-02T15:00:00.000Z',
                signal: { type: 'test-count', status: 'reported', total },
              },
            },
          } satisfies Envelope,
        }
      },
      exercise: ({ envelope }) => render(<PipelinePanel panel={panel} envelope={envelope} />),
      verify: (_result, { total }) => {
        expect(screen.getByText('Passed')).toBeTruthy()
        expect(screen.getByText(`${total} tests`)).toBeTruthy()
      },
    }),
  )
})

describe('pipeline running treatment composition', () => {
  const envelope = () => ({
    panelId: 'build',
    state: 'ok' as const,
    observedAt: '2026-08-24T14:00:00.000Z',
    link: 'https://example.com/run',
    signal: {
      type: 'pipeline-status' as const,
      status: 'running' as const,
      rawStatus: 'in_progress',
      name: 'Build',
      runStartedAt: '2026-08-24T13:58:00.000Z',
      estimatedDurationMs: 300_000,
    },
  })
  function gradleReport(observedAt: string) {
    const commit = 'a'.repeat(40)
    const check = {
      id: '1',
      name: 'Gradle',
      commit,
      status: 'in_progress',
      conclusion: null,
      provider: null,
      title: null,
      summary: 'Compiling',
      detailsLink: null,
      startedAt: '2026-08-24T13:54:00.000Z',
      completedAt: null,
    }
    return {
      state: 'ok' as const,
      observedAt,
      commit,
      checks: [check],
      missingNames: [],
      ambiguousWorkflowRuns: false,
      moreRunsReported: false,
    }
  }

  for (const animation of ['telemetry-bloom', 'signal-field'] as const)
    test(
      `${animation} advances without rendering the GitHub report again`,
      mint({
        setup: () => {
          vi.useFakeTimers()
          const build = envelope()
          vi.setSystemTime(new Date(build.observedAt))
          const renders = vi.spyOn(reports, 'GithubChecks')
          const { container } = render(
            <PipelinePanel
              panel={{
                ...panel,
                running_animation: animation,
                github_checks: { names: ['Gradle'], progress: ['Gradle'] },
              }}
              envelope={{
                ...build,
                signal: { ...build.signal, githubChecks: gradleReport(build.observedAt) },
              }}
            />,
          )
          const field = container.querySelector<HTMLElement>(
            '[data-running-field], [data-running-progress]',
          )
          const progress = () =>
            Number.parseFloat(field?.style.getPropertyValue('--running-progress') ?? '')
          return {
            renders,
            initialRenders: renders.mock.calls.length,
            progress,
            initial: progress(),
          }
        },
        exercise: ({ progress }) => {
          act(() => vi.advanceTimersByTime(100))
          return progress()
        },
        verify: (current, { initial, renders, initialRenders }) => {
          expect(current).toBeGreaterThan(initial)
          expect(screen.getByRole('note').textContent).toBe('Compiling')
          expect(initialRenders).toBeGreaterThan(0)
          expect(renders).toHaveBeenCalledTimes(initialRenders)
        },
      }),
    )
  test(
    'refreshes the check read without dating the report or moving either start',
    mint({
      setup: () => {
        const build = envelope()
        vi.setSystemTime(new Date(build.observedAt))
        const reading = (observedAt: string) => (
          <PipelinePanel
            panel={{ ...panel, github_checks: { names: ['Gradle'], progress: ['Gradle'] } }}
            envelope={{
              ...build,
              signal: {
                ...build.signal,
                runStartedAt: '2026-08-24T13:52:00.000Z',
                githubChecks: gradleReport(observedAt),
              },
            }}
          />
        )
        const view = render(reading('2026-08-24T13:58:00.000Z'))
        return {
          view,
          initial: view.container.textContent,
          refreshed: reading(build.observedAt),
        }
      },
      exercise: ({ view, refreshed }) => view.rerender(refreshed),
      verify: (_, { initial }) => {
        expect(initial).toContain('Checks read 2m ago')
        expect(screen.getByText('Checks read just now')).toBeTruthy()
        expect(initial).toContain('Check started 6m ago')
        expect(initial).toContain('Started 8m ago')
        expect(screen.getByText('Started 8m ago')).toBeTruthy()
        expect(screen.getByText(/Check started 6m ago/)).toBeTruthy()
        expect(screen.getByText('Report time unknown')).toBeTruthy()
        expect(screen.getByRole('note').textContent).toBe('Compiling')
      },
    }),
  )
  it(
    'renders a completed warning with its label, duration, and source link',
    mint({
      setup: () => {
        return {
          element: (
            <PipelinePanel
              panel={panel}
              envelope={{
                ...envelope(),
                signal: {
                  ...envelope().signal,
                  status: 'warning',
                  rawStatus: 'partiallySucceeded',
                  durationMs: 207_000,
                },
              }}
            />
          ),
        }
      },
      exercise: ({ element }) => render(element).container,
      verify: (rendered) => {
        expect(rendered.textContent).toContain('⚠ Warning')
        expect(rendered.textContent).toContain('Took 3m 27s')
        expect(rendered.querySelector('[data-panel-link]')).not.toBeNull()
        expect(rendered.querySelector('[data-running-field]')).toBeNull()
      },
    }),
  )

  for (const animation of [
    'telemetry-bloom',
    'release-transit',
    'status-weather',
    'falling-shapes',
    'snowman',
    'flight-path',
  ] as const)
    it(
      `composes ${animation} with timing and a source link`,
      mint({
        setup: () => ({ animation, input: envelope() }),
        exercise: ({ animation, input }) =>
          render(
            <PipelinePanel panel={{ ...panel, running_animation: animation }} envelope={input} />,
          ),
        verify: ({ container }, { animation, input }) => {
          expect(container.querySelector(`[data-animation="${animation}"]`)).not.toBeNull()
          expect(container.textContent).toContain('Elapsed')
          expect(container.querySelector('[data-panel-link]')?.getAttribute('href')).toBe(
            input.link,
          )
        },
      }),
    )

  it(
    'chooses a visible treatment at random by default',
    mint({
      setup: () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.99)
        return { element: <PipelinePanel panel={panel} envelope={envelope()} /> }
      },
      exercise: ({ element }) => render(element).container,
      verify: (running) => {
        expect(running.querySelector('[data-animation="flight-path"]')).not.toBeNull()
      },
    }),
  )

  for (const { situation, status, animation, now, age } of [
    {
      situation: 'the build finishes',
      status: 'passed',
      animation: 'telemetry-bloom',
      now: '14:00:48',
      age: 'Last update 1m ago',
    },
    {
      situation: 'animation is disabled',
      status: 'running',
      animation: 'off',
      now: '14:00:58',
      age: 'Started 3m ago',
    },
  ] as const)
    test(
      `stops animation updates but keeps the age current when ${situation}`,
      mint({
        setup: () => {
          vi.useFakeTimers()
          const build = envelope()
          vi.setSystemTime(new Date(`2026-08-24T${now}.000Z`))
          const commits = vi.fn()
          const view = (props: PanelProps) => (
            <Profiler id="pipeline" onRender={commits}>
              <PipelinePanel {...props} />
            </Profiler>
          )
          const { rerender } = render(
            view({
              panel: { ...panel, running_animation: 'telemetry-bloom' },
              envelope: build,
            }),
          )
          rerender(
            view({
              panel: { ...panel, running_animation: animation },
              envelope: {
                ...build,
                signal: { ...build.signal, status, sourceUpdatedAt: '2026-08-24T13:59:50.000Z' },
              },
            }),
          )
          commits.mockClear()
          return { commits }
        },
        exercise: ({ commits }) => {
          act(() => vi.advanceTimersByTime(1000))
          const idleCommits = commits.mock.calls.length
          act(() => vi.advanceTimersByTime(1000))
          return idleCommits
        },
        verify: (idleCommits) => {
          expect(idleCommits).toBe(0)
          expect(screen.getByText(age)).toBeTruthy()
        },
      }),
    )

  it(
    'omits a running treatment when it is configured off',
    mint({
      setup: () => {
        return {
          element: (
            <PipelinePanel panel={{ ...panel, running_animation: 'off' }} envelope={envelope()} />
          ),
        }
      },
      exercise: ({ element }) => render(element).container,
      verify: (rendered) => {
        expect(rendered.querySelector('[data-running-field]')).toBeNull()
      },
    }),
  )

  it(
    'omits a running treatment while the panel is loading',
    mint({
      setup: () => {
        return { element: <PipelinePanel panel={panel} envelope={undefined} /> }
      },
      exercise: ({ element }) => render(element).container,
      verify: (rendered) => {
        expect(rendered.querySelector('[data-running-field]')).toBeNull()
      },
    }),
  )

  it(
    'omits a running treatment after the pipeline is no longer active',
    mint({
      setup: () => {
        return {
          element: (
            <PipelinePanel
              panel={panel}
              envelope={{ ...envelope(), signal: { ...envelope().signal, status: 'passed' } }}
            />
          ),
        }
      },
      exercise: ({ element }) => render(element).container,
      verify: (rendered) => {
        expect(rendered.querySelector('[data-running-field]')).toBeNull()
      },
    }),
  )

  it(
    'omits a running treatment when upstream evidence is unreadable',
    mint({
      setup: () => {
        return {
          element: (
            <PipelinePanel
              panel={panel}
              envelope={{
                panelId: panel.id,
                state: 'error',
                observedAt: '2026-08-24T14:00:00.000Z',
                link: null,
                error: { kind: 'unreachable', message: 'Timed out' },
              }}
            />
          ),
        }
      },
      exercise: ({ element }) => render(element).container,
      verify: (rendered) => {
        expect(rendered.querySelector('[data-running-field]')).toBeNull()
      },
    }),
  )

  it(
    'keeps its randomly selected default treatment through re-renders',
    mint({
      setup: () => {
        vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValue(0.99)
        const input = envelope()
        const rendered = render(<PipelinePanel panel={panel} envelope={input} />)
        return {
          rendered,
          input,
          initial: rendered.container
            .querySelector('[data-running-progress]')
            ?.getAttribute('data-running-progress'),
        }
      },
      exercise: ({ rendered, input }) => {
        rendered.rerender(<PipelinePanel panel={panel} envelope={input} />)
        return rendered.container
      },
      verify: (container, { initial }) => {
        expect(initial).toBe('radial')
        expect(container.querySelector('[data-running-progress="radial"]')).not.toBeNull()
        expect(container.querySelector('[data-animation="status-weather"]')).toBeNull()
      },
    }),
  )

  it(
    'chooses a different default treatment when a panel enters running again',
    mint({
      setup: () => {
        vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0)
        const input = envelope()
        const passed = { ...input, signal: { ...input.signal, status: 'passed' as const } }
        const rendered = render(<PipelinePanel panel={panel} envelope={input} />)
        const initial = rendered.container
          .querySelector('[data-running-progress]')
          ?.getAttribute('data-running-progress')
        return { rendered, input, passed, initial }
      },
      exercise: ({ rendered, input, passed }) => {
        rendered.rerender(<PipelinePanel panel={panel} envelope={passed} />)
        rendered.rerender(<PipelinePanel panel={panel} envelope={input} />)
        return rendered.container
      },
      verify: (container, { initial }) => {
        expect(initial).toBe('radial')
        expect(container.querySelector('[data-running-progress="radial"]')).toBeNull()
        expect(
          container.querySelector('[data-running-progress], [data-running-field]'),
        ).not.toBeNull()
      },
    }),
  )

  for (const animation of ['radial', 'runway', 'orbit', 'signal-field'] as const)
    it(
      `selects legacy treatment ${animation}`,
      mint({
        setup: () => ({ animation, input: envelope() }),
        exercise: ({ animation, input }) =>
          render(
            <PipelinePanel panel={{ ...panel, running_animation: animation }} envelope={input} />,
          ),
        verify: ({ container }, { animation }) => {
          expect(container.querySelector(`[data-running-progress="${animation}"]`)).not.toBeNull()
          expect(container.querySelector('[data-running-field]')).toBeNull()
        },
      }),
    )

  describe('overdue composition', () => {
    for (const animation of ['radial', 'telemetry-bloom'] as const)
      it(
        `passes overdue timing to ${animation}`,
        mint({
          setup: () => {
            vi.useFakeTimers()
            vi.setSystemTime(new Date('2026-08-24T14:00:00.000Z'))
            return {
              animation,
              envelope: {
                ...envelope(),
                signal: { ...envelope().signal, runStartedAt: '2026-08-24T13:00:00.000Z' },
              },
            }
          },
          exercise: ({ animation, envelope }) =>
            render(
              <PipelinePanel
                panel={{ ...panel, running_animation: animation }}
                envelope={envelope}
              />,
            ),
          verify: ({ container }) => {
            expect(container.querySelector('[data-overdue="true"]')).not.toBeNull()
            expect(container.textContent).toContain('Over estimate')
          },
        }),
      )
  })
})

describe('source evidence presentation', () => {
  function evidence(
    overrides: Partial<import('@ze-great-dashboard/shared/browser').PipelineStatus> = {},
  ) {
    return {
      panelId: panel.id,
      state: 'ok' as const,
      observedAt: '2026-08-28T12:00:00.000Z',
      link: 'https://github.com/example/repo/actions',
      signal: {
        type: 'pipeline-status' as const,
        status: 'passed' as const,
        rawStatus: 'success',
        name: panel.id,
        sourceUpdatedAt: '2026-08-28T11:00:00.000Z',
        ...overrides,
      },
    }
  }
  test(
    'shows the duration of a completed run',
    mint({
      setup: () => ({ envelope: evidence({ durationMs: 134000 }) }),
      exercise: ({ envelope }) => render(<PipelinePanel panel={panel} envelope={envelope} />),
      verify: () => expect(screen.getByText('Took 2m 14s')).toBeTruthy(),
    }),
  )
  test(
    'omits duration for a still-running pipeline',
    mint({
      setup: () => ({ envelope: evidence({ status: 'running', durationMs: 134000 }) }),
      exercise: ({ envelope }) =>
        render(
          <PipelinePanel panel={{ ...panel, running_animation: 'off' }} envelope={envelope} />,
        ),
      verify: () => {
        expect(screen.getByText('Running')).toBeTruthy()
        expect(screen.queryByText(/Took/)).toBeNull()
      },
    }),
  )
  test(
    'shows a queued run as waiting, without an active-run field or elapsed timing',
    mint({
      setup: () => ({ envelope: evidence({ status: 'queued', rawStatus: 'pending' }) }),
      exercise: ({ envelope }) =>
        render(
          <PipelinePanel
            panel={{ ...panel, running_animation: 'telemetry-bloom' }}
            envelope={envelope}
          />,
        ),
      verify: () => {
        expect(screen.getByText('Queued')).toBeTruthy()
        expect(screen.queryByText(/Expected duration/)).toBeNull()
      },
    }),
  )
  test(
    'shows the live activity rather than its raw status',
    mint({
      setup: () => ({
        envelope: evidence({
          status: 'running',
          rawStatus: 'in_progress',
          activity: { kind: 'step', name: 'integration tests', parent: 'build' },
        }),
      }),
      exercise: ({ envelope }) =>
        render(
          <PipelinePanel panel={{ ...panel, running_animation: 'off' }} envelope={envelope} />,
        ),
      verify: (_, { envelope }) => {
        expect(
          screen.getByText(
            `${envelope.signal.activity?.parent} › ${envelope.signal.activity?.name}`,
          ),
        ).toBeTruthy()
        expect(screen.queryByText('in_progress')).toBeNull()
      },
    }),
  )
  test(
    'discloses an unavailable estimate on an indeterminate active field',
    mint({
      setup: () => ({ envelope: evidence({ status: 'running', sourceUpdatedAt: undefined }) }),
      exercise: ({ envelope }) =>
        render(
          <PipelinePanel
            panel={{ ...panel, running_animation: 'telemetry-bloom' }}
            envelope={envelope}
          />,
        ),
      verify: ({ container }) => {
        expect(screen.getByText(/Expected duration unavailable/)).toBeTruthy()
        expect(
          container.querySelector('[data-running-field][data-indeterminate="true"]'),
        ).not.toBeNull()
      },
    }),
  )
  for (const scenario of [
    {
      kind: 'no-runs',
      message: 'No workflow runs found for branch "master".',
      heading: 'No workflow runs',
    },
    {
      kind: 'unauthorized',
      message: 'Token no longer grants workflow access.',
      heading: 'Access denied',
    },
  ] as const)
    test(
      `presents ${scenario.kind} without inventing an incident timestamp`,
      mint({
        setup: () => ({
          envelope: {
            panelId: panel.id,
            state: 'error' as const,
            observedAt: '2026-08-28T12:00:00.000Z',
            link: 'https://github.com/example/repo/actions',
            error: { kind: scenario.kind, message: scenario.message },
          },
          heading: scenario.heading,
        }),
        exercise: ({ envelope }) => render(<PipelinePanel panel={panel} envelope={envelope} />),
        verify: ({ container }, { envelope, heading }) => {
          expect(screen.getByText(heading)).toBeTruthy()
          expect(screen.getByText(envelope.error.message)).toBeTruthy()
          expect(
            screen
              .getByRole('link', { name: `View source for ${panel.id} (opens in a new tab)` })
              .getAttribute('href'),
          ).toBe(envelope.link)
          expect(container.textContent).not.toContain('Observed')
          expect(container.textContent).not.toContain('Checked')
        },
      }),
    )
  test(
    'retains the source action when the signal cannot be interpreted',
    mint({
      setup: () => ({
        envelope: {
          panelId: panel.id,
          state: 'ok' as const,
          observedAt: '2026-08-28T12:00:00.000Z',
          link: 'https://github.com/example/repo/actions',
          signal: { type: 'pipeline-status', status: 'surprising' },
        },
      }),
      exercise: ({ envelope }) => render(<PipelinePanel panel={panel} envelope={envelope} />),
      verify: (_, { envelope }) => {
        expect(screen.getByText('Invalid signal')).toBeTruthy()
        expect(
          screen
            .getByRole('link', { name: `View source for ${panel.id} (opens in a new tab)` })
            .getAttribute('href'),
        ).toBe(envelope.link)
      },
    }),
  )
})

describe('Head commit detail', () => {
  for (const [mode, prerelease, label] of [
    ['in preview', true, 'Failed · Head commit · ⚠ Contributors incomplete · Co-authors Sam'],
    ['outside preview', false, 'Head commit · ⚠ Contributors incomplete · Co-authors Sam'],
  ] as const) {
    test(
      `contributor display on status ${mode}`,
      mint({
        setup: (): PanelProps => ({
          prerelease,
          panel: { ...panel, contributors: true, contributor_display: 'status' },
          envelope: {
            state: 'ok',
            panelId: panel.id,
            observedAt: '2026-12-01T00:00:00Z',
            link: null,
            signal: {
              type: 'pipeline-status',
              name: 'Build',
              status: 'failed',
              rawStatus: 'failure',
              contributors: { state: 'partial', coAuthors: ['Sam'] },
            },
          },
        }),
        exercise: (props) => render(<PipelinePanel {...props} />),
        verify: () => {
          expect(screen.getByRole('button', { name: label })).toBeTruthy()
          expect(screen.getAllByRole('button')).toHaveLength(1)
        },
      }),
    )
  }
  for (const [contributors, label] of [
    [
      { state: 'complete', author: 'Alex', coAuthors: ['Sam', 'Jo'] },
      'Head commit · Author Alex · Co-authors Sam, Jo',
    ],
    [
      { state: 'partial', coAuthors: ['Sam'] },
      'Head commit · ⚠ Contributors incomplete · Co-authors Sam',
    ],
    [{ state: 'unavailable' }, 'Head commit · ⚠ Contributors unavailable'],
  ] as const) {
    test(
      label,
      mint({
        setup: () =>
          ({
            state: 'ok',
            panelId: panel.id,
            observedAt: '2026-12-01T00:00:00Z',
            link: null,
            signal: {
              type: 'pipeline-status',
              name: 'Build',
              status: 'failed',
              rawStatus: 'failure',
              contributors,
            },
          }) as const,
        exercise: (envelope) =>
          render(<PipelinePanel panel={{ ...panel, contributors: true }} envelope={envelope} />),
        verify: () => {
          expect(screen.getByText('Failed')).toBeTruthy()
          expect(screen.getByRole('button', { name: label })).toBeTruthy()
        },
      }),
    )
  }
})

describe('deferred GitHub check warnings', () => {
  function build(status: PipelineStatus['status'] = 'running') {
    const observedAt = new Date().toISOString()
    const githubChecks = {
      state: 'ok' as const,
      observedAt,
      commit: 'a'.repeat(40),
      missingNames: ['Gradle', 'Scan'],
      checks: [],
      moreRunsReported: false,
      ambiguousWorkflowRuns: false,
    }
    return {
      panel: {
        ...panel,
        running_animation: 'off',
        github_checks: { names: githubChecks.missingNames },
      },
      envelope: {
        panelId: panel.id,
        state: 'ok',
        observedAt,
        link: null,
        signal: { type: 'pipeline-status', name: 'Build', status, rawStatus: status, githubChecks },
      },
    } satisfies PanelProps
  }

  for (const [status, label] of [
    ['running', 'Running'],
    ['queued', 'Queued'],
  ] as const) {
    test(
      `omits the empty checks region while ${status}`,
      mint({
        setup: () => build(status),
        exercise: (props) => render(<PipelinePanel {...props} />),
        verify: () => {
          expect(screen.getByText(label)).toBeTruthy()
          expect(screen.queryByRole('region', { name: 'GitHub checks' })).toBeNull()
          expect(screen.queryByText(/Check not found/)).toBeNull()
        },
      }),
    )
  }
  test(
    'shows the first queued check without output and waits for the other name',
    mint({
      setup: () => {
        const props = build()
        const { signal } = props.envelope
        const check = {
          name: 'Gradle',
          id: '1',
          commit: signal.githubChecks.commit,
          status: 'queued',
          conclusion: null,
          provider: null,
          title: null,
          summary: null,
          startedAt: null,
          completedAt: null,
          detailsLink: null,
        }
        const next = {
          ...props.envelope,
          signal: {
            ...signal,
            githubChecks: { ...signal.githubChecks, checks: [check], missingNames: ['Scan'] },
          },
        }
        const view = render(<PipelinePanel {...props} />)
        return { props, view, next, check }
      },
      exercise: ({ props, view, next }) =>
        view.rerender(<PipelinePanel {...props} envelope={next} />),
      verify: (_, { check }) => {
        expect(screen.getByText(new RegExp(`${check.name} · ${check.status}`))).toBeTruthy()
        expect(screen.queryByText(/Check not found/)).toBeNull()
      },
    }),
  )
  for (const [status, label] of [
    ['running', 'Running'],
    ['failed', 'Failed'],
  ] as const) {
    test(
      `keeps the ${status} workflow visible alongside a check lookup error`,
      mint({
        setup: () => {
          const props = build(status)
          const githubChecks = {
            state: 'error',
            observedAt: props.envelope.observedAt,
            error: { kind: 'unreachable', message: 'offline' },
          }
          return {
            ...props,
            envelope: { ...props.envelope, signal: { ...props.envelope.signal, githubChecks } },
          }
        },
        exercise: (props) => render(<PipelinePanel {...props} />),
        verify: () => {
          expect(screen.getByText(/Checks unavailable: offline/)).toBeTruthy()
          expect(screen.getByText(label)).toBeTruthy()
        },
      }),
    )
  }
  for (const [status, label] of [
    ['passed', 'Passed'],
    ['failed', 'Failed'],
    ['cancelled', 'Cancelled'],
  ] as const) {
    test(
      `restores missing names when the workflow finishes as ${status}`,
      mint({
        setup: () => {
          const props = build()
          const view = render(<PipelinePanel {...props} />)
          return { view, finished: build(status) }
        },
        exercise: ({ view, finished }) => view.rerender(<PipelinePanel {...finished} />),
        verify: () => {
          expect(screen.getByText(label)).toBeTruthy()
          expect(screen.getByText(/Check not found: Gradle/)).toBeTruthy()
        },
      }),
    )
  }
  for (const [field, warning] of [
    ['ambiguousWorkflowRuns', /association is unclear/],
    ['moreRunsReported', /this list is incomplete/],
  ] as const) {
    test(
      `preserves ${field} before any selected check appears`,
      mint({
        setup: () => {
          const props = build()
          props.envelope.signal.githubChecks[field] = true
          return props
        },
        exercise: (props) => render(<PipelinePanel {...props} />),
        verify: () => {
          expect(screen.getByText(warning)).toBeTruthy()
          expect(screen.queryByText(/Check not found/)).toBeNull()
        },
      }),
    )
  }
  for (const [reason, arrange] of [
    [
      'when deferral is disabled',
      () => {
        const props = build()
        return {
          ...props,
          panel: {
            ...props.panel,
            github_checks: { ...props.panel.github_checks, defer_missing: false },
          },
        }
      },
    ],
    [
      'when updates stall',
      () => ({ ...build(), updateHealth: { consecutiveFailures: 1, message: 'offline' } }),
    ],
  ] as const) {
    test(
      `shows missing names ${reason}`,
      mint({
        setup: () => arrange(),
        exercise: (props) => render(<PipelinePanel {...props} />),
        verify: () => expect(screen.getByText(/Check not found: Gradle/)).toBeTruthy(),
      }),
    )
  }
})
