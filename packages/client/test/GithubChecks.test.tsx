import { mint } from '@continuous-excellence/testmints-js/vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PipelineStatus } from '@ze-great-dashboard/shared/browser'
import { act } from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { GithubChecks } from '../src/GithubChecks.tsx'

test(
  'shows active check activity and its source details',
  mint({
    setup: () => {
      const user = userEvent.setup()
      const evidence = {
        state: 'ok' as const,
        observedAt: '2026-12-11T12:00:00.000Z',
        commit: 'a'.repeat(40),
        moreRunsReported: true,
        ambiguousWorkflowRuns: true,
        missingNames: ['Missing analysis'],
        checks: [
          {
            id: '1',
            name: 'Analysis',
            commit: 'a'.repeat(40),
            status: 'in_progress',
            conclusion: null,
            provider: { id: '2', slug: 'example', name: 'Example' },
            title: 'Working',
            summary: 'Examining files',
            startedAt: '2026-12-11T11:59:00.000Z',
            completedAt: null,
            detailsLink: 'https://example.com/check/1',
          },
        ],
      }
      render(<GithubChecks evidence={evidence} />)
      return { user, evidence }
    },
    exercise: ({ user }) => user.click(screen.getByText(/Analysis · in_progress/)),
    verify: (_, { evidence }) => {
      const check = evidence.checks[0]
      if (!check) throw new Error('Expected arranged check')
      expect(screen.getByText(new RegExp(`${check.name}.*${check.status}`))).toBeTruthy()
      expect(screen.getByText(check.title)).toBeTruthy()
      expect(screen.getByText(check.summary).closest('details')?.open).toBe(true)
      expect(
        screen.getByRole('link', { name: `View ${check.name} details` }).getAttribute('href'),
      ).toBe(check.detailsLink)
      expect(screen.getByText(/this list is incomplete/)).toBeTruthy()
      expect(screen.getByText(/association is unclear/)).toBeTruthy()
      expect(screen.getByText(/Check not found: Missing analysis/)).toBeTruthy()
    },
  }),
)

test(
  'pairs each provider with its result and distinguishes unknown from active checks',
  mint({
    setup: () => {
      const common = {
        commit: 'a'.repeat(40),
        status: 'completed',
        provider: null,
        title: null,
        summary: null,
        startedAt: null,
        completedAt: null,
        detailsLink: null,
      }
      return {
        evidence: {
          state: 'ok' as const,
          observedAt: '2026-12-11T12:00:00.000Z',
          commit: common.commit,
          moreRunsReported: false,
          ambiguousWorkflowRuns: false,
          missingNames: [],
          checks: [
            {
              ...common,
              id: '1',
              name: 'Gradle',
              title: 'Gradle',
              conclusion: 'success',
              provider: { id: '4', slug: 'ci', name: 'Team CI' },
            },
            {
              ...common,
              id: '2',
              name: 'Gradle',
              title: 'Gradle · integration failed',
              conclusion: 'failure',
              provider: { id: '5', slug: 'build', name: 'Build service' },
            },
            { ...common, id: '3', name: 'Review', conclusion: null },
            { ...common, id: '4', name: 'Lint', status: 'queued', conclusion: null },
            { ...common, id: '5', name: 'Scan', status: 'in_progress', conclusion: null },
          ],
        },
      }
    },
    exercise: ({ evidence }) => render(<GithubChecks evidence={evidence} />),
    verify: () => {
      expect(screen.queryByRole('group')).toBeNull()
      expect(screen.queryByText('Gradle')).toBeNull()
      expect(screen.getByText('Gradle · integration failed')).toBeTruthy()
      expect(screen.getByText('✓ Gradle · success · Team CI')).toBeTruthy()
      expect(screen.getByText('✕ Gradle · failure · Build service')).toBeTruthy()
      expect(screen.getByText('◌ Lint · queued')).toBeTruthy()
      expect(screen.getByText('◌ Scan · in_progress')).toBeTruthy()
      expect(screen.getByText(/Review · completed · unknown/).textContent).toContain('⚠')
    },
  }),
)

describe('last reported check progress', () => {
  afterEach(() => {
    vi.useRealTimers()
  })
  function run(
    id: string,
    summary: string | null,
    conclusion: string | null = null,
    title: string | null = null,
  ) {
    return {
      id,
      name: 'Browser tests',
      commit: 'a'.repeat(40),
      status: 'in_progress',
      conclusion,
      provider: null,
      title,
      summary,
      startedAt: null,
      completedAt: null,
      detailsLink: null,
    }
  }
  function reports(...checks: Extract<PipelineStatus['githubChecks'], { state: 'ok' }>['checks']) {
    return {
      state: 'ok' as const,
      observedAt: '2026-12-11T12:00:00.000Z',
      commit: 'a'.repeat(40),
      moreRunsReported: false,
      ambiguousWorkflowRuns: true,
      missingNames: ['Scan'],
      checks,
    }
  }
  test(
    'opens the full report and attribution by tapping the activity itself',
    mint({
      setup: () => {
        const check = {
          ...run('1', '### Running now\n- `:app:test` — 8s\n12 finished\nMore'),
          provider: { id: '2', slug: 'ci', name: 'CI' },
          startedAt: '2026-12-11T11:59:00.000Z',
          detailsLink: 'https://example.com/check',
        }
        render(<GithubChecks evidence={reports(check)} progress={[check.name]} />)
        return { user: userEvent.setup(), check }
      },
      exercise: ({ user }) => user.click(within(screen.getByRole('note')).getByText(':app:test')),
      verify: (_, { check }) => {
        expect(screen.getByText('More').closest('details')?.open).toBe(true)
        expect(screen.getByText('More').closest('p')?.textContent).toBe(
          'Running now\n• :app:test — 8s\n12 finished\nMore',
        )
        expect(screen.getByText(check.provider.name)).toBeTruthy()
        expect(screen.getByText(check.startedAt)).toBeTruthy()
        expect(screen.getByRole('link').getAttribute('href')).toBe(check.detailsLink)
      },
    }),
  )
  test(
    'opens only the selected provider’s report, events and source',
    mint({
      setup: () => {
        const first = {
          ...run('1', null, 'success'),
          summary: 'First report',
          status: 'completed',
          provider: { id: '1', name: 'Provider', slug: 'provider' },
          startedAt: '2026-12-11T11:54:00.000Z',
          completedAt: '2026-12-11T11:58:00.000Z',
          detailsLink: 'https://example.com/1',
        }
        const second = {
          ...first,
          id: '2',
          summary: 'Second report',
          conclusion: 'failure',
          provider: { id: '2', name: 'Build service', slug: 'build' },
          startedAt: '2026-12-11T11:55:00.000Z',
          completedAt: '2026-12-11T11:59:00.000Z',
          detailsLink: 'https://example.com/2',
        }
        render(<GithubChecks evidence={reports(first, second)} />)
        return { user: userEvent.setup(), first, second }
      },
      exercise: ({ user }) => user.click(screen.getByText(/failure · Build service/)),
      verify: (_, { first, second }) => {
        expect(screen.getByText(first.summary).closest('details')?.open).toBe(false)
        const row = screen.getByText(/failure · Build service/).closest('details')
        if (!row?.open) throw new Error('Expected Build service details to open')
        expect(within(row).getByText(second.summary)).toBeTruthy()
        expect(within(row).getByText(second.startedAt)).toBeTruthy()
        expect(within(row).getByText(second.completedAt)).toBeTruthy()
        expect(within(row).getByRole('link').getAttribute('href')).toBe(second.detailsLink)
      },
    }),
  )
  test(
    'ages the check read and its events between polls',
    mint({
      setup: () => {
        vi.useFakeTimers()
        vi.setSystemTime(new Date('2026-12-11T12:00:59.000Z'))
        const check = {
          ...run('1', null, 'success'),
          status: 'completed',
          startedAt: '2026-12-11T11:54:00.000Z',
          completedAt: '2026-12-11T11:58:00.000Z',
        }
        render(<GithubChecks evidence={reports(check)} />)
      },
      exercise: () =>
        act(() => {
          vi.advanceTimersByTime(1000)
        }),
      verify: () => {
        expect(screen.getByText('Checks read 1m ago')).toBeTruthy()
        expect(screen.getByText(/Check started 7m ago/)).toBeTruthy()
        expect(screen.getByText(/Check finished 3m ago/)).toBeTruthy()
      },
    }),
  )
  test(
    'shows only supplied check events for completed checks',
    mint({
      setup: () => {
        vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'))
        const completed = { ...run('1', null, 'success'), status: 'completed' }
        const timed = {
          ...completed,
          id: '2',
          name: 'Lint',
          startedAt: '2026-12-11T11:54:00.000Z',
          completedAt: '2026-12-11T11:58:00.000Z',
        }
        render(<GithubChecks evidence={reports(completed, timed)} />)
        return { timed, user: userEvent.setup() }
      },
      exercise: ({ user }) => user.click(screen.getByText(/Lint · success/)),
      verify: (_, { timed }) => {
        expect(screen.getByText(timed.startedAt).closest('details')?.open).toBe(true)
        expect(
          screen.getAllByText(/Check (started|finished)/).map((event) => event.textContent),
        ).toEqual([
          `Check started 6m ago · ${timed.startedAt}`,
          `Check finished 2m ago · ${timed.completedAt}`,
        ])
        expect(screen.queryByText('Report time unknown')).toBeNull()
      },
    }),
  )
  const literal =
    '### Running now\r\n- `:app:test` — 8s  \n\n--scan\n`unfinished\n<img src="/leak"> ![image](/leak)\n- `from cache`\n'
  test(
    'keeps ambiguous text inert through the final task in the plain report',
    mint({
      setup: () => {
        render(<GithubChecks evidence={reports(run('1', literal))} />)
        return userEvent.setup()
      },
      exercise: (user) => user.click(screen.getByText(/Browser tests · in_progress/)),
      verify: () => {
        const report = screen.getByText('Running now').closest('p')
        expect(report?.textContent).toBe(
          'Running now\n• :app:test — 8s  \n\n--scan\n`unfinished\n<img src="/leak"> ![image](/leak)\n• from cache\n',
        )
        expect(report?.querySelector('img,a,script')).toBeNull()
      },
    }),
  )
  test(
    'reveals the complete original progress report for copying',
    mint({
      setup: async () => {
        const user = userEvent.setup()
        render(<GithubChecks evidence={reports(run('1', literal))} progress={['Browser tests']} />)
        await user.click(screen.getByRole('note'))
        return user
      },
      exercise: (user) => user.click(screen.getByText('Original text')),
      verify: () => {
        const original = screen.getByText(/### Running now/)
        expect(original.closest('details')?.open).toBe(true)
        expect(original.textContent).toBe(literal)
      },
    }),
  )
  test(
    'keeps simultaneous reports separate and discloses shared commit and missing checks',
    mint({
      setup: () =>
        reports(
          {
            ...run('1', 'Shard one', null, 'Firefox'),
            provider: { id: '3', name: 'Team CI', slug: 'team-ci' },
          },
          run('2', 'Shard two'),
        ),
      exercise: (evidence) =>
        render(<GithubChecks evidence={evidence} progress={['Browser tests']} />),
      verify: () => {
        expect(screen.getByText(/Browser tests · Team CI/).closest('summary')).toBeTruthy()
        expect(screen.getByText('Firefox').closest('details')?.open).toBe(false)
        expect(
          screen.getAllByRole('note', { name: 'Last reported' }).map((node) => node.textContent),
        ).toEqual(['Shard one', 'Shard two'])
        expect(screen.getByText(/association is unclear/)).toBeTruthy()
        expect(screen.getByText(/Check not found: Scan/)).toBeTruthy()
      },
    }),
  )
  test(
    'replaces activity and retires completed previews on refresh',
    mint({
      setup: () => {
        const first = run('1', 'Running shard 3 of 8 · Firefox')
        const second = run('2', 'Collecting')
        const progress = [first.name]
        const view = render(<GithubChecks evidence={reports(first, second)} progress={progress} />)
        return { view, progress, first, second }
      },
      exercise: ({ view, first, second, progress }) =>
        view.rerender(
          <GithubChecks
            progress={progress}
            evidence={reports(
              { ...first, summary: 'Uploading traces' },
              { ...second, status: 'completed', conclusion: 'success' },
            )}
          />,
        ),
      verify: (_, { first }) => {
        expect(screen.getByRole('note', { name: 'Last reported' }).textContent).toBe(
          'Uploading traces',
        )
        expect(screen.queryByText(first.summary ?? '')).toBeNull()
        expect(screen.getByText(/Browser tests · success/)).toBeTruthy()
        expect(screen.getByText('Collecting').closest('details')?.open).toBe(false)
      },
    }),
  )
  test(
    'shows the featured name once and preserves ambiguous punctuation and original details',
    mint({
      setup: () => {
        const summary = '  ### Build\n- `:app:test` --scan\n`unmatched ![image](/leak)  '
        const check = run('1', summary)
        return reports({ ...check, title: check.name })
      },
      exercise: (evidence) =>
        render(<GithubChecks evidence={evidence} progress={['Browser tests']} />),
      verify: (_, evidence) => {
        expect(screen.getAllByText(/Browser tests/)).toHaveLength(1)
        expect(screen.getByRole('note', { name: 'Last reported' }).textContent).toBe(
          'Build · :app:test --scan · `unmatched ![image](/leak)',
        )
        expect(screen.getByText(/unmatched/, { selector: 'details pre' }).textContent).toBe(
          evidence.checks[0]?.summary,
        )
      },
    }),
  )
  test(
    'bounds long lines as literal text and retains full details',
    mint({
      setup: () => run('1', `<img src="/leak">${'x'.repeat(1000)}`),
      exercise: (check) =>
        render(<GithubChecks evidence={reports(check)} progress={[check.name]} />),
      verify: (_, { summary }) => {
        expect(screen.getByRole('note', { name: 'Last reported' }).textContent).toBe(
          `${summary?.slice(0, 80)}…`,
        )
        expect(screen.queryByRole('img', { hidden: true })).toBeNull()
        expect(screen.getByText(summary ?? '').closest('details')?.open).toBe(false)
      },
    }),
  )
  test(
    'replaces both same-name previews with the refresh failure',
    mint({
      setup: () => {
        const first = run('1', 'Starting')
        const sibling = run('2', 'Collecting')
        const evidence = reports(first, sibling)
        const progress = [first.name]
        const view = render(<GithubChecks evidence={evidence} progress={progress} />)
        const before = screen
          .getAllByRole('note', { name: 'Last reported' })
          .map((node) => node.textContent)
        return { view, progress, evidence, before }
      },
      exercise: ({ view, progress, evidence }) =>
        view.rerender(
          <GithubChecks
            progress={progress}
            evidence={{
              state: 'error',
              observedAt: evidence.observedAt,
              error: { kind: 'unreachable', message: 'Timeout' },
            }}
          />,
        ),
      verify: (_, { evidence, before }) => {
        expect(before).toEqual(evidence.checks.map((check) => check.summary))
        expect(screen.getByText(/Checks unavailable: Timeout/)).toBeTruthy()
        expect(screen.queryByRole('note', { name: 'Last reported' })).toBeNull()
      },
    }),
  )
  test(
    'keeps native status alone for empty reports',
    mint({
      setup: () => reports(run('1', null), run('2', '  \n ')),
      exercise: (evidence) =>
        render(<GithubChecks evidence={evidence} progress={['Browser tests']} />),
      verify: () => {
        expect(screen.getByText('◌ in_progress')).toBeTruthy()
        expect(screen.getAllByText('◌ Browser tests')).toHaveLength(2)
        expect(screen.queryByRole('note', { name: 'Last reported' })).toBeNull()
      },
    }),
  )
})
