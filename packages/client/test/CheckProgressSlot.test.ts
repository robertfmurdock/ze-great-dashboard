import { mint } from '@continuous-excellence/testmints-js/vitest'
import type { PipelineStatus } from '@ze-great-dashboard/shared/browser'
import { expect, test } from 'vitest'
import { checkProgress } from '../src/CheckProgressSlot.tsx'

const commit = 'a'.repeat(40)
const other = 'b'.repeat(40)
const observedAt = '2026-12-28T15:02:00Z'
const check = {
  id: '1',
  name: 'Build',
  commit,
  status: 'completed',
  conclusion: 'failure',
  title: null,
  summary: 'Details',
  provider: null,
  startedAt: null,
  completedAt: null,
  detailsLink: null,
}
const tests = { ...check, id: '2', name: 'Tests', status: 'in_progress', conclusion: null }
const evidence = {
  state: 'ok' as const,
  observedAt,
  commit,
  checks: [check, tests],
  missingNames: [],
  moreRunsReported: false,
  ambiguousWorkflowRuns: false,
}
const selection = ['Build', 'Tests']
const signal = { sourceCommit: commit, githubChecks: evidence }
test(
  'counts unsuccessful completions without revealing which check failed',
  mint({
    setup: () => signal,
    exercise: (build) => checkProgress(build, selection),
    verify: (counts) => expect(counts).toEqual({ completed: 1, total: 2 }),
  }),
)
for (const [label, githubChecks] of [
  [
    'unavailable',
    { state: 'error', observedAt, error: { kind: 'unreachable', message: 'Trouble' } },
  ],
  ['wrong observation', { ...evidence, commit: other }],
  ['wrong check commit', { ...evidence, checks: [check, { ...tests, commit: other }] }],
  ['ambiguous association', { ...evidence, ambiguousWorkflowRuns: true }],
  ['more pages', { ...evidence, moreRunsReported: true }],
  ['reported missing', { ...evidence, missingNames: ['Tests'] }],
  ['omitted', { ...evidence, checks: [check] }],
  ['additional', { ...evidence, checks: [check, tests, { ...tests, name: 'extra' }] }],
  ['duplicate', { ...evidence, checks: [check, tests, { ...tests, id: '3' }] }],
] satisfies [string, PipelineStatus['githubChecks']][])
  test(
    `withholds counts for ${label}`,
    mint({
      setup: () => ({ ...signal, githubChecks }),
      exercise: (build) => checkProgress(build, selection),
      verify: (counts) => expect(counts).toBeUndefined(),
    }),
  )
