import { mint } from '@continuous-excellence/testmints-js/vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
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
    exercise: ({ user }) => user.click(screen.getByText('Check summary')),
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
  'distinguishes completed success, failure and missing conclusions',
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
            { ...common, id: '1', name: 'Tests', conclusion: 'success' },
            { ...common, id: '2', name: 'Scan', conclusion: 'failure' },
            { ...common, id: '3', name: 'Review', conclusion: null },
          ],
        },
      }
    },
    exercise: ({ evidence }) => render(<GithubChecks evidence={evidence} />),
    verify: () => {
      expect(screen.getByText(/Tests · completed · success/).textContent).toContain('✓')
      expect(screen.getByText(/Scan · completed · failure/).textContent).toContain('✕')
      expect(screen.getByText(/Review · completed · unknown/).textContent).toContain('⚠')
    },
  }),
)

describe('last reported check progress', () => {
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
  function reports(...checks: ReturnType<typeof run>[]) {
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
    'keeps simultaneous reports separate and discloses shared commit and missing checks',
    mint({
      setup: () => reports(run('1', 'Shard one', null, 'Firefox'), run('2', 'Shard two')),
      exercise: (evidence) =>
        render(<GithubChecks evidence={evidence} progress={['Browser tests']} />),
      verify: () => {
        expect(screen.getByText('Firefox')).toBeTruthy()
        expect(screen.getAllByText(/Last reported/).map((node) => node.textContent)).toEqual([
          'Last reported: Shard one',
          'Last reported: Shard two',
        ])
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
        expect(screen.getByText(/Last reported/).textContent).toBe(
          'Last reported: Uploading traces',
        )
        expect(screen.queryByText(first.summary ?? '')).toBeNull()
        expect(screen.getByText(/completed · success/)).toBeTruthy()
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
        expect(screen.getByText(/Last reported/).textContent).toBe(
          `Last reported: ${evidence.checks[0]?.summary?.trim()}`,
        )
        expect(screen.getByText(/unmatched/, { selector: 'details p' }).textContent).toBe(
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
        expect(screen.getByText(/Last reported/).textContent).toBe(
          `Last reported: ${summary?.slice(0, 80)}…`,
        )
        expect(screen.queryByRole('img', { hidden: true })).toBeNull()
        expect(screen.getByText(summary ?? '').closest('details')?.open).toBe(false)
      },
    }),
  )
  test(
    'replaces the last report with the refresh failure',
    mint({
      setup: () => {
        const evidence = reports(run('1', 'Running'))
        const progress = ['Browser tests']
        const view = render(<GithubChecks evidence={evidence} progress={progress} />)
        return { view, progress, observedAt: evidence.observedAt }
      },
      exercise: ({ view, progress, observedAt }) =>
        view.rerender(
          <GithubChecks
            progress={progress}
            evidence={{
              state: 'error',
              observedAt,
              error: { kind: 'unreachable', message: 'Timeout' },
            }}
          />,
        ),
      verify: () => {
        expect(screen.getByText(/Checks unavailable: Timeout/)).toBeTruthy()
        expect(screen.queryByText(/Last reported/)).toBeNull()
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
        expect(screen.getAllByText(/Browser tests · in_progress/)).toHaveLength(2)
        expect(screen.queryByText(/Last reported/)).toBeNull()
      },
    }),
  )
})
